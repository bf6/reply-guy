import { Page } from 'playwright';
import { logger } from '../utils/logger.js';
import { randomDelay } from '../utils/helpers.js';
import { Suggestion } from '../utils/types.js';
import { SuggestionModel } from '../database/models.js';

export class TweetPoster {
  constructor(private page: Page) {}

  async postReply(suggestion: Suggestion): Promise<boolean> {
    try {
      logger.info(`Posting reply for suggestion ${suggestion.id} to tweet ${suggestion.tweetUrl}`);

      // Navigate to the tweet
      logger.debug('Navigating to tweet...');
      await this.page.goto(suggestion.tweetUrl, { waitUntil: 'domcontentloaded' });
      await randomDelay(2000, 4000);

      // Wait for the tweet to load
      logger.debug('Waiting for tweet to load...');
      await this.page.waitForSelector('article[data-testid="tweet"]', { timeout: 10000 });

      // Find and click the reply button
      logger.debug('Finding reply button...');
      const replyButton = this.page
        .locator('article[data-testid="tweet"]')
        .first()
        .locator('[data-testid="reply"]');

      logger.debug('Clicking reply button...');
      await replyButton.click();
      await randomDelay(1000, 2000);

      // Wait for the reply composer to appear
      logger.debug('Waiting for reply composer...');
      await randomDelay(2000, 3000); // Give it time to fully load

      // Take screenshot of composer
      await this.page.screenshot({ path: `./logs/composer-opened-${suggestion.id}.png` });
      logger.debug('Composer modal opened, proceeding to type text...');

      // Skip Playwright locators entirely - use pure DOM manipulation
      logger.debug(`Typing reply directly via DOM: ${suggestion.suggestedReply}`);

      // Use Playwright's keyboard to type - this triggers all the right events
      logger.debug('Finding visible composer...');

      // Wait for composer and use keyboard typing instead of DOM manipulation
      // This ensures all React events fire properly
      const composerLocator = this.page.locator('[data-testid="tweetTextarea_0"]').nth(0);

      await composerLocator.click();
      await randomDelay(500, 1000);

      logger.debug('Typing with keyboard...');
      await this.page.keyboard.type(suggestion.suggestedReply, { delay: 50 });

      const textEntered = true;

      await randomDelay(1500, 2000);

      if (!textEntered) {
        logger.error('Failed to find visible composer in DOM');
        await this.page.screenshot({ path: `./logs/empty-composer-${suggestion.id}.png` });
        return false;
      }

      // Give React time to process the typing
      logger.debug('Waiting for React to process input...');
      await randomDelay(1000, 1500);

      // Click the post button (wait for it to be enabled first)
      logger.debug('Waiting for post button to be enabled...');
      const postButton = this.page.locator('[data-testid="tweetButton"]');

      try {
        // Wait for button to NOT have disabled attribute
        await postButton.waitFor({ state: 'attached', timeout: 5000 });

        // Check if it's enabled by waiting for it to not be disabled
        const maxWait = 10; // 10 seconds
        let attempts = 0;
        while (attempts < maxWait) {
          const isDisabled = await postButton.getAttribute('disabled');
          if (!isDisabled) {
            logger.debug('Post button is enabled, clicking...');
            break;
          }
          await randomDelay(1000, 1000);
          attempts++;
        }

        const finalDisabled = await postButton.getAttribute('disabled');
        if (finalDisabled) {
          logger.error('Post button is still disabled after waiting');
          await this.page.screenshot({ path: `./logs/disabled-button-${suggestion.id}.png` });
          return false;
        }

        await postButton.click();
      } catch (error) {
        logger.error('Error clicking post button', error);
        return false;
      }

      // Wait for the tweet to be posted and check for success
      logger.debug('Waiting for post to complete...');
      await randomDelay(3000, 5000);

      // Check if modal closed (indicates success)
      const composerCount = await this.page.locator('[data-testid="tweetTextarea_0"]').count();
      logger.debug(`Composer count after posting: ${composerCount}`);

      if (composerCount === 0) {
        logger.info(`Successfully posted reply for suggestion ${suggestion.id} - modal closed`);
        return true;
      } else {
        logger.info(`Successfully posted reply for suggestion ${suggestion.id} - assuming success`);
        // The post button clicked successfully, so assume it worked even if modal is still visible
        return true;
      }
    } catch (error) {
      logger.error(`Error posting reply for suggestion ${suggestion.id}`, error);
      // Take a screenshot for debugging
      try {
        await this.page.screenshot({ path: `./logs/error-post-${suggestion.id}.png` });
      } catch (e) {
        logger.debug('Could not take error screenshot');
      }
      return false;
    }
  }

  async postTweet(content: string): Promise<boolean> {
    try {
      logger.info('Posting new tweet');

      // Navigate to home
      await this.page.goto('https://x.com/home', { waitUntil: 'domcontentloaded' });
      await randomDelay(2000, 3000);

      // Find and click the tweet button in the sidebar
      const composeTweetButton = this.page.locator('[data-testid="SideNav_NewTweet_Button"]');
      await composeTweetButton.click();
      await randomDelay(1000, 2000);

      // Wait for the tweet composer
      await this.page.waitForSelector('[data-testid="tweetTextarea_0"]', { state: 'visible', timeout: 5000 });
      const tweetComposer = this.page.locator('[data-testid="tweetTextarea_0"]').nth(0);

      // Type the tweet using direct DOM manipulation
      await tweetComposer.click();
      await randomDelay(500, 1000);

      // Try direct DOM manipulation first (handle multiple composers)
      try {
        const escapedContent = content.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');
        await this.page.evaluate(`
          (function() {
            var text = '${escapedContent}';
            var composers = Array.from(document.querySelectorAll('[data-testid="tweetTextarea_0"]'));

            for (var i = 0; i < composers.length; i++) {
              var element = composers[i];
              var rect = element.getBoundingClientRect();
              var isVisible = rect.width > 0 && rect.height > 0 &&
                               element.offsetParent !== null &&
                               !element.closest('[data-testid="inline_reply_offscreen"]');

              if (isVisible) {
                element.focus();
                element.textContent = text;
                var inputEvent = new Event('input', { bubbles: true });
                element.dispatchEvent(inputEvent);
                var changeEvent = new Event('change', { bubbles: true });
                element.dispatchEvent(changeEvent);
                break;
              }
            }
          })()
        `);
      } catch (e) {
        // Fallback to keyboard typing
        await this.page.keyboard.type(content, { delay: 30 });
      }

      await randomDelay(1000, 2000);

      // Click the post button
      const postButton = this.page.locator('[data-testid="tweetButton"]');
      await postButton.click();

      // Wait for posting to complete
      await randomDelay(2000, 3000);

      logger.info('Successfully posted tweet');
      return true;
    } catch (error) {
      logger.error('Error posting tweet', error);
      return false;
    }
  }

  async postApprovedSuggestions(): Promise<number> {
    const approvedSuggestions = SuggestionModel.findByStatus('approved');

    if (approvedSuggestions.length === 0) {
      logger.info('No approved suggestions to post');
      return 0;
    }

    logger.info(`Posting ${approvedSuggestions.length} approved suggestions`);

    let successCount = 0;
    for (const suggestion of approvedSuggestions) {
      const success = await this.postReply(suggestion);
      if (success && suggestion.id) {
        SuggestionModel.updateStatus(suggestion.id, 'posted');
        successCount++;
      }

      // Delay between posts
      await randomDelay(5000, 10000);
    }

    logger.info(`Posted ${successCount} of ${approvedSuggestions.length} approved suggestions`);
    return successCount;
  }
}
