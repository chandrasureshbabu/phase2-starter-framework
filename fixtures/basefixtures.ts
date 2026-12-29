// FIXTURE: gives specs a page that already has the login session saved by helpers/auth.setup.ts.
// Usage in a spec:
//   import {test,expect} from "../../fixtures/basefixtures";
//   test('...', async ({ LoggedInPage: page }) => { ... });
// The page starts blank, so the test must call page.goto() first ('/' uses baseURL from playwright.config.ts).
import {test as base ,expect,Page,BrowserContext} from '@playwright/test';
import path from 'path';
 
// Path to the saved login session (cookies + local storage)
 
const authFile = path.join(__dirname,'..','auth','storageState.json')
 
 
// Fixture types: LoggedInPage is a Page that is already authenticated
type AuthFixture = {
    LoggedInPage: Page
}
// Extend the base Playwright test with our custom fixture
export const test = base.extend<AuthFixture>({
    LoggedInPage: async ({browser},use) => {
        // --- Setup: runs before the test ---
        // New context loaded with the saved session, so no UI login is needed
        const context:BrowserContext = await browser.newContext({storageState:authFile})
 
        // Open a page in the logged-in context
        const page:Page = await context.newPage();
        // Hand the page to the test; the test body runs here
        await use(page);
        // --- Teardown: runs after the test ---
        // Close the context (also closes its pages)
        await context.close();
 
    }  
})
 
// Re-export expect so specs can import test and expect from this file
export {expect}