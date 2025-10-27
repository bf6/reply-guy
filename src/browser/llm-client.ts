import { logger } from '../utils/logger.js';
import { UserStyle } from '../utils/types.js';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';

export interface FeedbackData {
  edits: Array<{original: string, edited: string}>;
  rejections: Array<{reply: string, reason: string}>;
}

export interface LLMClient {
  generateReply(tweetContent: string, tweetAuthor: string, userStyle: UserStyle, feedback?: FeedbackData): Promise<string | null>;
}

export class OpenAIClient implements LLMClient {
  private client: OpenAI;

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey });
  }

  async generateReply(tweetContent: string, tweetAuthor: string, userStyle: UserStyle, feedback?: FeedbackData): Promise<string | null> {
    try {
      logger.info('Generating reply via OpenAI');

      const prompt = this.createPrompt(tweetContent, tweetAuthor, userStyle, feedback);

      const requestBody = {
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are a snarky gen z Twitter user. Write all lowercase, no emojis, no hashtags. Match their energy, keep it concise.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 150,
        temperature: 0.9,
      };

      logger.debug('OpenAI API Request:', requestBody);

      const response = await this.client.chat.completions.create(requestBody);

      logger.debug('OpenAI API Response:', {
        model: response.model,
        usage: response.usage,
        finish_reason: response.choices[0]?.finish_reason,
        content: response.choices[0]?.message?.content
      });

      const reply = response.choices[0]?.message?.content?.trim();

      if (!reply) {
        logger.warn('No response from OpenAI');
        return null;
      }

      logger.info('Generated reply from OpenAI');
      return this.cleanResponse(reply);
    } catch (error) {
      logger.error('Error generating reply via OpenAI', error);
      return null;
    }
  }

  private createPrompt(tweetContent: string, tweetAuthor: string, userStyle: UserStyle, feedback?: FeedbackData): string {
    let prompt = `Write a reply to this tweet from @${tweetAuthor}:\n\n`;
    prompt += `"${tweetContent}"\n\n`;

    if (userStyle.sampleTweets.length > 0) {
      prompt += `Match my writing style. Here are examples of my tweets:\n`;
      userStyle.sampleTweets.slice(0, 3).forEach((tweet, i) => {
        prompt += `${i + 1}. "${tweet}"\n`;
      });
      prompt += `\n`;
    }

    prompt += `Tone requirements:\n`;
    prompt += `- Match their energy - respond with the same tone and intensity as the original tweet\n`;
    prompt += `- Snarky, gen z core vibes\n`;
    prompt += `- All lowercase (no capital letters)\n`;
    prompt += `- Less is more - be concise\n`;
    prompt += `- NO emojis\n`;
    prompt += `- NO hashtags\n`;
    prompt += `- Keep it around ${userStyle.avgLength} characters\n`;
    prompt += `- Be authentic and engaging\n`;

    // Add feedback data if available
    if (feedback) {
      if (feedback.edits && feedback.edits.length > 0) {
        prompt += `\nPrevious edits I made (learn from these):\n`;
        feedback.edits.slice(-5).forEach((edit, i) => {
          prompt += `${i + 1}. Original: "${edit.original}" → Edited to: "${edit.edited}"\n`;
        });
      }

      if (feedback.rejections && feedback.rejections.length > 0) {
        prompt += `\nReplies I rejected (avoid these patterns):\n`;
        feedback.rejections.slice(-5).forEach((rejection, i) => {
          prompt += `${i + 1}. "${rejection.reply}" - Reason: ${rejection.reason}\n`;
        });
      }
    }

    prompt += `\nProvide ONLY the reply text, without explanation or quotes. Max 280 characters.`;

    return prompt;
  }

  private cleanResponse(response: string): string {
    let cleaned = response.replace(/^["']|["']$/g, '').trim();
    if (cleaned.length > 280) {
      cleaned = cleaned.substring(0, 277) + '...';
    }
    return cleaned;
  }
}

export class ClaudeClient implements LLMClient {
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async generateReply(tweetContent: string, tweetAuthor: string, userStyle: UserStyle, feedback?: FeedbackData): Promise<string | null> {
    try {
      logger.info('Generating reply via Claude');

      const prompt = this.createPrompt(tweetContent, tweetAuthor, userStyle, feedback);

      const requestBody = {
        model: 'claude-3-5-haiku-20241022',
        max_tokens: 150,
        temperature: 1,
        messages: [
          { role: 'user', content: prompt }
        ],
      };

      logger.debug('Claude API Request:', requestBody);

      const response = await this.client.messages.create(requestBody);

      logger.debug('Claude API Response:', {
        model: response.model,
        usage: response.usage,
        stop_reason: response.stop_reason,
        content: response.content
      });

      const reply = response.content[0]?.type === 'text' ? response.content[0].text.trim() : null;

      if (!reply) {
        logger.warn('No response from Claude');
        return null;
      }

      logger.info('Generated reply from Claude');
      return this.cleanResponse(reply);
    } catch (error) {
      logger.error('Error generating reply via Claude', error);
      return null;
    }
  }

  private createPrompt(tweetContent: string, tweetAuthor: string, userStyle: UserStyle, feedback?: FeedbackData): string {
    let prompt = `Write a reply to this tweet from @${tweetAuthor}:\n\n`;
    prompt += `"${tweetContent}"\n\n`;

    if (userStyle.sampleTweets.length > 0) {
      prompt += `Match my writing style. Here are examples of my tweets:\n`;
      userStyle.sampleTweets.slice(0, 3).forEach((tweet, i) => {
        prompt += `${i + 1}. "${tweet}"\n`;
      });
      prompt += `\n`;
    }

    prompt += `Tone requirements:\n`;
    prompt += `- Match their energy - respond with the same tone and intensity as the original tweet\n`;
    prompt += `- Snarky, gen z core vibes\n`;
    prompt += `- All lowercase (no capital letters)\n`;
    prompt += `- Less is more - be concise\n`;
    prompt += `- NO emojis\n`;
    prompt += `- NO hashtags\n`;
    prompt += `- Keep it around ${userStyle.avgLength} characters\n`;
    prompt += `- Be authentic and engaging\n`;

    // Add feedback data if available
    if (feedback) {
      if (feedback.edits && feedback.edits.length > 0) {
        prompt += `\nPrevious edits I made (learn from these):\n`;
        feedback.edits.slice(-5).forEach((edit, i) => {
          prompt += `${i + 1}. Original: "${edit.original}" → Edited to: "${edit.edited}"\n`;
        });
      }

      if (feedback.rejections && feedback.rejections.length > 0) {
        prompt += `\nReplies I rejected (avoid these patterns):\n`;
        feedback.rejections.slice(-5).forEach((rejection, i) => {
          prompt += `${i + 1}. "${rejection.reply}" - Reason: ${rejection.reason}\n`;
        });
      }
    }

    prompt += `\nProvide ONLY the reply text, without explanation or quotes. Max 280 characters.`;

    return prompt;
  }

  private cleanResponse(response: string): string {
    let cleaned = response.replace(/^["']|["']$/g, '').trim();
    if (cleaned.length > 280) {
      cleaned = cleaned.substring(0, 277) + '...';
    }
    return cleaned;
  }
}

export function createLLMClient(provider: 'openai' | 'claude' | 'grok', apiKey?: string, page?: any): LLMClient {
  if (provider === 'openai') {
    if (!apiKey) throw new Error('OpenAI API key is required');
    return new OpenAIClient(apiKey);
  }

  if (provider === 'claude') {
    if (!apiKey) throw new Error('Claude API key is required');
    return new ClaudeClient(apiKey);
  }

  if (provider === 'grok') {
    if (!page) throw new Error('Playwright page is required for Grok');
    // Import and return GrokClient (we'll keep it as fallback)
    const { GrokClient } = require('./grok.js');
    return new GrokClient(page);
  }

  throw new Error(`Unknown LLM provider: ${provider}`);
}
