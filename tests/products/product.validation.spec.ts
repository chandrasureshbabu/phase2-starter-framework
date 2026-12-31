//import { test, expect } from '@playwright/test';
// Import from our fixture file (not '@playwright/test') to get the custom LoggedInPage fixture.
import { test, expect } from "../../fixtures/basefixtures";
import products from "../../data/product.json";
import { ProductPage } from "../../pages/ProductPage";
import { ShopPage } from "../../pages/ShopPage";
const product = products[0]; // Use the first entry from product.json for this test
// ─────────────────────────────────────────────
// Test: View Product Details in New Tab
// ─────────────────────────────────────────────
test.describe("Products — product detail new tab @products", () => {
  // LoggedInPage: page with the saved login session; ': page' renames it to page inside this test.
  test("registered user views product details in new tab @regression", async ({
    LoggedInPage: page,
  }) => {
    const shoppage = new ShopPage(page);
    // Step 1: Navigate to DemoShop page
    await test.step("Navigate to DemoShop", async () => {
      await shoppage.navigateToShopPage();
    });

    // page.context().waitForEvent('page')

    // Step 2: Open product in a new tab and validate details
    await test.step("Open product details and validate", async () => {
      const productTab = await shoppage.openProductInNewtab(product.name);
      //----------------------------------------------------------
      const productpage = new ProductPage(productTab);
      await productpage.VerifyproductName(product.name);

      // Verify correct product page URL
      await productpage.VerifyproductUrl(product.expectedUrl);
      // Close the product tab
      await productTab.close();
    });
  });
});
