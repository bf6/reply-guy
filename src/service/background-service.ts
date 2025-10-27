import { getBrowserSession, closeBrowserSession } from '../browser/session.js';
import { ensureLoggedIn } from '../browser/login.js';
import { FeedScraper } from '../scraper/feed-scraper.js';
import { StyleAnalyzer } from '../analyzer/style-analyzer.js';
import { createLLMClient } from '../browser/llm-client.js';
import { SuggestionGenerator } from '../generator/suggestion-generator.js';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';
import { initializeDatabase } from '../database/db.js';
import { getCredentials } from '../auth/credentials.js';
import { UserStyle } from '../utils/types.js';
import { getSuggestionQueue } from '../queue/suggestion-queue.js';

export class BackgroundService {
  private running = false;
  private userStyle: UserStyle | null = null;

  async start(): Promise<void> {
    logger.info('Starting background service');

    try {
      // Initialize database
      initializeDatabase();

      // Validate credentials
      getCredentials();

      // Initialize browser
      const session = await getBrowserSession();
      const page = session.getPage();

      // Login to X
      logger.info('Logging in to X...');
      await ensureLoggedIn(page);
      await session.saveState();

      // Analyze user style (or load from cache)
      await this.initializeUserStyle(page);

      if (!this.userStyle) {
        logger.error('Failed to initialize user style');
        throw new Error('Failed to initialize user style');
      }

      // Initialize components
      const feedScraper = new FeedScraper(page);

      // Create LLM client based on configuration
      logger.info(`Using LLM provider: ${config.llmProvider}`);
      const llmClient = createLLMClient(
        config.llmProvider,
        config.llmProvider === 'openai' ? config.openaiApiKey : config.claudeApiKey,
        page
      );

      const suggestionGenerator = new SuggestionGenerator(llmClient, this.userStyle);

      logger.info('Background service initialized successfully');
      logger.info(`Will check feeds every ${config.checkIntervalMs / 1000} seconds`);

      // Start monitoring loop
      this.running = true;
      await this.monitoringLoop(feedScraper, suggestionGenerator);
    } catch (error) {
      logger.error('Error starting background service', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    logger.info('Stopping background service');
    this.running = false;
    await closeBrowserSession();
  }

  private async initializeUserStyle(page: any): Promise<void> {
    const styleAnalyzer = new StyleAnalyzer();

    // Try to load cached style
    this.userStyle = styleAnalyzer.getCachedStyle();

    if (this.userStyle) {
      logger.info('Loaded cached user style');
      return;
    }

    // Analyze user's tweets to determine style
    logger.info('Analyzing user tweet style...');
    const credentials = getCredentials();
    const feedScraper = new FeedScraper(page);

    try {
      const userTweets = await feedScraper.scrapeUserTweets(credentials.username, 20);

      if (userTweets.length > 0) {
        this.userStyle = styleAnalyzer.analyzeStyle(userTweets);
        logger.info('User style analyzed successfully');
      } else {
        logger.warn('No tweets found for user, using default style');
        this.userStyle = styleAnalyzer.analyzeStyle([]);
      }
    } catch (error) {
      logger.error('Error analyzing user style', error);
      this.userStyle = styleAnalyzer.analyzeStyle([]);
    }
  }

  private async monitoringLoop(
    feedScraper: FeedScraper,
    suggestionGenerator: SuggestionGenerator
  ): Promise<void> {
    let iteration = 0;

    while (this.running) {
      try {
        iteration++;
        logger.info(`=== Monitoring iteration ${iteration} ===`);

        // Check if we need more suggestions
        const queue = getSuggestionQueue();
        const pendingCount = queue.getPendingCount();

        if (pendingCount >= config.maxSuggestions) {
          logger.info(
            `Queue is full (${pendingCount}/${config.maxSuggestions}). Skipping this iteration.`
          );
        } else {
          logger.info(
            `Current pending suggestions: ${pendingCount}/${config.maxSuggestions}. Generating more...`
          );

          // Scrape feeds
          await this.scrapeFeedsAndGenerateSuggestions(feedScraper, suggestionGenerator);
        }

        // Wait for next iteration
        if (this.running) {
          logger.info(`Waiting ${config.checkIntervalMs / 1000} seconds until next check...`);
          await this.sleep(config.checkIntervalMs);
        }
      } catch (error) {
        logger.error('Error in monitoring loop', error);
        logger.info('Waiting 60 seconds before retry...');
        await this.sleep(60000);
      }
    }
  }

  private async scrapeFeedsAndGenerateSuggestions(
    feedScraper: FeedScraper,
    suggestionGenerator: SuggestionGenerator
  ): Promise<void> {
    try {
      // Scrape Following feed
      logger.info('Scraping Following feed...');
      const followingTweets = await feedScraper.scrapeFeed('following', 5);

      // Scrape For You feed
      logger.info('Scraping For You feed...');
      const forYouTweets = await feedScraper.scrapeFeed('foryou', 5);

      // Combine tweets
      const allTweets = [...followingTweets, ...forYouTweets];

      if (allTweets.length === 0) {
        logger.warn('No tweets scraped from feeds');
        return;
      }

      logger.info(`Scraped ${allTweets.length} total tweets`);

      // Filter tweets that might be good for replies
      const goodTweets = this.filterGoodTweets(allTweets);
      logger.info(`Filtered to ${goodTweets.length} good tweets for replies`);

      if (goodTweets.length === 0) {
        logger.info('No good tweets found for generating suggestions');
        return;
      }

      // Generate suggestions (3 per iteration)
      // OpenAI/Claude have generous rate limits (10K+/day)
      const tweetsToProcess = goodTweets.slice(0, 3);
      logger.info(`Generating suggestions for ${tweetsToProcess.length} tweet(s)...`);

      const generatedCount = await suggestionGenerator.generateSuggestionsForTweets(
        tweetsToProcess
      );

      logger.info(`Generated ${generatedCount} new suggestions`);
    } catch (error) {
      logger.error('Error scraping feeds and generating suggestions', error);
      throw error;
    }
  }

  private filterGoodTweets(tweets: any[]): any[] {
    // Filter for tweets that are good candidates for replies
    return tweets.filter((tweet) => {
      // Skip very short tweets
      if (tweet.content.length < 20) return false;

      // Skip tweets with very high engagement (probably too popular to reply to)
      if (tweet.likes > 10000) return false;

      // Skip retweets (look for "RT @" pattern)
      if (tweet.content.startsWith('RT @')) return false;

      // Prefer tweets with moderate engagement
      const totalEngagement = tweet.likes + tweet.retweets + tweet.replies;
      return totalEngagement >= 1 && totalEngagement < 5000;
    });
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Main entry point for background service
if (import.meta.url === `file://${process.argv[1]}`) {
  const service = new BackgroundService();

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    logger.info('Received SIGINT, shutting down gracefully...');
    await service.stop();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    logger.info('Received SIGTERM, shutting down gracefully...');
    await service.stop();
    process.exit(0);
  });

  service.start().catch((error) => {
    logger.error('Fatal error in background service', error);
    process.exit(1);
  });
}
