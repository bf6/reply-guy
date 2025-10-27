import { Tweet, UserStyle } from '../utils/types.js';
import { logger } from '../utils/logger.js';
import { UserStyleModel } from '../database/models.js';

export class StyleAnalyzer {
  analyzeStyle(tweets: Tweet[]): UserStyle {
    logger.info(`Analyzing style from ${tweets.length} tweets`);

    if (tweets.length === 0) {
      return this.getDefaultStyle();
    }

    // Calculate average tweet length
    const avgLength = this.calculateAverageLength(tweets);

    // Extract common keywords/phrases
    const toneKeywords = this.extractToneKeywords(tweets);

    // Find common phrases
    const commonPhrases = this.extractCommonPhrases(tweets);

    // Check emoji and hashtag usage
    const hashtagUsage = this.detectHashtagUsage(tweets);
    const emojiUsage = this.detectEmojiUsage(tweets);

    // Get sample tweets (up to 5 representative ones)
    const sampleTweets = tweets.slice(0, 5).map((t) => t.content);

    const style: UserStyle = {
      toneKeywords,
      avgLength,
      commonPhrases,
      hashtagUsage,
      emojiUsage,
      sampleTweets,
    };

    // Save to database for future use
    UserStyleModel.save(style);

    logger.info('Style analysis complete', style);
    return style;
  }

  getCachedStyle(): UserStyle | null {
    return UserStyleModel.get();
  }

  createStylePrompt(style: UserStyle): string {
    let prompt = `Please match my writing style based on these examples:\n\n`;

    if (style.sampleTweets.length > 0) {
      prompt += `My recent tweets:\n`;
      style.sampleTweets.forEach((tweet, i) => {
        prompt += `${i + 1}. "${tweet}"\n`;
      });
      prompt += `\n`;
    }

    prompt += `Style notes:\n`;
    prompt += `- Keep it around ${style.avgLength} characters\n`;

    if (style.commonPhrases.length > 0) {
      prompt += `- I often say: ${style.commonPhrases.slice(0, 3).join(', ')}\n`;
    }

    if (style.emojiUsage) {
      prompt += `- I use emojis casually\n`;
    }

    if (style.hashtagUsage) {
      prompt += `- I sometimes use hashtags\n`;
    }

    return prompt;
  }

  private calculateAverageLength(tweets: Tweet[]): number {
    const totalLength = tweets.reduce((sum, tweet) => sum + tweet.content.length, 0);
    return Math.round(totalLength / tweets.length);
  }

  private extractToneKeywords(tweets: Tweet[]): string[] {
    const allWords = tweets
      .map((t) => t.content.toLowerCase())
      .join(' ')
      .split(/\s+/);

    // Filter out common words and short words
    const commonWords = new Set([
      'the',
      'a',
      'an',
      'and',
      'or',
      'but',
      'in',
      'on',
      'at',
      'to',
      'for',
      'of',
      'with',
      'is',
      'are',
      'was',
      'were',
      'been',
      'be',
      'have',
      'has',
      'had',
      'do',
      'does',
      'did',
      'will',
      'would',
      'should',
      'could',
      'can',
      'may',
      'might',
      'must',
      'it',
      'its',
      'this',
      'that',
      'these',
      'those',
      'i',
      'you',
      'he',
      'she',
      'we',
      'they',
      'my',
      'your',
      'his',
      'her',
      'our',
      'their',
    ]);

    const meaningfulWords = allWords.filter(
      (word) => word.length > 3 && !commonWords.has(word) && !/^https?:/.test(word)
    );

    // Count word frequency
    const wordFreq = new Map<string, number>();
    meaningfulWords.forEach((word) => {
      wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
    });

    // Get top 10 most frequent words
    return Array.from(wordFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map((entry) => entry[0]);
  }

  private extractCommonPhrases(tweets: Tweet[]): string[] {
    // Look for phrases that appear multiple times
    const phrases = new Map<string, number>();

    tweets.forEach((tweet) => {
      const words = tweet.content.toLowerCase().split(/\s+/);

      // Extract 2-3 word phrases
      for (let i = 0; i < words.length - 1; i++) {
        const twoWord = `${words[i]} ${words[i + 1]}`;
        if (twoWord.length > 6) {
          phrases.set(twoWord, (phrases.get(twoWord) || 0) + 1);
        }

        if (i < words.length - 2) {
          const threeWord = `${words[i]} ${words[i + 1]} ${words[i + 2]}`;
          if (threeWord.length > 10) {
            phrases.set(threeWord, (phrases.get(threeWord) || 0) + 1);
          }
        }
      }
    });

    // Return phrases that appear at least twice
    return Array.from(phrases.entries())
      .filter((entry) => entry[1] >= 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map((entry) => entry[0]);
  }

  private detectHashtagUsage(tweets: Tweet[]): boolean {
    const tweetsWithHashtags = tweets.filter((t) => t.content.includes('#')).length;
    return tweetsWithHashtags / tweets.length > 0.2; // More than 20% use hashtags
  }

  private detectEmojiUsage(tweets: Tweet[]): boolean {
    const emojiRegex =
      /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

    const tweetsWithEmojis = tweets.filter((t) => emojiRegex.test(t.content)).length;
    return tweetsWithEmojis / tweets.length > 0.2; // More than 20% use emojis
  }

  private getDefaultStyle(): UserStyle {
    return {
      toneKeywords: [],
      avgLength: 140,
      commonPhrases: [],
      hashtagUsage: false,
      emojiUsage: false,
      sampleTweets: [],
    };
  }
}
