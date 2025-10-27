import { Page } from 'playwright';
import { logger } from '../utils/logger.js';
import { randomDelay } from '../utils/helpers.js';
import { UserStyle } from '../utils/types.js';

const GROK_URL = 'https://x.com/i/grok';

export class GrokClient {
  constructor(private page: Page) {}

  async generateReply(tweetContent: string, tweetAuthor: string, userStyle: UserStyle): Promise<string | null> {
    try {
      logger.info('Generating reply suggestion via Grok');

      // Navigate to Grok
      await this.navigateToGrok();

      // Create the prompt
      const prompt = this.createPrompt(tweetContent, tweetAuthor, userStyle);

      // Send prompt to Grok
      const response = await this.sendPromptToGrok(prompt);

      if (!response) {
        logger.warn('No response from Grok');
        return null;
      }

      logger.info('Generated reply suggestion from Grok');
      return response;
    } catch (error) {
      logger.error('Error generating reply via Grok', error);
      return null;
    }
  }

  private async navigateToGrok(): Promise<void> {
    logger.debug('Navigating to Grok');
    await this.page.goto(GROK_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await randomDelay(2000, 3000);

    // Wait for Grok interface to load
    try {
      await this.page.waitForSelector('textarea, [contenteditable="true"]', { timeout: 10000 });
    } catch (error) {
      logger.warn('Could not find Grok input field');
    }
  }

  private createPrompt(tweetContent: string, tweetAuthor: string, userStyle: UserStyle): string {
    let prompt = `Write a witty reply to this tweet from @${tweetAuthor}:\n\n`;
    prompt += `"${tweetContent}"\n\n`;

    if (userStyle.sampleTweets.length > 0) {
      prompt += `Match my writing style. Here are examples of my tweets:\n`;
      userStyle.sampleTweets.slice(0, 3).forEach((tweet, i) => {
        prompt += `${i + 1}. "${tweet}"\n`;
      });
      prompt += `\n`;
    }

    prompt += `Requirements:\n`;
    prompt += `- Keep it around ${userStyle.avgLength} characters\n`;
    prompt += `- Be engaging and authentic\n`;

    if (userStyle.emojiUsage) {
      prompt += `- Use emojis if appropriate\n`;
    }

    prompt += `\nProvide ONLY the reply text, without explanation or quotes. Max 280 characters.`;

    return prompt;
  }

  private async sendPromptToGrok(prompt: string): Promise<string | null> {
    try {
      // Find the input field - try multiple selectors
      let inputField = this.page.locator('textarea[placeholder*="Ask"]').first();
      let count = await inputField.count();

      if (count === 0) {
        inputField = this.page.locator('textarea').first();
        count = await inputField.count();
      }

      if (count === 0) {
        inputField = this.page.locator('[contenteditable="true"]').first();
        count = await inputField.count();
      }

      if (count === 0) {
        logger.error('Could not find Grok input field');
        return null;
      }

      // Type the prompt
      logger.debug('Typing prompt to Grok');
      await inputField.click();
      await randomDelay(500, 1000);
      await inputField.fill(prompt);
      await randomDelay(1000, 2000);

      // Submit the prompt - try multiple ways
      // First try: Press Enter
      await inputField.press('Enter');
      await randomDelay(2000, 3000);

      // Alternatively, look for send button
      const sendButton = this.page.locator('button[aria-label*="Send"], button[type="submit"]').first();
      const buttonCount = await sendButton.count();
      if (buttonCount > 0) {
        await sendButton.click();
        await randomDelay(2000, 3000);
      }

      // Wait for response
      logger.debug('Waiting for Grok response');

      // Wait for Grok to finish typing - give it much more time
      logger.debug('Waiting 30 seconds for Grok to finish generating...');
      await this.page.waitForTimeout(30000); // Give Grok 30 seconds to generate response

      // Optionally wait a bit more if we see "Examining" text
      const examiningText = await this.page.locator('text=Examining').count();
      if (examiningText > 0) {
        logger.debug('Grok still examining, waiting another 10 seconds...');
        await this.page.waitForTimeout(10000);
      }

      // Take a screenshot and save page content for debugging
      try {
        await this.page.screenshot({ path: './logs/grok-response.png' });
        logger.debug('Screenshot saved to logs/grok-response.png');

        // Save full page text for debugging
        const fullText = await this.page.textContent('body');
        const fs = await import('fs');
        fs.writeFileSync('./logs/grok-page-text.txt', fullText || 'No text found');
        logger.debug('Page text saved to logs/grok-page-text.txt');
      } catch (e) {
        logger.warn('Error saving debug files:', e);
      }

      // Try to find the Grok response
      let response = '';

      // Method 1: Try to find conversation messages
      const messageContainers = await this.page.locator('[data-testid*="message"], [class*="message"]').all();
      logger.debug(`Found ${messageContainers.length} potential message containers`);

      if (messageContainers.length >= 2) {
        // Log all messages to see what we're getting
        for (let i = 0; i < messageContainers.length; i++) {
          const text = (await messageContainers[i].textContent())?.trim() || '';
          logger.debug(`Message ${i + 1}: ${text.substring(0, 150)}...`);
        }

        // The last message should be Grok's response (second to last is our prompt)
        const lastMessage = messageContainers[messageContainers.length - 1];
        response = (await lastMessage.textContent())?.trim() || '';
        logger.debug(`Using last message as response: ${response.substring(0, 100)}...`);
      }

      // Method 2: If that didn't work, try article elements
      if (!response || response.length < 10) {
        const articles = await this.page.locator('article').all();
        logger.debug(`Found ${articles.length} article elements`);

        if (articles.length >= 2) {
          const lastArticle = articles[articles.length - 1];
          response = (await lastArticle.textContent())?.trim() || '';
          logger.debug(`Extracted from article: ${response.substring(0, 100)}...`);
        }
      }

      // Method 3: Fallback - get all text and parse it
      if (!response || response.length < 10) {
        logger.warn('Could not find response with specific selectors, trying text extraction');
        const bodyText = await this.page.textContent('body');

        if (bodyText) {
          // Remove our prompt from the response
          let cleanedText = bodyText;

          // Remove the prompt we sent
          const promptLines = prompt.split('\n');
          for (const line of promptLines) {
            if (line.trim().length > 20) {
              cleanedText = cleanedText.replace(line, '');
            }
          }

          // Split into lines and find content that looks like a response
          const lines = cleanedText.split('\n')
            .map(l => l.trim())
            .filter(l => l.length > 10 && l.length < 500);

          // Look for the first substantial line that's not part of our prompt
          for (const line of lines) {
            if (!prompt.includes(line) &&
                !line.includes('Provide ONLY') &&
                !line.includes('Requirements:') &&
                !line.includes('Match my writing') &&
                line.length >= 20) {
              response = line;
              break;
            }
          }
        }
      }

      // Check for rate limit or error messages
      if (response.includes('reached your limit') || response.includes('Premium+')) {
        logger.error('Grok rate limit reached! Need to wait or upgrade to Premium+');
        return null;
      }

      if (response.includes('JavaScript is not available')) {
        logger.error('Grok page has JavaScript error');
        return null;
      }

      if (!response || response.length < 10) {
        logger.warn('Could not extract valid response from Grok');
        return null;
      }

      // Clean up the response
      response = this.cleanResponse(response);

      logger.debug('Extracted Grok response', { response });
      return response;
    } catch (error) {
      logger.error('Error sending prompt to Grok', error);
      return null;
    }
  }

  private cleanResponse(response: string): string {
    let cleaned = response;

    // Remove any instruction text that might have leaked through
    const instructionPhrases = [
      'Provide ONLY the reply text',
      'without any explanation',
      'without explanation or quotes',
      'Keep it concise',
      'Max 280 characters',
      'Requirements:',
      'Match my writing style',
      'Here are examples',
      'My recent tweets:',
    ];

    for (const phrase of instructionPhrases) {
      const index = cleaned.indexOf(phrase);
      if (index !== -1) {
        // Truncate at the instruction phrase
        cleaned = cleaned.substring(0, index);
      }
    }

    // Remove numbered list prefixes from example tweets (e.g., "3. ")
    cleaned = cleaned.replace(/^\d+\.\s*/, '');

    // Remove quotes if present
    cleaned = cleaned.replace(/^["']|["']$/g, '');

    // Remove any "Here's a reply:" type prefixes
    cleaned = cleaned.replace(/^(here'?s?|here is)( a)?( reply)?:?\s*/i, '');

    // Remove trailing instruction fragments
    cleaned = cleaned.replace(/\.\.\.$/, '');

    // Truncate to 280 characters (Twitter limit)
    if (cleaned.length > 280) {
      cleaned = cleaned.substring(0, 277) + '...';
    }

    return cleaned.trim();
  }

  async checkGrokAvailability(): Promise<boolean> {
    try {
      await this.navigateToGrok();

      // Check if we can access Grok or if there's a paywall/restriction message
      const restrictionMessages = [
        'not available',
        'premium',
        'subscribe',
        'upgrade',
        'access denied',
      ];

      const bodyText = (await this.page.textContent('body'))?.toLowerCase() || '';

      const isRestricted = restrictionMessages.some((msg) => bodyText.includes(msg));

      if (isRestricted) {
        logger.warn('Grok may not be available or requires premium subscription');
        return false;
      }

      return true;
    } catch (error) {
      logger.error('Error checking Grok availability', error);
      return false;
    }
  }
}
