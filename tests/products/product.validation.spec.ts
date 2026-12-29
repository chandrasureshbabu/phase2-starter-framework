//import { test, expect } from '@playwright/test';
// Import from our fixture file (not '@playwright/test') to get the custom LoggedInPage fixture.
import {test,expect} from "../../fixtures/basefixtures";
import products from "../../data/product.json";

// ─────────────────────────────────────────────
// Login Test Data
// ─────────────────────────────────────────────
// const loginData = {
//     user: 'satya.luckyanne@gmail.com',
//     password: 'QA_Automation@2026',
//     baseUrl: 'https://qa-cart.com/',
// };

// ─────────────────────────────────────────────
// Product Test Data
// ─────────────────────────────────────────────
// const testData = {
//     product: {
//         name: 'Assorted Coffee',
//         expectedUrl: /assorted-coffee/
//     }
// };

// ─────────────────────────────────────────────
// Precondition:
// Login before every test execution
// ─────────────────────────────────────────────
// Replaced by the LoggedInPage fixture: login is done once in helpers/auth.setup.ts,
// and the fixture reuses that saved session instead of logging in before every test.
// test.beforeEach(async ({ page }) => {

//     // Navigate to application
//     await page.goto(loginData.baseUrl);

//     // Enter username
//     await page.getByRole('textbox', {
//         name: 'Username or email address'
//     }).fill(loginData.user);

//     // Enter password
//     await page.getByRole('textbox', {
//         name: 'Password'
//     }).fill(loginData.password);

//     // Click Login button
//     await page.getByRole('button', {
//         name: 'Log in'
//     }).click();

//     // Verify successful login
//     await expect(
//         page.getByLabel('Account pages')
//             .getByRole('link', { name: 'Log out' })
//     ).toBeVisible();

// });
const product = products[0]; // Use the first entry from product.json for this test
// ─────────────────────────────────────────────
// Test: View Product Details in New Tab
// ─────────────────────────────────────────────
test.describe('Products — product detail new tab @products', () => {
// LoggedInPage: page with the saved login session; ': page' renames it to page inside this test.
test('registered user views product details in new tab @regression', async ({ LoggedInPage: page }) => {

    // Step 1: Navigate to DemoShop page
    await test.step('Navigate to DemoShop', async () => {

        // Fixture page starts blank: open the site first (already logged in via the saved session)
        await page.goto('/');

        await page.getByRole('link', {
            name: 'DemoShop'
        }).click();

        // Verify user reaches Shop page
        await expect(page).toHaveURL(/shop/);
    });

    // page.context().waitForEvent('page')

    // Step 2: Open product in a new tab and validate details
    await test.step('Open product details and validate', async () => {

        // Locate the product link
        const productLink = page
            .getByRole('link', { name: product.name })
            .first();

        // Verify the link is configured to open in a new tab
        await expect(productLink).toHaveAttribute('target', '_blank');

        // Listen for the new page event BEFORE clicking the link
        // Promise.all prevents a race condition where the tab opens
        // before Playwright starts listening for it.
        const [productTab] = await Promise.all([
            page.context().waitForEvent('page'),
            productLink.click()
        ]);

        // console.log(productTab)

        // Wait until the new page finishes loading
        await productTab.waitForLoadState();

        // Verify product heading is displayed
        await expect(
            productTab.getByRole('heading', {
                name: product.name
            })
        ).toBeVisible();

        // Verify correct product page URL
        await expect(productTab)
            .toHaveURL(new RegExp(product.expectedUrl));

        // Close the product tab
        await productTab.close();
    });
})
})