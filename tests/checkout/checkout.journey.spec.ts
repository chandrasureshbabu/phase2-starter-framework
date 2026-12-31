//import { test, expect } from '@playwright/test';
// Import from our fixture file (not '@playwright/test') to get the custom LoggedInPage fixture.
import {test,expect} from "../../fixtures/basefixtures";
import searchData from "../../data/search.json";
import { ShopPage } from "../../pages/ShopPage";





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
            const shopPage = new ShopPage(page)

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

                

                    await shopPage.navigateToShopPage()

            });

            // ──────────────────────────────────────────
            // Step 2 — Search for products
            // ──────────────────────────────────────────
            await test.step('Search for products', async () => {

                
                await shopPage.searchProduct(search.keyword)

            });

            // ──────────────────────────────────────────
            // Step 3 — Apply maximum price filter and Filter
            // ──────────────────────────────────────────
            await test.step('Apply maximum price filter', async () => {

                await shopPage.applyPriceFitler(search.maxPrice)

            });

            // ──────────────────────────────────────────
            // Step 4 — Add product to cart and verify cart
            // ──────────────────────────────────────────
            await test.step('Add product to cart and verify cart', async () => {

                const productName = await shopPage.addProductToCart();

                // Open the cart, where the "Proceed to checkout" link used in Step 5 is
                await shopPage.verifyProductInCart(productName);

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
