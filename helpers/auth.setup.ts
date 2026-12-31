// HELPER: logs in once through the UI and saves the session to auth/storageState.json.
//
// FULL FLOW - from the login data to the specs:
//   1. .env                  stores BASE_URL, DEMO_USER, DEMO_PASS
//   2. playwright.config.ts  dotenv.config() copies them into process.env
//   3. auth.setup.ts         reads process.env into the loginData object (this file)
//   4. auth.setup.ts         passes loginData to the LoginPage methods
//   5. LoginPage.ts          opens the site, fills the username and password, clicks 'Log in'
//   6. auth.setup.ts         saves the logged-in session to auth/storageState.json
//   7. basefixtures.ts       loads that file into a new browser context
//   8. specs                 use LoggedInPage, so they start already logged in
//
// Runs automatically before the specs: the 'chromium' project depends on 'setup' in playwright.config.ts.
import {test as setup} from '@playwright/test';
import path from 'path';
import {LoginPage} from '../pages/LoginPage';

 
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
 *  so TypeScript gives every process.env value this type: string | undefined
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

    const loginPage = new LoginPage(page);//create instance of LoginPage class
 
    // Navigate to application
    await loginPage.navigateToLoginPage(loginData.baseUrl);//use navigateToLoginPage method from LoginPage class
 
    // Login using registered user credentials
    await loginPage.login(loginData.user, loginData.password);//use login method from LoginPage class

    // Verify login succeeded
    await loginPage.verifyLoginSuccess();//use verifyLoginSuccess method from LoginPage class

    await context.storageState({ path: authFile });//save session state to file
    console.log(`>>>>--------------------Session state saved to ${authFile}`);//print message to console
})
