import { Page } from 'playwright';
import { getCredentials } from '../auth/credentials.js';
import { logger } from '../utils/logger.js';
import { randomDelay } from '../utils/helpers.js';

const X_LOGIN_URL = 'https://x.com/i/flow/login';
const X_HOME_URL = 'https://x.com/home';

export async function isLoggedIn(page: Page): Promise<boolean> {
  try {
    await page.goto(X_HOME_URL, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await randomDelay(2000, 4000);

    // Check if we're still on home page (not redirected to login)
    const currentUrl = page.url();
    const isOnHomePage = currentUrl.includes('/home');

    // Also check for presence of compose tweet button
    const composeButton = await page.locator('[data-testid="SideNav_NewTweet_Button"]').count();

    return isOnHomePage && composeButton > 0;
  } catch (error) {
    logger.warn('Error checking login status', error);
    return false;
  }
}

export async function loginToX(page: Page): Promise<boolean> {
  try {
    logger.info('Starting X login process');

    // Check if already logged in
    if (await isLoggedIn(page)) {
      logger.info('Already logged in to X');
      return true;
    }

    const credentials = getCredentials();

    // Go to login page
    await page.goto(X_LOGIN_URL, { waitUntil: 'domcontentloaded' });
    await randomDelay(2000, 4000);

    // Enter username/email
    logger.info('Entering username');
    const usernameInput = page.locator('input[autocomplete="username"]');
    await usernameInput.waitFor({ state: 'visible', timeout: 10000 });
    await usernameInput.fill(credentials.username);
    await randomDelay(500, 1000);

    // Click Next
    const nextButton = page.locator('button:has-text("Next")').first();
    await nextButton.click();
    await randomDelay(2000, 4000);

    // Handle unusual activity check (phone/email verification)
    const verificationInput = page.locator('input[data-testid="ocfEnterTextTextInput"]');
    const verificationCount = await verificationInput.count();

    if (verificationCount > 0) {
      logger.warn(
        'X is asking for additional verification (phone/email). This requires manual intervention.'
      );
      logger.warn('Please complete the verification in the browser window.');
      logger.warn('Waiting 60 seconds for manual verification...');

      // Wait for user to complete verification
      await page.waitForTimeout(60000);
    }

    // Enter password
    logger.info('Entering password');
    const passwordInput = page.locator('input[type="password"]');
    await passwordInput.waitFor({ state: 'visible', timeout: 15000 });
    await passwordInput.fill(credentials.password);
    await randomDelay(500, 1000);

    // Click Log in
    const loginButton = page.locator('button[data-testid="LoginForm_Login_Button"]');
    await loginButton.click();
    await randomDelay(3000, 5000);

    // Wait for navigation to home
    await page.waitForURL('**/home', { timeout: 15000 });

    logger.info('Successfully logged in to X');
    return true;
  } catch (error) {
    logger.error('Failed to login to X', error);
    return false;
  }
}

export async function ensureLoggedIn(page: Page): Promise<void> {
  if (!(await isLoggedIn(page))) {
    const success = await loginToX(page);
    if (!success) {
      throw new Error('Failed to login to X');
    }
  }
}
