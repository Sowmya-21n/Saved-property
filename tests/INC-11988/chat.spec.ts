import { test, expect } from '@playwright/test';

// Use the logged-in session created by auth.setup.ts
test.use({ storageState: 'authState.json' });
console.log('Using storage state from authState.json for authenticated tests.');

test.describe('HelloBhoomi - My Saved Properties', () => {

  // Runs before each test
  test.beforeEach(async ({ page }) => {
    console.log('\n===== BEFORE EACH: Navigate to Saved Properties =====');
    await page.goto('/'); 
    await page.waitForLoadState('networkidle');

    console.log('Clicking menu (navbar-toggler)...');
    await page.click("//div[@class='NewNavbar_hamburger__U1J50']");

    console.log('Clicking "Saved Properties" menu item...');
    await page.click("//div[normalize-space()='Saved Properties']");

    await expect(page).toHaveURL(/\/en\/savedproperty/);
    console.log('Expected URL contains /en/savedproperty');
    console.log('Actual URL             =>', page.url());
  });

  // 1) Properties visible & basic details
  test('TC01 - Saved properties should be listed with basic details', async ({ page }) => {
    console.log('\n[TC01] Checking that saved properties are displayed...');

    // here we treat each line containing "Property Id" as one saved property entry
    const propertyIdLines = page.locator("//div[@class='p-2 p-md-3 border-bottom mx-auto']");
    const count = await propertyIdLines.count();

    console.log(`Expected: at least 1 saved property`);
    console.log(`Actual  : ${count} saved properties found`);

    expect(count).toBeGreaterThan(0);

    // log first few entries
    const limit = Math.min(count, 3);
    for (let i = 0; i < limit; i++) {
      const text = await propertyIdLines.nth(i).innerText();
      console.log(`Property ${i + 1} -> ${text}`);
    }
  });

  // 2) For Sale filter
  test('TC02 - For Sale filter button should switch view', async ({ page }) => {
    console.log('\n[TC02] Clicking "For Sale" filter button...');

    const forSaleBtn = page.locator("//button[normalize-space()='For Sale']");

    console.log('Expected: For Sale button visible');
    await expect(forSaleBtn).toBeVisible();
    console.log('Actual  : For Sale button is visible');

    await forSaleBtn.click();

    // Active button usually gets inline style with background-color & white text
    const style = await forSaleBtn.getAttribute('style');
    console.log('Expected: For Sale button style contains "background-color" (active state)');
    console.log('Actual  : style attribute =>', style);

    expect(style || '').toContain('background-color');
  });

  // 3) Wanted filter
  test('TC03 - Wanted filter button should switch view', async ({ page }) => {
    console.log('\n[TC03] Clicking "Wanted" filter button...');

    const wantedBtn  = page.locator("//button[normalize-space()='Wanted']");

    await expect(wantedBtn).toBeVisible();
    console.log('Expected: Wanted button visible');
    console.log('Actual  : Wanted button is visible');

    await wantedBtn.click();

    const style = await wantedBtn.getAttribute('style');
    console.log('Expected: Wanted button style contains "background-color" (active state)');
    console.log('Actual  : style attribute =>', style);

    expect(style || '').toContain('background-color');

    // Optional: check top entry text to confirm we see "Need Property" (wanted)
    const firstWantedText = await page.locator('text=Need Property').first().innerText();
    console.log('Expected: Wanted result text contains "Need Property"');
    console.log('Actual  :', firstWantedText);
    expect(firstWantedText).toContain('Need Property');
  });

  // 4) Sorting by Price: Low to High (one sort option as you requested)
  test('TC04 - Sort by "Price: Low to High"', async ({ page }) => {
    console.log('\n[TC04] Sorting by "Price: Low to High"...');

    // Make sure we are on a tab that shows price - from screenshot it's on Wanted
    await page.locator("//button[normalize-space()='Wanted']").click();

    const sortDropdown = page.locator('select.form-select.w-auto.fw-bold');

    console.log('Expected Sort option to select: value="price_low_high"');
    await sortDropdown.selectOption('price_low_high');

    const selectedValue = await sortDropdown.inputValue();
    console.log('Actual selected value:', selectedValue);

    expect(selectedValue).toBe('price_low_high');

    // --- Collect prices from each property card text ---
    // We look for ₹ in the text of each wanted card (simple but effective)
    const cardContainer = page.locator('div.mb-3'); // container rows under Saved Properties
    const cardCount = await cardContainer.count();
    console.log(`Found ${cardCount} possible property rows (div.mb-3)`);

    const prices: number[] = [];

    for (let i = 0; i < cardCount; i++) {
      const text = await cardContainer.nth(i).innerText();
      // try to find something like ₹1.23 or ₹ 15,000
      const match = text.match(/₹\s*([\d.,]+)/);
      if (match) {
        const numeric = parseFloat(match[1].replace(/,/g, ''));
        prices.push(numeric);
      }
    }

    console.log('Expected: price list sorted in ascending order');
    console.log('Actual price array:', prices);

    // We only validate sorting if we have at least 2 numeric prices
    if (prices.length >= 2) {
      const sorted = [...prices].sort((a, b) => a - b);
      console.log('Expected sorted array:', sorted);
      expect(prices).toEqual(sorted);
      console.log('✅ Sorting check PASSED (Low → High)');
    } else {
      console.log('⚠ Not enough numeric prices to perform strict sort validation. Test will still pass but only logged values.');
      expect(prices.length).toBeGreaterThan(0); // at least one price should be present
    }
  });

  // ----- Additional tests for troubleshooting & robustness -----

  // 5) Open first property details and validate navigation & header
  test('TC05 - Open first saved property and validate detail view', async ({ page }) => {
    console.log('\n[TC05] Open first saved property and validate detail view');

    const firstCard = page.locator("//div[@class='p-2 p-md-3 border-bottom mx-auto']").first();
    await expect(firstCard).toBeVisible();

    // try to find a link inside card, or click the card itself
    const link = firstCard.locator('a').first();
    if (await link.count() > 0) {
      await link.click();
    } else {
      await firstCard.click();
    }

    await page.waitForLoadState('networkidle');
    // Expect URL to change to a property detail route (common patterns)
    await expect(page).toHaveURL(/(property|listing|details)/, { timeout: 10000 });

    // Basic sanity: header exists
    const heading = page.locator('h1, h2').first();
    await expect(heading).toBeVisible();
    const headingText = await heading.innerText();
    console.log('Detail page heading:', headingText);
    expect(headingText.length).toBeGreaterThan(0);
  });

  // 6) Remove / Unsave first saved property (if UI supports it) and verify removal
  test('TC06 - Remove first saved property and verify it disappears', async ({ page }) => {
    console.log('\n[TC06] Attempt to remove first saved property');

    const cards = page.locator("//div[@class='p-2 p-md-3 border-bottom mx-auto']");
    const beforeCount = await cards.count();
    console.log('Saved properties before removal:', beforeCount);
    expect(beforeCount).toBeGreaterThan(0);

    const firstCard = cards.first();

    // Try common remove/unsave buttons inside the card
    let removeBtn = firstCard.locator("button:has-text('Remove')");
    if (await removeBtn.count() === 0) removeBtn = firstCard.locator("button:has-text('Unsave')");
    if (await removeBtn.count() === 0) removeBtn = firstCard.locator("button[aria-label*='remove']");

    if (await removeBtn.count() === 0) {
      console.log('No explicit remove button found in first card - skipping removal test.');
      test.skip();
      return;
    }

    await removeBtn.first().click();

    // handle optional confirmation modal
    const confirmBtn = page.locator("button:has-text('Yes'), button:has-text('Confirm'), button:has-text('Unsave'), button:has-text('OK')");
    if (await confirmBtn.count() > 0) {
      await confirmBtn.first().click();
    }

    // wait a short while for UI update
    await page.waitForTimeout(1000);
    const afterCount = await cards.count();
    console.log('Saved properties after removal attempt:', afterCount);

    // allow either one less, or zero if all removed, or presence of "no saved" message
    if (beforeCount > 1) {
      expect(afterCount).toBe(beforeCount - 1);
    } else {
      // if it was the only one, either count becomes 0 or an empty message appears
      const emptyMsg = page.locator("text=No saved properties, text=You have no saved properties, text=No results").first();
      const emptyVisible = (await emptyMsg.count()) > 0 ? await emptyMsg.isVisible() : false;
      expect(afterCount === 0 || emptyVisible).toBeTruthy();
    }
  });

  // 7) Verify images in first few cards have loaded (naturalWidth > 0)
  test('TC07 - Saved property images should load', async ({ page }) => {
    console.log('\n[TC07] Verify saved property images load');

    const cards = page.locator("//div[@class='p-2 p-md-3 border-bottom mx-auto']");
    const count = await cards.count();
    const limit = Math.min(count, 5);
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < limit; i++) {
      const img = cards.nth(i).locator('img').first();
      if (await img.count() === 0) {
        console.log(`Card ${i + 1}: no img element found`);
        continue;
      }
      const naturalWidth = await img.evaluate((node: HTMLImageElement) => node.naturalWidth);
      console.log(`Card ${i + 1}: image naturalWidth = ${naturalWidth}`);
      expect(naturalWidth).toBeGreaterThan(0);
    }
  });

  // 8) Robust navigation helper test: ensure menu and Saved Properties is reachable (helps flaky tests)
  test('TC08 - Menu and Saved Properties reachable with retries', async ({ page }) => {
    console.log('\n[TC08] Ensure Saved Properties menu is reachable');

    // Try clicking menu then Saved Properties with small retries if necessary
    const menuSelector = "//div[@class='NewNavbar_hamburger__U1J50']";
    const savedSelector = "//div[normalize-space()='Saved Properties']";

    let opened = false;
    for (let attempt = 0; attempt < 3 && !opened; attempt++) {
      try {
        await page.click(menuSelector, { timeout: 2000 });
        await page.waitForTimeout(200);
        await page.click(savedSelector, { timeout: 2000 });
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/en\/savedproperty/);
        opened = true;
      } catch (e) {
        console.log(`Attempt ${attempt + 1} failed - retrying`);
        await page.waitForTimeout(500);
      }
    }

    expect(opened).toBeTruthy();
  });

});