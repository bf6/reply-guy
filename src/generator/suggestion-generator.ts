import { LLMClient, FeedbackData } from '../browser/llm-client.js';
import { Tweet, UserStyle } from '../utils/types.js';
import { logger } from '../utils/logger.js';
import { getSuggestionQueue } from '../queue/suggestion-queue.js';
import { SuggestionModel } from '../database/models.js';

export class SuggestionGenerator {
  constructor(
    private llmClient: LLMClient,
    private userStyle: UserStyle
  ) {}

  async generateSuggestion(tweet: Tweet): Promise<boolean> {
    try {
      logger.info(`Generating suggestion for tweet ${tweet.id} from @${tweet.authorHandle}`);

      // Get feedback data to improve suggestions
      const feedback = SuggestionModel.getFeedbackData();

      // Generate reply using configured LLM with feedback
      const suggestedReply = await this.llmClient.generateReply(
        tweet.content,
        tweet.authorHandle,
        this.userStyle,
        feedback
      );

      if (!suggestedReply) {
        logger.warn(`Failed to generate suggestion for tweet ${tweet.id}`);
        return false;
      }

      // Add to suggestion queue
      const queue = getSuggestionQueue();
      const suggestionId = queue.addSuggestion(
        tweet.id,
        tweet.content,
        `@${tweet.authorHandle}`,
        tweet.url,
        suggestedReply
      );

      if (suggestionId) {
        logger.info(`Created suggestion ${suggestionId} for tweet ${tweet.id}`);
        return true;
      } else {
        logger.debug(`Suggestion for tweet ${tweet.id} already exists or queue is full`);
        return false;
      }
    } catch (error) {
      logger.error(`Error generating suggestion for tweet ${tweet.id}`, error);
      return false;
    }
  }

  async generateSuggestionsForTweets(tweets: Tweet[]): Promise<number> {
    let successCount = 0;

    for (const tweet of tweets) {
      const success = await this.generateSuggestion(tweet);
      if (success) {
        successCount++;
      }

      // Add delay between generations to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }

    logger.info(`Generated ${successCount} suggestions from ${tweets.length} tweets`);
    return successCount;
  }

  updateUserStyle(style: UserStyle): void {
    this.userStyle = style;
  }
}
