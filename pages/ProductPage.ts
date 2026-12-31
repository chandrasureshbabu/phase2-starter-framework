import { Page, expect } from "@playwright/test";

export class ProductPage {
  constructor(private page: Page) {}

  /**
   * actions
   *
   */
  async VerifyproductName(productName: string) {
    await expect(
      this.page.getByRole("heading", {
        name: productName,
      }),
    ).toBeVisible();
  }

  async VerifyproductUrl(ExpectedUrl: string) {
    await expect(this.page).toHaveURL(new RegExp(ExpectedUrl));
  }
}
