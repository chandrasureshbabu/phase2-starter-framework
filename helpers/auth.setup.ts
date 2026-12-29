// HELPER: logs in once through the UI and saves the session to auth/storageState.json.
// Flow: auth.setup.ts (saves session) -> basefixtures.ts (loads it) -> specs (use LoggedInPage).
// Runs automatically before the specs: the 'chromium' project depends on 'setup' in playwright.config.ts.
import {test as setup,expect} from '@playwright/test';
import path from 'path';
 
//--------------------------------------------------------
//auth state output path
//--------------------------------------------------------
const authFile = path.join(__dirname, '..','auth','storageState.json');
 
// Login data, read from environment variables so it is not hardcoded in this file.
// How the values get here:
//   1. The values are stored in the .env file, e.g. DEMO_USER=myuser
//   2. playwright.config.ts runs dotenv.config(), which copies them into process.env
//   3. This file reads them from process.env by name
// The "!" tells TypeScript the value will exist. It does not check this when the test runs,
// so a name missing from .env gives undefined here.
/**
 * The ! is TypeScript's non-null assertion operator. 
 * It tells TypeScript: "I'm sure this value is not undefined or null, so don't give me an error."
 * Why it's needed here: a variable might be missing from .env,
 *  so TypeScript gives every process.env value this type:
 */
const loginData = {
  user: process.env.DEMO_USER!,      // login username
  password: process.env.DEMO_PASS!,  // login password
  baseUrl: process.env.BASE_URL!     // website address opened by page.goto() below
};
 
//---------------------------------------------------------
//setup once and save session state to file
//---------------------------------------------------------
setup('authenticate and save session state', async ({ page,context }) => {
 
    // Navigate to application
    await page.goto(loginData.baseUrl);
 
    // Login using registered user credentials
    await page.getByRole('textbox', {
        name: 'Username or email address'
    }).fill(loginData.user);
 
    await page.getByRole('textbox', {
        name: 'Password Required'
    }).fill(loginData.password);
 
    await page.getByRole('button', {
        name: 'Log in'
    }).click();
 
    // Verify login succeeded
    await expect(
        page.getByLabel('Account pages')
            .getByRole('link', { name: 'Log out' })
    ).toBeVisible();
 
 
    await context.storageState({ path: authFile });//save session state to file
    console.log(`>>>>--------------------Session state saved to ${authFile}`);//print message to console
})
