//import { test, expect } from '@playwright/test';
// Import from our fixture file (not '@playwright/test') to get the custom LoggedInPage fixture.
import {test,expect} from "../../fixtures/basefixtures";
import searchData from "../../data/search.json";

// ======================================================
// Test Data
// ======================================================

// const loginData = {
//     baseUrl: 'https://qa-cart.com/',
//     username: 'satya.luckyanne@gmail.com',
//     password: 'QA_Automation@2026',
// };
    //moved to data/search.json file
// const testData = {
//     search: {
//         keyword: 'organic',
//         maxPrice: '$25',
//     },
// };


//const search = searchData[0]; // Use the first entry from search.json for this test

// ======================================================
// Common Setup — Login before every test
// ======================================================

// Replaced by the LoggedInPage fixture: login is done once in helpers/auth.setup.ts,
// and the fixture reuses that saved session instead of logging in before every test.
// test.beforeEach(async ({ page }) => {

//     await page.goto(loginData.baseUrl);

//     await page.getByRole('textbox', {
//         name: 'Username or email address'
//     }).fill(loginData.username);

//     await page.getByRole('textbox', {
//         name: 'Password  Required'
//     }).fill(loginData.password);

//     await page.getByRole('button', {
//         name: 'Log in'
//     }).click();

//     await expect(
//         page.getByLabel('Account pages')
//             .getByRole('link', { name: 'Log out' })
//     ).toBeVisible();

// });

// ======================================================
// Checkout Journey — Registered User Purchase Flow
// ======================================================

test.describe('Checkout — registered user purchase journey @checkout @journey', () => {
    // Data-driven loop: searchData is the array from data/search.json.
    // forEach runs once per entry and registers a separate test for each one, so every
    // data set passes, fails and retries on its own. To add a test, add an entry to the JSON.
    // 'search' is the current entry, e.g. { keyword: 'organic', maxPrice: '$25' }.
    searchData.forEach((search) => {
    test(
        // keyword and maxPrice keep each title unique; Playwright rejects duplicate titles in a file.
        `registered user searches ${search.keyword} and ${search.maxPrice} filters purchases product and verifies order @smoke @regression @critical`,
        // LoggedInPage: page with the saved login session; ': page' renames it to page inside this test.
        async ({ LoggedInPage: page }) => {

            // Variable to store dynamically generated order ID
            let orderId: string | undefined;

            // True when the filter leaves one match and the shop opens that product's page (set in Step 3)
            let isSingleProductPage = false;

            // Exact name matches only the product page button; list buttons are named 'Add to cart: “<product>”'
            const singleAddToCartButton = page.getByRole('button', {
                name: 'Add to cart',
                exact: true
            }).first(); // the product page has a second button for the same product

            // ──────────────────────────────────────────
            // Step 1 — Open DemoShop
            // ──────────────────────────────────────────
            await test.step('Open DemoShop page', async () => {

                // Fixture page starts blank: open the site first (already logged in via the saved session)
                await page.goto('/');

                await page.getByRole('link', { name: 'DemoShop' }).click();

                await expect(
                    page.getByRole('heading', { name: 'DemoShop' })
                ).toBeVisible();

                await page.locator('ul.products li')
                    .first()
                    .waitFor({ state: 'visible' });

            });

            // ──────────────────────────────────────────
            // Step 2 — Search for products
            // ──────────────────────────────────────────
            await test.step('Search for products', async () => {

                await page.getByRole('searchbox', { name: 'Search' })
                    .fill(search.keyword);

                await page.getByRole('button', { name: 'Search' }).click();

                await expect(
                    page.getByRole('heading', {
                        name: `Search results: “${search.keyword}”`
                    })
                ).toBeVisible();

                // Verify every result contains the search keyword
                const products = page.locator('ul.products li');
                await products.first().waitFor({ state: 'visible' });
                const count = await products.count();

                for (let i = 0; i < count; i++) {
                    const title = await products.nth(i)
                        .getByRole('heading')
                        .textContent();
                    expect(title?.toLowerCase())
                        .toContain(search.keyword.toLowerCase());
                }

            });

            // ──────────────────────────────────────────
            // Step 3 — Apply maximum price filter
            // ──────────────────────────────────────────
            await test.step('Apply maximum price filter', async () => {

                await page.getByRole('textbox', {
                    name: 'Filter products by maximum'
                }).fill(search.maxPrice);

                // Convert "$25" to numeric 25 for comparison
                const maxPriceNum = Number(
                    search.maxPrice.replace('$', '')
                );

                // Wait for whichever page the shop shows: the filtered list or a single product page
                const filterLabel = page.getByText(`Up to $${maxPriceNum}`);
                await expect(
                    filterLabel.or(singleAddToCartButton).first()
                ).toBeVisible();
                isSingleProductPage = await singleAddToCartButton.isVisible();

                // Only one match (e.g. 'farm' up to $33): check that product's price, there is no list to loop over
                if (isSingleProductPage) {
                    // .last() picks the current price when a sale also shows the old price
                    const singlePriceText = await page.locator('p.price .amount')
                        .last()
                        .textContent();
                    expect(Number(singlePriceText?.replace(/[^0-9.]/g, '')))
                        .toBeLessThanOrEqual(maxPriceNum);
                    return; // leaves Step 3 only; the test continues with Step 4
                }

                // Verify every product is within the price range
                const products = page.locator('ul.products li');
                await products.first().waitFor({ state: 'visible' });
                const count = await products.count();

                for (let i = 0; i < count; i++) {
                    const priceText = await products.nth(i)
                        .locator('.price')
                        .textContent();
                    const price = Number(
                        priceText?.replace(/[^0-9.]/g, '')
                    );
                    expect(price).toBeLessThanOrEqual(maxPriceNum);
                }

            });

            // ──────────────────────────────────────────
            // Step 4 — Add first product to cart
            // ──────────────────────────────────────────
            await test.step('Add product to cart', async () => {

                let productName: string | null;

                if (isSingleProductPage) {
                    // Single match: the product name is the page's main heading
                    productName = await page.getByRole('heading', { level: 1 })
                        .textContent();
                    expect(productName).toBeTruthy();

                    // The product page confirms with a message instead of an 'added' button class
                    await singleAddToCartButton.click();
                    await expect(
                        page.getByText(/added to your cart/i).first()
                    ).toBeVisible();
                } else {
                    // Several matches: use the first product in the filtered list
                    const firstProduct = page.locator('ul.products li').first();
                    await firstProduct.waitFor({ state: 'visible' });
                    productName = await firstProduct
                        .getByRole('heading')
                        .textContent();
                    expect(productName).toBeTruthy();

                    // Click Add to Cart and verify button state changes
                    const addToCartButton = firstProduct.getByRole('button', {
                        name: /Add to cart/i
                    });
                    await addToCartButton.click();
                    await expect(addToCartButton).toHaveClass(/added/);
                }

                // Navigate to cart and verify product is present
                const cartLink = page.getByRole('link', {
                    name: /View Shopping Cart/i
                });
                await expect(cartLink).toBeVisible();
                await Promise.all([
                    page.waitForURL(/mycart/),
                    cartLink.click()
                ]);

                await page.waitForLoadState('domcontentloaded');

                await expect(
                    page.getByText(productName!, { exact: true })
                ).toBeVisible();

            });

            // ──────────────────────────────────────────
            // Step 5 — Checkout and place order
            // ──────────────────────────────────────────
            await test.step('Checkout and place order', async () => {

                // Proceed to checkout
                const checkoutButton = page.getByRole('link', {
                    name: /proceed to checkout/i
                });
                await expect(checkoutButton).toBeEnabled();
                await Promise.all([
                    page.waitForURL(/checkout/),
                    checkoutButton.click()
                ]);

                // Place order
                const placeOrderButton = page.getByRole('button', {
                    name: /place order/i
                });
                await expect(placeOrderButton).toBeEnabled();
                await Promise.all([
                    page.waitForURL(/order-received/),
                    placeOrderButton.click()
                ]);

                await page.waitForLoadState('domcontentloaded');

                await expect(
                    page.getByText('Thank you. Your order has')
                ).toBeVisible();

                // Capture dynamically generated order ID
                orderId = await page.getByRole('listitem')
                    .filter({ hasText: 'Order number:' })
                    .locator('strong')
                    .textContent() || undefined;

                expect(
                    orderId,
                    'Order ID could not be read from the confirmation page'
                ).toBeTruthy();

                console.log(`Order placed: ${orderId}`);

            });

            // ──────────────────────────────────────────
            // Step 6 — Verify order in order history
            // ──────────────────────────────────────────
            await test.step('Verify order is available in order history', async () => {

                // Navigate to My Account
                const myAccountLink = page.getByRole('link', {
                    name: /my account/i
                });
                await Promise.all([
                    page.waitForURL(/qa-cart.com/),
                    myAccountLink.click()
                ]);

                // Navigate to Orders
                const ordersLink = page.getByRole('link', {
                    name: 'Orders',
                    exact: true
                });
                await Promise.all([
                    page.waitForURL(/orders/),
                    ordersLink.click()
                ]);

                await page.waitForLoadState('domcontentloaded');

                // Verify orders table is visible
                const ordersTable = page.getByRole('table');
                await expect(ordersTable).toBeVisible();

                // Find the row for the specific order
                const orderRow = ordersTable.getByRole('row')
                    .filter({
                        has: page.getByRole('link', {
                            name: `View order number ${orderId}`
                        })
                    });

                // Verify view order link is visible
                const viewOrderLink = orderRow.getByRole('link', {
                    name: `View order ${orderId}`
                });
                await expect(viewOrderLink).toBeVisible();

                // Open order detail page
                await Promise.all([
                    page.waitForURL(/view-order/),
                    viewOrderLink.click()
                ]);

                await page.waitForLoadState('domcontentloaded');

                // Verify correct order page opened
                await expect(
                    page.getByRole('heading', {
                        name: `Order #${orderId}`
                    })
                ).toBeVisible();

            });

            // ──────────────────────────────────────────
            // Step 7 — Logout
            // ──────────────────────────────────────────
            // await test.step('Logout from application', async () => {

            //     await page.getByRole('link', { name: 'Log out' }).click();

            // });

        }
    );
}); // end of searchData.forEach — one test per entry in search.json


});
