//import { test, expect } from "@playwright/test";
// Import from our fixture file (not '@playwright/test') to get the custom LoggedInPage fixture.
import { test, expect } from "../../fixtures/basefixtures";
//import addresses from "../../data/addresses.json";

import { readExcel } from "../../utils/excel-reader";
import { AddressData } from "../../utils/types";

import { AddressPage } from "../../pages/AddressPage";


/**
 * DATA FLOW (read top to bottom)
 *
 *   data/addresses.xlsx  (sheet "Addressdata")
 *        |   header row = keys, each later row = one address
 *        v
 *   utils/excel-reader.ts  ->  readExcel<AddressData>("addresses.xlsx", "Addressdata")
 *        |   sheet_to_json() converts the Excel rows into an array of JSON objects (every cell as text)
 *        v
 *   utils/types.ts  ->  AddressData
 *        |   gives each object its type: which fields it has (firstName, lastName, ...)
 *        |   so the result is AddressData[]
 *        v
 *   tests/profile/profile.validation.spec.ts (this file)  ->  addresses.forEach((billingAddress) => test(...))
 *        |   one test per Excel row; passes that row to the page methods
 *        v
 *   pages/AddressPage.ts  ->  updateBillingAddressDetails(billingAddress)
 *        |   fills the form; verifyBillingAddress(billingAddress) later checks the saved address
 *        v
 *   Billing address form in the browser
 *
 * Note: types.ts does not convert or hold any data. excel-reader.ts does the converting.
 * types.ts only tells TypeScript what one address looks like. It is shared by this spec and AddressPage.
 * Types are not checked when the test runs, so the Excel headers must match these names exactly:
 * firstName, lastName, street, city, country, state, pinCode.
 */
const addresses = readExcel<AddressData>("addresses.xlsx", "Addressdata"); //read the "Addressdata" sheet from the Excel file and return an array of AddressData objects

// ============================================================
// Billing Address Update Test
// ============================================================
test.describe("Profile Management  @profile", () => {
  addresses.forEach((billingAddress) => {
    test(`registered user ${billingAddress.firstName} ${billingAddress.lastName} successfully updates billing address @regression @sanity`, async ({
      // LoggedInPage: page with the saved login session; ': page' renames it to page inside this test.
      LoggedInPage: page,
    }) => {
      //>> Pom --create instance of AddressPage class
      const addressPage = new AddressPage(page);
      // --------------------------------------------------------
      // Step 1 - Navigate to Billing Address Page
      // --------------------------------------------------------

      await test.step("Navigate to Billing Address page", async () => {
        //>>------------------------POM-----------------------------
        await addressPage.navigateToBillingAddressPage();
      });

      // --------------------------------------------------------
      // Step 2 - Open Edit Billing Address Form
      // --------------------------------------------------------

      await test.step("Open Edit Billing Address form", async () => {
        await addressPage.openEditBillingAddressForm();
      });
      // --------------------------------------------------------
      // Step 3 - Update Billing Address
      // --------------------------------------------------------
      await test.step("Update billing address details", async () => {
        //>>------------------------POM-----------------------------
        await addressPage.updateBillingAddressDetails(billingAddress); // passing the billingAddress object to the method to fill the form fields
      });

      // --------------------------------------------------------
      // Step 4 - Save Billing Address
      // --------------------------------------------------------

      await test.step("Save updated billing address", async () => {
        await addressPage.saveBillingAddress();
      });

      // --------------------------------------------------------
      // Step 5 - Verify Saved Address
      // --------------------------------------------------------

      await test.step("Verify updated billing address is displayed", async () => {
        await addressPage.verifyBillingAddress(billingAddress);
      });
    });
  });
});
