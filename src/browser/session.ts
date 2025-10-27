import { Browser, BrowserContext, Page, chromium } from 'playwright';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';
import { existsSync } from 'fs';
import { mkdir } from 'fs/promises';
import { dirname } from 'path';

const STATE_FILE = './.auth/playwright-state.json';

export class BrowserSession {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;

  async initialize(): Promise<void> {
    logger.info('Initializing browser session');

    // Ensure .auth directory exists
    const stateDir = dirname(STATE_FILE);
    if (!existsSync(stateDir)) {
      await mkdir(stateDir, { recursive: true });
    }

    this.browser = await chromium.launch({
      headless: config.browserHeadless,
      args: ['--disable-blink-features=AutomationControlled'],
    });

    // Try to load saved state if it exists
    const contextOptions: any = {
      viewport: { width: 1280, height: 720 },
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    };

    if (existsSync(STATE_FILE)) {
      logger.info('Loading saved browser state');
      contextOptions.storageState = STATE_FILE;
    }

    this.context = await this.browser.newContext(contextOptions);
    this.page = await this.context.newPage();

    logger.info('Browser session initialized');
  }

  async saveState(): Promise<void> {
    if (this.context) {
      await this.context.storageState({ path: STATE_FILE });
      logger.info('Browser state saved');
    }
  }

  async close(): Promise<void> {
    logger.info('Closing browser session');

    if (this.page) {
      await this.page.close();
      this.page = null;
    }

    if (this.context) {
      await this.context.close();
      this.context = null;
    }

    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  getPage(): Page {
    if (!this.page) {
      throw new Error('Browser session not initialized');
    }
    return this.page;
  }

  getContext(): BrowserContext {
    if (!this.context) {
      throw new Error('Browser session not initialized');
    }
    return this.context;
  }

  isInitialized(): boolean {
    return this.browser !== null && this.context !== null && this.page !== null;
  }
}

// Singleton instance
let sessionInstance: BrowserSession | null = null;

export async function getBrowserSession(): Promise<BrowserSession> {
  if (!sessionInstance) {
    sessionInstance = new BrowserSession();
    await sessionInstance.initialize();
  }
  return sessionInstance;
}

export async function closeBrowserSession(): Promise<void> {
  if (sessionInstance) {
    await sessionInstance.close();
    sessionInstance = null;
  }
}
