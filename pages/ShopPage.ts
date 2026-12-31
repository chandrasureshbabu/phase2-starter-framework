import { Page, expect } from "@playwright/test";

export class ShopPage {
  constructor(private page: Page) {}

  /**
   * Locators - private, used inside this class only
   */
  // "DemoShop" heading at the top of the shop page
  private get shopHeading() {
    return this.page.getByRole("heading", { name: "DemoShop" });
  }

  // All product cards in the product grid (use .first() or .nth() to pick one)
  private get ProductList() {
    return this.page.locator("ul.products li");
  }

  // Search input where the product name is typed
  private get searchBox() {
    return this.page.getByRole("searchbox", { name: "Search" });
  }

  // "Search" button that submits the search
  private get searchButton() {
    return this.page.getByRole("button", { name: "Search" });
  }

  // Maximum price input in the price filter
  private get maxPriceFilter() {
    return this.page.getByRole("textbox", {
      name: "Filter products by maximum",
    });
  }

  // "DemoShop" link in the site menu that opens the shop page
  private get shopLink() {
    // Scoped to the primary menu because the page has a second menu with the same link
    return this.page
      .getByRole("navigation", { name: "Primary Site Navigation" })
      .getByRole("link", { name: "DemoShop" });
  }

  // "Add to cart" button on a single product page (exact name skips the product list buttons)
  // .first() is needed because the page has a second button for the same product
  private get singleAddToCartButton() {
    return this.page
      .getByRole("button", { name: "Add to cart", exact: true })
      .first();
  }

  // "View Shopping Cart" link that opens the cart page
  private get cartLink() {
    return this.page.getByRole("link", { name: /View Shopping Cart/i });
  }

  /***
   * Actions
   *
   */

  // Opens the shop page and waits until it is ready to use
  async navigateToShopPage() {
    // Open the shop page directly ("/demoshop" is added to baseURL from playwright.config.ts)
    await this.page.goto("/demoshop");

    // Click the DemoShop menu link (loads the same shop page again)
    await this.shopLink.click();

    // Check the URL contains "shop"
    await expect(this.page).toHaveURL(/shop/);

    // Check the DemoShop heading is shown, so the correct page opened
    await expect(this.shopHeading).toBeVisible();

    // Wait for the first product card, so the product list is ready for the next step
    await this.ProductList.first().waitFor({ state: "visible" });
  }

  // Searches for a product and waits for the results
  // keyword: the text to search for, passed in by the test (e.g. search.keyword)
  async searchProduct(keyword: string) {
    // Type the keyword and submit the search
    await this.searchBox.fill(keyword);
    await this.searchButton.click();

    // Check the results heading shows the same keyword (the site uses curly quotes “ ”)
    await expect(
      this.page.getByRole("heading", { name: `Search results: “${keyword}”` }),
    ).toBeVisible();

    // Wait for the first result, so the product list is ready for the next step
    await this.ProductList.first().waitFor({ state: "visible" });

    // Verify every result contains the search keyword
    //const products = this.page.locator('ul.products li');
    //const products = this.ProductList;
    //await products.first().waitFor({ state: 'visible' });
    await this.ProductList.first().waitFor({ state: "visible" });
    const count = await this.ProductList.count();

    for (let i = 0; i < count; i++) {
      const title = await this.ProductList.nth(i)
        .getByRole("heading")
        .textContent();
      expect(title?.toLowerCase()).toContain(keyword.toLowerCase());
    }
  }

  // Applies the maximum price filter and checks the resulting price(s)
  // maxprice: price with the dollar sign, e.g. "$25"
  async applyPriceFitler(maxprice: string) {
    // Convert "$25" to numeric 25 for comparison
    const maxPriceNum = Number(maxprice.replace("$", ""));

    await this.maxPriceFilter.fill(maxprice);

    // Wait for whichever page the shop shows: the filtered list,
    // or the product page when only one product matches
    const filterLabel = this.page.getByText(`Up to $${maxPriceNum}`);
    await expect(
      filterLabel.or(this.singleAddToCartButton).first(),
    ).toBeVisible();

    // Single match: check that product's price, there is no list to loop over
    if (await this.singleAddToCartButton.isVisible()) {
      // .last() picks the current price when a sale also shows the old price
      const priceText = await this.page
        .locator("p.price .amount")
        .last()
        .textContent();
      expect(this.toPrice(priceText)).toBeLessThanOrEqual(maxPriceNum);
      return;
    }

    // Several matches: verify every product is within the price range
    await this.ProductList.first().waitFor({ state: "visible" });
    const count = await this.ProductList.count();
    for (let i = 0; i < count; i++) {
      const priceText = await this.ProductList.nth(i)
        .locator(".price .amount")
        .last()
        .textContent();
      expect(this.toPrice(priceText)).toBeLessThanOrEqual(maxPriceNum);
    }
  }

  // Converts a price text such as "$15.00" to the number 15
  private toPrice(priceText: string | null): number {
    return Number(priceText?.replace(/[^0-9.]/g, ""));
  }

  // Adds the first product to the cart and returns its name
  // Call it after the search/filter has finished loading
  async addProductToCart(): Promise<string> {
    let productName: string | null;

    // The shop opens the product page directly when only one product matches
    if (await this.singleAddToCartButton.isVisible()) {
      // Single match: the product name is the page's main heading
      productName = await this.page
        .getByRole("heading", { level: 1 })
        .textContent();

      // The product page confirms with a message
      await this.singleAddToCartButton.click();
      await expect(
        this.page.getByText(/added to your cart/i).first(),
      ).toBeVisible();
    } else {
      // Several matches: use the first product in the list
      const firstProduct = this.ProductList.first();
      await firstProduct.waitFor({ state: "visible" });
      productName = await firstProduct.getByRole("heading").textContent();

      // The list button confirms by getting the 'added' class
      const addToCartButton = firstProduct.getByRole("button", {
        name: /Add to cart/i,
      });
      await addToCartButton.click();
      await expect(addToCartButton).toHaveClass(/added/);
    }

    // Stop here if no name was found, because the cart check needs it
    expect(productName).toBeTruthy();
    return productName!.trim();
  }

  // Opens the cart and checks the product is in it
  // productName: the value returned by addProductToCart()
  async verifyProductInCart(productName: string) {
    // Start waiting for the cart URL before clicking, so the navigation is not missed
    await Promise.all([this.page.waitForURL(/mycart/), this.cartLink.click()]);

    // Wait until the cart page HTML is loaded
    await this.page.waitForLoadState("domcontentloaded");

    await expect(
      this.page.getByText(productName, { exact: true }),
    ).toBeVisible();
  }
  // it opens Produc tnew Page and Returns tab
  async openProductInNewtab(productName: string) {
    // Locate the product link
    const productLink = this.page
      .getByRole("link", { name: productName })
      .first();

    // Verify the link is configured to open in a new tab
    await expect(productLink).toHaveAttribute("target", "_blank");

    // Listen for the new page event BEFORE clicking the link
    // Promise.all prevents a race condition where the tab opens
    // before Playwright starts listening for it.
    const [productTab] = await Promise.all([
      this.page.context().waitForEvent("page"),
      productLink.click(),
    ]);

    // console.log(productTab)

    // Wait until the new page finishes loading
    await productTab.waitForLoadState();
    return productTab;
  }
}
