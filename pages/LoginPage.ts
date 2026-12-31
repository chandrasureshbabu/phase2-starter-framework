// PAGE OBJECT: locators and actions for the login page.
//
// FULL FLOW - how the data reaches this file:
//   1. .env                  stores BASE_URL, DEMO_USER, DEMO_PASS
//   2. playwright.config.ts  dotenv.config() copies them into process.env
//   3. auth.setup.ts         reads process.env into the loginData object
//   4. auth.setup.ts         new LoginPage(page) passes the browser page to the constructor below
//   5. auth.setup.ts         calls the methods of this class and passes the data as arguments:
//        navigateToLoginPage(loginData.baseUrl)          -> baseUrl            -> page.goto()
//        login(loginData.user, loginData.password)       -> username, password -> fill() and click()
//        verifyLoginSuccess()                            -> no data, checks the 'Log out' link
//   6. auth.setup.ts         saves the logged-in session to auth/storageState.json
//
// This class does not know where the username and password come from. It only uses what it is given.
import {Page,expect} from '@playwright/test';

export class LoginPage{
//locators are private and actions are public here pages

    // Receives 'page' from new LoginPage(page) in auth.setup.ts.
    // 'private page' also stores it as this.page, so every locator and method below can use it.
    constructor(private page: Page) 
    { 
        
    }


    /**
     * Locators- private, used inside  this class only
     */

    private get usernameField(){
        return this.page.getByRole('textbox', {
        name: 'Username or email address'});
    }

    private get passwordField(){
        return this.page.getByRole('textbox', {
        name: 'Password Required'});
    }

    private get loginButton(){
        return this.page.getByRole('button', {
        name: 'Log in'});
    }

    private get LogoutLink(){
        return this.page.getByLabel('Account pages')
            .getByRole('link', { name: 'Log out' });
    }   

    /**
     * actions - public, used outside(By tests) this class
     */

    // baseUrl comes from loginData.baseUrl in auth.setup.ts.
    // The "?" makes it optional: if it is not passed, BASE_URL is read from process.env instead.
    async navigateToLoginPage(baseUrl?: string) {
        await this.page.goto(baseUrl || process.env.BASE_URL!);

    }


    // username and password come from loginData.user and loginData.password in auth.setup.ts.
    // The order matters: 1st argument -> username, 2nd argument -> password.
    async login(username: string, password: string) {
        await this.usernameField.fill(username);
        await this.passwordField.fill(password);
        await this.loginButton.click();

    }

    // The 'Log out' link is visible only after login, so seeing it proves the login worked.
    // If it does not appear, the setup test fails and the session is not saved.
    async verifyLoginSuccess() {
        await expect(this.LogoutLink).toBeVisible();
    }


}