import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';

// Load the variables from the .env file into process.env.
dotenv.config({quiet:true}); //quiet = true suppresses the console message about loading .env

// Environment variables this project expects from the .env file:
//   BASE_URL  - address of the website under test
//   DEMO_USER - login username
//   DEMO_PASS - login password
// Note: these lines only refer to the variables. They do not check that the values exist.
process.env.BASE_URL
process.env.DEMO_USER
process.env.DEMO_PASS
 
// Use Playwright's configuration helper to export a typed configuration.
export default defineConfig({
    // Step 1: Set a maximum of 40 seconds for each test to complete.
    timeout: 40 * 1000,
    // Step 2: Allow up to 40 seconds for Playwright assertions to pass.
    expect: { timeout: 40 * 1000 },
    // Step 3: Generate an HTML report after the test run.
    reporter: 'html',
    // Step 4: Define separate Playwright projects that run in sequence.
    projects: [
        {
            // Step 4a: Give the setup project a recognizable name.
            name: 'setup',
            // Step 4b: Look for setup tests only inside the helpers folder.
            testDir: './helpers',
            // Step 4c: Run only the authentication setup test file.
            testMatch: 'auth.setup.ts',
            // Step 4d: Configure the setup project to use a visible Chromium browser.
            use: {
                browserName: 'chromium',
                headless: false,
                baseURL: process.env.BASE_URL
               
            }
        },
        {
            // Step 5: Define the main Chromium test project.
            name: 'chromium',
            // Step 5a: Look for tests in the tests folder.
            testDir: './tests',
            // Step 5b: Use Playwright's default test file patterns in the tests folder.
            // Step 5c: Run the main tests in a visible Chromium browser.
            use: {
                browserName: 'chromium',
                headless: false,
                baseURL: process.env.BASE_URL
            },
            // Step 5d: Run the setup project successfully before this project starts.
            dependencies: ['setup']
        }
    ]
   
});