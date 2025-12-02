import { test, expect } from '@playwright/test';

// Use the logged-in session created by auth.setup.ts
test.use({ storageState: 'authState.json' });
console.log('Using storage state from authState.json for authenticated tests.');

test.describe('HelloBhoomi - My Saved Properties', () => {

  // Runs before each test
  test.beforeEach(async ({ page }) => {
    console.log('\n===== BEFORE EACH: Navigate to Saved Properties =====');
    await page.goto('/'); 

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
    // const wantedBtn  = page.locator("//button[normalize-space()='Wanted']");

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

    // const forSaleBtn = page.locator("//button[normalize-space()='For Sale']");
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

});
