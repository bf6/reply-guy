import { Page } from 'playwright';
import { logger } from '../utils/logger.js';
import { randomDelay } from '../utils/helpers.js';
import { Suggestion } from '../utils/types.js';
import { getSuggestionQueue } from '../queue/suggestion-queue.js';

export class TweetPoster {
  constructor(private page: Page) {}

  async postReply(suggestion: Suggestion): Promise<boolean> {
    try {
      logger.info(`Posting reply for suggestion ${suggestion.id} to tweet ${suggestion.tweetUrl}`);

      // Navigate to the tweet
      await this.page.goto(suggestion.tweetUrl, { waitUntil: 'domcontentloaded' });
      await randomDelay(2000, 4000);

      // Wait for the tweet to load
      await this.page.waitForSelector('article[data-testid="tweet"]', { timeout: 10000 });

      // Find and click the reply button
      const replyButton = this.page
        .locator('article[data-testid="tweet"]')
        .first()
        .locator('[data-testid="reply"]');

      await replyButton.click();
      await randomDelay(1000, 2000);

      // Wait for the reply composer to appear
      const replyComposer = this.page.locator('[data-testid="tweetTextarea_0"]');
      await replyComposer.waitFor({ state: 'visible', timeout: 5000 });

      // Type the reply
      await replyComposer.click();
      await randomDelay(500, 1000);
      await replyComposer.fill(suggestion.suggestedReply);
      await randomDelay(1000, 2000);

      // Click the reply button
      const postButton = this.page.locator('[data-testid="tweetButton"]');
      await postButton.click();

      // Wait for the tweet to be posted
      await randomDelay(2000, 3000);

      // Verify the tweet was posted (check for success indicators)
      const currentUrl = this.page.url();
      const wasPosted = currentUrl !== suggestion.tweetUrl; // URL changes after posting

      if (wasPosted) {
        logger.info(`Successfully posted reply for suggestion ${suggestion.id}`);

        // Update suggestion status
        const queue = getSuggestionQueue();
        queue.markAsPosted(suggestion.id!);

        return true;
      } else {
        logger.warn(`Failed to verify reply posting for suggestion ${suggestion.id}`);
        return false;
      }
    } catch (error) {
      logger.error(`Error posting reply for suggestion ${suggestion.id}`, error);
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
      const tweetComposer = this.page.locator('[data-testid="tweetTextarea_0"]');
      await tweetComposer.waitFor({ state: 'visible', timeout: 5000 });

      // Type the tweet
      await tweetComposer.click();
      await randomDelay(500, 1000);
      await tweetComposer.fill(content);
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
    const queue = getSuggestionQueue();
    const approvedSuggestions = queue.getApprovedSuggestions();

    if (approvedSuggestions.length === 0) {
      logger.info('No approved suggestions to post');
      return 0;
    }

    logger.info(`Posting ${approvedSuggestions.length} approved suggestions`);

    let successCount = 0;
    for (const suggestion of approvedSuggestions) {
      const success = await this.postReply(suggestion);
      if (success) {
        successCount++;
      }

      // Delay between posts
      await randomDelay(5000, 10000);
    }

    logger.info(`Posted ${successCount} of ${approvedSuggestions.length} approved suggestions`);
    return successCount;
  }
}
