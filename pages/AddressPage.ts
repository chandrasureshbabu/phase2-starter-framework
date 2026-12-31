import { Page, expect } from "@playwright/test";
import { AddressData } from "../utils/types";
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
 *   tests/profile/profile.validation.spec.ts  ->  addresses.forEach((billingAddress) => test(...))
 *        |   one test per Excel row; passes that row to the page methods
 *        v
 *   pages/AddressPage.ts (this file)  ->  updateBillingAddressDetails(billingAddress)
 *        |   fills the form; verifyBillingAddress(billingAddress) later checks the saved address
 *        v
 *   Billing address form in the browser
 *
 * Note: types.ts does not convert or hold any data. excel-reader.ts does the converting.
 * types.ts only tells TypeScript what one address looks like. It is shared by the spec and this page.
 * Types are not checked when the test runs, so the Excel headers must match these names exactly:
 * firstName, lastName, street, city, country, state, pinCode.
 *
 * This page never reads Excel itself; it only uses the addressData it is given.
 */

export class AddressPage {
  constructor(private page: Page) {}

  /**
   * Locators- private, used inside  this class only
   */
  private get billingAddressSectionHeading() {
    return this.page.getByRole("heading", {
      name: "Billing address",
    });
  }

  private get editBillingLink() {
    return this.page.getByRole("link", {
      name: "Edit Billing address",
    });
  }

  private get firstNameField() {
    return this.page.getByLabel("First name");
  }

  private get lastNameField() {
    return this.page.getByLabel("Last name");
  }
  private get streetAddressField() {
    return this.page.getByLabel("Street address");
  }
  private get cityField() {
    return this.page.getByLabel("Town / City");
  }
  private get countryDropdown() {
    return this.page.getByRole("combobox", {
      name: "Country / Region",
    });
  }

  // <select> for some countries (India), <input> for others (UAE), so locate by id
  private get stateField() {
    return this.page.locator("#billing_state");
  }

  private get PinCodeField() {
    return this.page.locator("#billing_postcode");
  }

  private get saveAddressButton() {
    return this.page.getByRole("button", {
      name: "Save address",
    });
  }
  private get successMessage() {
    return this.page.getByText("Address changed successfully.");
  }

  private get billingSection() {
    return this.page.locator('[class*="woocommerce-Address"]');
  }

  private get addressBlock() {
    return this.billingSection.locator("address");
  }

  /**
   * actions - public, used outside(By tests) this class
   */
  // Navigate to the billing address page and verify it loaded
  async navigateToBillingAddressPage() {
    await this.page.goto("/edit-address");
    await expect(this.billingAddressSectionHeading).toBeVisible();
  }

  // opening the edit billing address form is a separate step because it is not needed for verifying the saved address
  async openEditBillingAddressForm() {
    await expect(this.editBillingLink).toBeVisible();
    await expect(this.editBillingLink).toBeEnabled();

    await Promise.all([
      this.page.waitForURL(/edit-billing-address|edit-address/),
      this.editBillingLink.click(),
    ]);

    await this.page.waitForLoadState("domcontentloaded");
    await expect(
      this.page.getByRole("heading", {
        name: "Billing address",
      }),
    ).toBeVisible();
  }
  // Fill the billing address form with data from the Excel sheet
  async updateBillingAddressDetails(addressData: AddressData) {
    await this.firstNameField.fill(addressData.firstName);
    await this.lastNameField.fill(addressData.lastName);
    await this.streetAddressField.fill(addressData.street);
    await this.cityField.fill(addressData.city);

    await this.selectCountry(addressData);
    await this.SelectState(addressData);
    await this.fillPinCode(addressData);
  }

  // Country is a custom (select2) dropdown: open it, then click the option
  async selectCountry(addressData: AddressData) {
    await this.countryDropdown.click();
    await this.page
      .getByRole("option", {
        name: addressData.country,
        exact: true,
      })
      .click();
  }

  // Call after selectCountry(): the country decides which state field is shown
  async SelectState(addressData: AddressData) {
    /**
     * evaluate() runs your function inside the browser,
     * where el is the real HTML element. tagName returns the tag in uppercase for HTML elements, such as "SELECT" or "INPUT".
     * That is why the next line compares with "SELECT", not "select".
     */
    const stateFieldTag = await this.stateField.evaluate((el) => el.tagName);

    if (stateFieldTag === "SELECT") {
      // Dropdown (e.g. India): state must exactly match an option label
      await this.stateField.selectOption({ label: addressData.state });
      await expect(this.stateField.locator("option:checked")).toHaveText(
        addressData.state,
      );
    } else if (await this.stateField.isVisible()) {
      // Free-text input (e.g. UAE)
      await this.stateField.fill(addressData.state);
      await expect(this.stateField).toHaveValue(addressData.state);
    } else {
      // Field is hidden for this country, so there is nothing to fill
      console.log(`No state required for this country: ${addressData.country}`);
    }
  }

  // Call after selectCountry(): some countries (e.g. UAE) hide the PIN code field
  async fillPinCode(addressData: AddressData) {
    if (await this.PinCodeField.isVisible()) {
      await this.PinCodeField.fill(addressData.pinCode);
      await expect(this.PinCodeField).toHaveValue(addressData.pinCode);
    } else {
      console.log(
        `No pincode required for this country: ${addressData.country}`,
      );
    }
  }

  async saveBillingAddress() {
    await expect(this.saveAddressButton).toBeEnabled();

    (await this.saveAddressButton.click(),
      await expect(this.successMessage).toBeVisible());
  }

  /**verify addresses saved
   *
   */

  async verifyBillingAddress(addressData: AddressData) {
    await expect(this.addressBlock).toContainText(addressData.firstName);
    await expect(this.addressBlock).toContainText(addressData.lastName);
    await expect(this.addressBlock).toContainText(addressData.street);
    await expect(this.addressBlock).toContainText(addressData.city);
  }
}
