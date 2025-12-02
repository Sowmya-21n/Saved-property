import { test, expect } from '@playwright/test';

test('Create authenticated storage state for HelloBhoomi (manual OTP)', async ({ page }) => {
  console.log('STEP 1: Go to HelloBhoomi home page');
  await page.goto('/');

  console.log('STEP 2: Open left menu');
  // If this does not open the menu, inspect and adjust selector
  await page.click("//div[@class='NewNavbar_hamburger__U1J50']");

  console.log('STEP 3: Click "My Saved Properties" from the menu');
  await page.click('a[href="/en/savedproperty"]');

  console.log('Expected: redirected to login page for mobile login');
  await expect(page).toHaveURL(/login/i);
  console.log('Actual: login URL =>', page.url());

  console.log('STEP 4: Enter mobile number');
  const mobile = '8056193919';
  await page.fill('input[type="tel"]', mobile);
  console.log('Expected mobile number: 8056193919');
  console.log('Actual value filled   :', mobile);

  console.log('STEP 5: Click "Proceed" to request OTP');
  // Button text could be "Proceed" or "Proceed to Login" – this matches both
  await page.click('button:has-text("Proceed")');

  console.log('STEP 6: WAIT here and enter OTP MANUALLY in the browser.');
  console.log('After entering OTP and clicking submit, resume the test in Playwright UI.');
  await page.pause();  // manual OTP entry

  // console.log('STEP 7: Waiting for page to finish loading after OTP...');
  // await page.waitForLoadState('networkidle');

  console.log('Assuming login succeeded. Current URL =>', page.url());

  console.log('STEP 8: Save authenticated session to authState.json');
  await page.context().storageState({ path: 'authState.json' });

  console.log('✅ DONE: storage state saved as authState.json');
});
