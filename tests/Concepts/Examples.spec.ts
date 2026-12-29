// test   -> defines a test case and supplies the fixtures
// expect -> used for assertions (imported here but not used yet)
import {test,expect} from "@playwright/test";

// Fixtures are ready-made objects that Playwright creates before the test and cleans up after it.
// We only name the ones we need inside { }, and Playwright passes them in.
//
// How the three fixtures relate:
//   browser  -> the running browser (shared by tests in the same worker)
//   context  -> an isolated session inside the browser, with its own cookies and storage (new for each test)
//   page     -> a single tab inside that context (new for each test)
test('testing fixture concept ',async({page,context,browser})=>{
    // browserType().name() returns the engine name: "chromium", "firefox" or "webkit"
    console.log("browser is", browser.browserType().name());

    // context.pages() returns an array of all open tabs in this context.
    // It prints 1, because the 'page' fixture has already opened one tab.
    // Note: pages() is not async, so 'await' is not needed here (it is harmless).
    console.log("page context is",(await context.pages()).length);

    // We have not called page.goto() yet, so the tab is still blank: prints "about:blank"
    console.log("page url is", page.url());
})
