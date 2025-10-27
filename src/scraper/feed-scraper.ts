import { Page } from 'playwright';
import { Tweet, FeedType } from '../utils/types.js';
import { logger } from '../utils/logger.js';
import { randomDelay, sleep } from '../utils/helpers.js';

const FEED_URLS = {
  following: 'https://x.com/home',
  foryou: 'https://x.com/home',
};

export class FeedScraper {
  constructor(private page: Page) {}

  async scrapeFeed(feedType: FeedType, maxTweets: number = 10): Promise<Tweet[]> {
    logger.info(`Scraping ${feedType} feed for up to ${maxTweets} tweets`);

    await this.navigateToFeed(feedType);
    await randomDelay(2000, 4000);

    const tweets: Tweet[] = [];
    const seenTweetIds = new Set<string>();
    let scrollAttempts = 0;
    const maxScrollAttempts = 10;

    while (tweets.length < maxTweets && scrollAttempts < maxScrollAttempts) {
      // Extract tweets from current view
      const newTweets = await this.extractTweetsFromPage();

      for (const tweet of newTweets) {
        if (!seenTweetIds.has(tweet.id) && tweets.length < maxTweets) {
          seenTweetIds.add(tweet.id);
          tweets.push(tweet);
        }
      }

      // Scroll to load more tweets
      await this.page.evaluate(() => {
        (window as Window).scrollBy(0, (window as Window).innerHeight);
      });

      await randomDelay(1000, 2000);
      scrollAttempts++;
    }

    logger.info(`Scraped ${tweets.length} tweets from ${feedType} feed`);
    return tweets;
  }

  private async navigateToFeed(feedType: FeedType): Promise<void> {
    await this.page.goto(FEED_URLS[feedType], { waitUntil: 'domcontentloaded' });

    // Click on the appropriate tab
    if (feedType === 'following') {
      try {
        const followingTab = this.page.locator('a[href="/home"]').first();
        await followingTab.click();
        await randomDelay(1000, 2000);
      } catch (error) {
        logger.warn('Could not click Following tab, might already be on it');
      }
    }

    await this.page.waitForSelector('article[data-testid="tweet"]', { timeout: 10000 });
  }

  private async extractTweetsFromPage(): Promise<Tweet[]> {
    const tweets: Tweet[] = [];

    try {
      const tweetElements = await this.page.locator('article[data-testid="tweet"]').all();
      logger.debug(`Found ${tweetElements.length} tweet elements on page`);

      for (let i = 0; i < tweetElements.length; i++) {
        try {
          logger.debug(`Extracting tweet ${i + 1}/${tweetElements.length}`);

          // Add timeout to prevent hanging on a single tweet
          const tweet = await Promise.race([
            this.extractTweetData(tweetElements[i]),
            new Promise<null>((resolve) => setTimeout(() => {
              logger.warn(`Tweet ${i + 1} extraction timed out after 10s`);
              resolve(null);
            }, 10000))
          ]);

          if (tweet) {
            tweets.push(tweet);
            logger.debug(`Successfully extracted tweet: ${tweet.id}`);
          } else {
            logger.debug(`Tweet ${i + 1} returned null, skipping`);
          }
        } catch (error) {
          logger.debug(`Failed to extract tweet ${i + 1}:`, error);
        }
      }
    } catch (error) {
      logger.error('Error extracting tweets from page', error);
    }

    logger.debug(`Extracted ${tweets.length} tweets total`);
    return tweets;
  }

  private async extractTweetData(element: any): Promise<Tweet | null> {
    try {
      logger.debug('Extracting tweet ID...');
      // Extract tweet ID from the time element's parent link
      const timeLink = await element.locator('time').locator('..').getAttribute('href', { timeout: 3000 });
      if (!timeLink) {
        logger.debug('No time link found');
        return null;
      }

      const tweetId = timeLink.split('/').pop() || '';
      if (!tweetId) {
        logger.debug('No tweet ID found');
        return null;
      }
      logger.debug(`Tweet ID: ${tweetId}`);

      // Extract author handle
      const authorHandle = timeLink.split('/')[1];
      logger.debug(`Author handle: ${authorHandle}`);

      // Extract author name
      logger.debug('Extracting author name...');
      const authorName =
        (await element.locator('[data-testid="User-Name"] span').first().textContent({ timeout: 3000 })) || '';

      // Extract tweet content
      logger.debug('Extracting tweet content...');
      const contentElement = element.locator('[data-testid="tweetText"]');
      const content = (await contentElement.textContent({ timeout: 3000 })) || '';
      logger.debug(`Content length: ${content.length}`);

      // Extract engagement metrics
      logger.debug('Extracting metrics...');
      const replyCount = await this.extractMetric(element, 'reply');
      const retweetCount = await this.extractMetric(element, 'retweet');
      const likeCount = await this.extractMetric(element, 'like');
      logger.debug(`Metrics: ${replyCount} replies, ${retweetCount} retweets, ${likeCount} likes`);

      // Extract timestamp
      logger.debug('Extracting timestamp...');
      const timeElement = element.locator('time');
      const datetime = await timeElement.getAttribute('datetime', { timeout: 3000 });
      const timestamp = datetime ? new Date(datetime) : new Date();
      logger.debug(`Timestamp: ${timestamp.toISOString()}`);

      const tweet: Tweet = {
        id: tweetId,
        author: authorName,
        authorHandle: authorHandle,
        content: content,
        timestamp: timestamp,
        likes: likeCount,
        retweets: retweetCount,
        replies: replyCount,
        url: `https://x.com${timeLink}`,
      };

      return tweet;
    } catch (error) {
      logger.debug('Failed to extract tweet data', error);
      return null;
    }
  }

  private async extractMetric(element: any, type: 'reply' | 'retweet' | 'like'): Promise<number> {
    try {
      const testId = `${type}`;
      const metricElement = element.locator(`[data-testid="${testId}"]`);
      const text = (await metricElement.textContent({ timeout: 2000 })) || '0';

      // Extract number from text (e.g., "1.2K" -> 1200)
      const match = text.match(/[\d.]+[KMB]?/);
      if (!match) return 0;

      const value = match[0];
      if (value.includes('K')) {
        return Math.floor(parseFloat(value) * 1000);
      } else if (value.includes('M')) {
        return Math.floor(parseFloat(value) * 1000000);
      } else if (value.includes('B')) {
        return Math.floor(parseFloat(value) * 1000000000);
      }

      return parseInt(value, 10) || 0;
    } catch (error) {
      return 0;
    }
  }

  async scrapeUserTweets(username: string, maxTweets: number = 20): Promise<Tweet[]> {
    logger.info(`Scraping tweets from user @${username}`);

    try {
      await this.page.goto(`https://x.com/${username}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await randomDelay(2000, 4000);

      // Wait for tweets to load, with timeout
      logger.debug('Waiting for tweets to load on profile page...');
      try {
        await this.page.waitForSelector('article[data-testid="tweet"]', { timeout: 15000 });
        logger.debug('Tweets found on profile page');
      } catch (error) {
        logger.warn(`No tweets found on profile page for @${username} within timeout`);
        return [];
      }

      const tweets: Tweet[] = [];
      const seenTweetIds = new Set<string>();
      let scrollAttempts = 0;
      const maxScrollAttempts = 10;

      while (tweets.length < maxTweets && scrollAttempts < maxScrollAttempts) {
        const newTweets = await this.extractTweetsFromPage();

        logger.debug(`Found ${newTweets.length} tweets on attempt ${scrollAttempts + 1}`);

        for (const tweet of newTweets) {
          if (!seenTweetIds.has(tweet.id) && tweets.length < maxTweets) {
            seenTweetIds.add(tweet.id);
            tweets.push(tweet);
          }
        }

        // If we haven't found any tweets after 3 attempts, break
        if (scrollAttempts >= 2 && tweets.length === 0) {
          logger.warn(`No tweets found after ${scrollAttempts + 1} attempts`);
          break;
        }

        await this.page.evaluate(() => {
          (window as Window).scrollBy(0, (window as Window).innerHeight);
        });

        await randomDelay(1000, 2000);
        scrollAttempts++;
      }

      logger.info(`Scraped ${tweets.length} tweets from @${username}`);
      return tweets;
    } catch (error) {
      logger.error(`Error scraping user tweets from @${username}`, error);
      return [];
    }
  }
}
