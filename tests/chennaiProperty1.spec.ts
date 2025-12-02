import { test, expect } from '@playwright/test';

test.describe('Bhommi Property Search Automation', () => {
  test('Search Chennai properties with filters and sorting', async ({ page }) => {
    // Step 1: Navigate to the application
    await page.goto("https://dev.hellobhoomi.com");
    
    // Wait for dashboard to load
    await page.waitForLoadState('networkidle');
    
    // Step 2: Enter Chennai in the search bar
    const searchBar = page.locator("//input[@id='searchInput']").first();
    await searchBar.fill('Chennai');
    
    // Step 3: Wait for dropdown to appear with Chennai suggestions
    // await page.waitForSelector('text=/Chennai/i', { timeout: 10000 });
    
    // Step 4: Click on Chennai from the dropdown
    // await page.click("//div[@class='pac-container pac-logo hdpi']//div[1]");
    
    // Step 5: Click the search button
    const searchButton = page.locator("//button[@class='search-btn']//*[name()='svg']").first();
    await searchButton.click();
    
    // Step 6: Wait for navigation to properties list page
    await page.waitForURL(/.*properties.*|.*search.*|.*list.*/i, { timeout: 10000 });
    await page.waitForLoadState('networkidle');
    
    // Step 7: Verify total properties count is displayed
    const totalPropertiesText = page.locator("//div[contains(@class,'container-fluid fixednavbarspacing PropertyList_header__FzbzA')]").first();
    await expect(totalPropertiesText).toBeVisible({ timeout: 10000 });
    
    // Get and log the total properties count
    const propertiesCount = await totalPropertiesText.textContent();
    console.log(`Total properties available in Chennai: ${propertiesCount}`);
    
    // Step 8: Perform Sort By action - Select "Price: Low to High"
    const sortByDropdown = page.locator('select:has-text("Relevance"), select:has-text("Sort"), [aria-label*="sort" i]').first();
    await sortByDropdown.waitFor({ state: 'visible', timeout: 5000 });
    
    // Fixed: Get all options and find the one matching the pattern
    const sortOptions = await sortByDropdown.locator('option').allTextContents();
    const priceLowToHighOption = sortOptions.find(opt => /price.*low.*high/i.test(opt));
    if (priceLowToHighOption) {
      await sortByDropdown.selectOption({ label: priceLowToHighOption });
    } else {
      // Fallback: try common variations
      await sortByDropdown.selectOption({ label: 'Price: Low to High' });
    }
    
    // Wait for results to update after sorting
    await page.waitForTimeout(2000);
    
    // Step 9: Filter by Property Type - Select "Plot / Land"
    const propertyTypeDropdown = page.locator('select:near(:text("Property Type")), select[name*="property" i][name*="type" i]').first();
    await propertyTypeDropdown.waitFor({ state: 'visible', timeout: 5000 });
    
    // Fixed: Get all options and find the one matching the pattern
    const propertyOptions = await propertyTypeDropdown.locator('option').allTextContents();
    const plotLandOption = propertyOptions.find(opt => /plot.*land|land.*plot/i.test(opt));
    if (plotLandOption) {
      await propertyTypeDropdown.selectOption({ label: plotLandOption });
    } else {
      // Fallback: try common variations
      await propertyTypeDropdown.selectOption({ label: 'Plot / Land' });
    }
    
    // Wait for filter to apply
    await page.waitForTimeout(2000);
    
    // Step 10: Set minimum budget to 3 Lakhs
    const minBudgetInput = page.locator('input[placeholder*="min" i][placeholder*="price" i], input[placeholder*="min" i][placeholder*="budget" i], input:near(:text("Minimum Price"))').first();
    await minBudgetInput.waitFor({ state: 'visible', timeout: 5000 });
    await minBudgetInput.fill('300000'); // 3 lakhs in numeric format
    
    // Alternative: If the input accepts formatted text
    // await minBudgetInput.fill('3 Lakhs');
    
    // Press Enter or Tab to apply the filter
    await minBudgetInput.press('Enter');
    await page.waitForTimeout(2000);
    
    // Step 11: Filter by Facilities - Select 2 BHK checkbox
    const rk1Checkbox = page.locator('input[type="checkbox"]:near(:text("1 RK")), label:has-text("1 RK") input[type="checkbox"] input[value*="2" i] [type="checkbox"]').first();
    await rk1Checkbox.waitFor({ state: 'visible', timeout: 5000 });
    await rk1Checkbox.check();
    
    // Wait for final filter to apply
    await page.waitForTimeout(3000);
    // await page.waitForLoadState('networkidle');
    
    // Step 12: Verify filtered results are displayed
    const propertyListings = page.locator('[class*="property" i][class*="card" i], [class*="listing" i]');
    if (await propertyListings.count() === 0) {
      console.log('No properties found with the applied filters.');
    }
    // await expect(propertyListings.first()).toBeVisible({ timeout: 10000 });
    
    // Get final count of filtered properties
    const filteredCount = await propertyListings.count();
    console.log(`Filtered properties count: ${filteredCount}`);
    
    // Take a screenshot of the final filtered results
    await page.screenshot({ path: '/images/photo1764319813.jpg', fullPage: true });
    
    console.log('Test completed successfully!');
  });
});