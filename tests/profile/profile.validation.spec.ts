//import { test, expect } from "@playwright/test";
// Import from our fixture file (not '@playwright/test') to get the custom LoggedInPage fixture.
import {test,expect} from "../../fixtures/basefixtures";
//import addresses from "../../data/addresses.json";

import {readExcel} from "../../utils/excel-reader";
import {AddressData} from "../../utils/types";

//const billingAddress = addresses[0]; -//json file is not used because we are using the AddressData type from utils/types.ts to define the structure of the billingAddress object.
// this is not used because we are using the AddressData type from utils/types.ts to define the structure of the billingAddress object.

const addresses = readExcel<AddressData>("addresses.xlsx", "Addressdata");//read the "Addressdata" sheet from the Excel file and return an array of AddressData objects



// ============================================================
// Test Data
// ============================================================

// const loginData = {
//   username: "satya.luckyanne@gmail.com",
//   password: "QA_Automation@2026",
//   baseUrl: "https://qa-cart.com/",
// };
// billingAddress now comes from data/addresses.json (first entry)

// const billingAddress = {
//   firstName: "suresh",
//   lastName: "nemani",
//   street: "456 street",
//   city: "Hyderabad",
//   country: "India",
//   state: "Telangana",
//   pinCode: "400001",
// };

// ============================================================
// Shared Login Hook
// ============================================================
// Replaced by the LoggedInPage fixture: login is done once in helpers/auth.setup.ts,
// and the fixture reuses that saved session instead of logging in before every test.
// test.beforeEach(async ({ page }) => {
//   // Navigate to application
//   await page.goto(loginData.baseUrl);

//   // Login using registered user credentials
//   await page
//     .getByRole("textbox", {
//       name: "Username or email address",
//     })
//     .fill(loginData.username);

//   await page
//     .getByRole("textbox", {
//       name: "Password Required",
//     })
//     .fill(loginData.password);

//   await page
//     .getByRole("button", {
//       name: "Log in",
//     })
//     .click();

//   // Verify login succeeded
//   await expect(
//     page.getByLabel("Account pages").getByRole("link", { name: "Log out" }),
//   ).toBeVisible();
// });

// ============================================================
// Billing Address Update Test
// ============================================================
test.describe("Profile Management  @profile", () => {
  addresses.forEach((billingAddress) => {
  test(`registered user ${billingAddress.firstName} ${billingAddress.lastName} successfully updates billing address @regression @sanity`, async ({
    // LoggedInPage: page with the saved login session; ': page' renames it to page inside this test.
    LoggedInPage: page }) => {
    // --------------------------------------------------------
    // Step 1 - Navigate to Billing Address Page
    // --------------------------------------------------------

    await test.step("Navigate to Billing Address page", async () => {
      await page.goto("/edit-address");

      await expect(
        page.getByRole("heading", {
          name: "Billing address",
        }),
      ).toBeVisible();
    });

    // --------------------------------------------------------
    // Step 2 - Open Edit Billing Address Form
    // --------------------------------------------------------

    await test.step("Open Edit Billing Address form", async () => {
      const editBillingLink = page.getByRole("link", {
        name: "Edit Billing address",
      });

      await expect(editBillingLink).toBeEnabled();

      await Promise.all([
        page.waitForURL(/edit-billing-address|edit-address/),
        editBillingLink.click(),
      ]);

      await page.waitForLoadState("domcontentloaded");

      await expect(
        page.getByRole("heading", {
          name: "Billing address",
        }),
      ).toBeVisible();
    });

    // --------------------------------------------------------
    // Step 3 - Update Billing Address
    // --------------------------------------------------------

    await test.step("Update billing address details", async () => {
      await page.getByLabel("First name").fill(billingAddress.firstName);

      await page.getByLabel("Last name").fill(billingAddress.lastName);

      await page.getByLabel("Street address").fill(billingAddress.street);

      await page.getByLabel("Town / City").fill(billingAddress.city);

      await page
        .getByRole("combobox", {
          name: "Country / Region",
        })
        .click();
      await page
        .getByRole("option", {
          name: billingAddress.country,
          exact: true,
        })
        .click();

      // ---- State field: locator logic based on the selected country ----
      // Selecting a country makes the site swap the state field:
      //   India -> <select id="billing_state">, label "State"
      //   UAE   -> <input id="billing_state">, label "State / County (optional)"
      //
      // 1. Locate by id: the label and element type change, the id does not.
      // 2. Read the tag name to find out which type of field is shown.
      // 3. Use the matching action: selectOption() only works on a <select>,
      //    and fill() does not work on a <select>.
      //
      // Keep this after the country selection. evaluate() and isVisible() read
      // the page as it is at that moment; they do not wait for a later swap.
      /**
       * #billing_state is a CSS selector for id="billing_state". A locator doesn't search the page yet, so there is no await. 
       * It finds the element fresh each time you use it.
       */
      const stateField = page.locator("#billing_state");
      /**
       * evaluate() runs your function inside the browser,
       *  where el is the real HTML element. tagName returns the tag in uppercase for HTML elements, such as "SELECT" or "INPUT". 
       * That is why the next line compares with "SELECT", not "select".
       */
      const stateFieldTag = await stateField.evaluate((el) => el.tagName);
        //. Dropdown case
      if (stateFieldTag === "SELECT") {
        // Dropdown (e.g. India): state must exactly match an option label.
        await stateField.selectOption({ label: billingAddress.state });
        await expect(stateField.locator("option:checked")).toHaveText(
          billingAddress.state,
        );
        //Text box case
      } else if (await stateField.isVisible()) {
        // Free-text input (e.g. UAE).
        await stateField.fill(billingAddress.state);
        await expect(stateField).toHaveValue(billingAddress.state);
      } else {
        // Field is hidden for this country, so there is nothing to fill.
        console.log(
          `No state required for this country: ${billingAddress.country}`,
        );
      }

      // Fill the PIN code only when the selected country shows the field.
      // Located by id because the label changes per country (PIN Code, ZIP Code...).
      const pinCodeField = page.locator("#billing_postcode");
      if (await pinCodeField.isVisible()) {
        await pinCodeField.fill(billingAddress.pinCode);
        await expect(pinCodeField).toHaveValue(billingAddress.pinCode);
      } else {
        console.log(
          `No pincode required for this country: ${billingAddress.country}`,
        );
      }

      // Verify entered values before saving

      await expect(page.getByLabel("First name")).toHaveValue(
        billingAddress.firstName,
      );

      await expect(page.getByLabel("Last name")).toHaveValue(
        billingAddress.lastName,
      );

      await expect(page.getByLabel("Town / City")).toHaveValue(
        billingAddress.city,
      );
    });

    // --------------------------------------------------------
    // Step 4 - Save Billing Address
    // --------------------------------------------------------

    await test.step("Save updated billing address", async () => {
      const saveButton = page.getByRole("button", { name: "SAVE ADDRESS" });

      await expect(saveButton).toBeEnabled();

      await saveButton.click();

      await expect(
        page.getByText("Address changed successfully."),
      ).toBeVisible();
    });

    // --------------------------------------------------------
    // Step 5 - Verify Saved Address
    // --------------------------------------------------------

    await test.step("Verify updated billing address is displayed", async () => {
      const billingSection = page.locator('[class*="woocommerce-Address"]');

      const addressBlock = billingSection.locator("address");

      await expect(addressBlock).toContainText(billingAddress.firstName);

      await expect(addressBlock).toContainText(billingAddress.lastName);

      await expect(addressBlock).toContainText(billingAddress.street);

      await expect(addressBlock).toContainText(billingAddress.city);
    });

    // --------------------------------------------------------
    // Step 6 - Logout
    // --------------------------------------------------------

    // await test.step("Logout from application", async () => {
    //   const logoutLink = page.getByLabel("Account pages").getByRole("link", {
    //     name: "Log out",
    //   });

    //   await expect(logoutLink).toBeEnabled();

    //   await Promise.all([page.waitForURL(/qa-cart/), logoutLink.click()]);

    //   await page.waitForLoadState("domcontentloaded");

    //   await expect(
    //     page.getByRole("button", {
    //       name: "LOG IN",
    //     }),
    //   ).toBeVisible();
    // });
  });
  });
});
