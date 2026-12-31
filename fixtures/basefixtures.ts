// FIXTURE: gives specs a page that already has the login session saved by helpers/auth.setup.ts.
//
// FULL FLOW - from the login data to the specs:
//   1. .env                  stores BASE_URL, DEMO_USER, DEMO_PASS
//   2. playwright.config.ts  dotenv.config() copies them into process.env
//   3. auth.setup.ts         reads them, logs in once using LoginPage.ts
//   4. auth.setup.ts         saves the logged-in session to auth/storageState.json
//   5. basefixtures.ts       loads that file into a new browser context (this file)
//   6. basefixtures.ts       opens a page in that context and passes it to the test with use(page)
//   7. spec                  receives the page as LoggedInPage and runs, already logged in
//   8. basefixtures.ts       closes the context after the test ends
//
// Steps 1-4 run once per test run. Steps 5-8 repeat for every test that uses LoggedInPage.
// This file never uses the username or password, only the saved session.
//
// Usage in a spec:
//   import {test,expect} from "../../fixtures/basefixtures";
//   test('...', async ({ LoggedInPage: page }) => { ... });
// The page starts blank, so the test must call page.goto() first ('/' uses baseURL from playwright.config.ts).
import {test as base ,expect,Page,BrowserContext} from '@playwright/test';
import path from 'path';
 
// Path to the saved login session (cookies + local storage)
// Must be the same path as authFile in auth.setup.ts: that file writes it, this file reads it.
 
const authFile = path.join(__dirname,'..','auth','storageState.json')
 
 
// Fixture types: LoggedInPage is a Page that is already authenticated
type AuthFixture = {
    LoggedInPage: Page
}
// Extend the base Playwright test with our custom fixture
// 'browser' is given by Playwright. 'use' is the function that passes our page to the test.
export const test = base.extend<AuthFixture>({
    LoggedInPage: async ({browser},use) => {
        // --- Setup: runs before the test ---
        // New context loaded with the saved session, so no UI login is needed
        const context:BrowserContext = await browser.newContext({storageState:authFile})
 
        // Open a page in the logged-in context
        const page:Page = await context.newPage();
        // Hand the page to the test; the test body runs here
        // 'await' waits until the test has finished, then the lines below run
        await use(page);
        // --- Teardown: runs after the test ---
        // Close the context (also closes its pages)
        await context.close();
 
    }  
})
 
// Re-export expect so specs can import test and expect from this file
export {expect}