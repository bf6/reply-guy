/**
 * Core types for the X Post Suggester
 */

export interface Tweet {
  id: string;
  author: string;
  authorHandle: string;
  content: string;
  timestamp: Date;
  likes: number;
  retweets: number;
  replies: number;
  url: string;
}

export interface Suggestion {
  id?: number;
  tweetId: string;
  tweetContent: string;
  tweetAuthor: string;
  tweetUrl: string;
  suggestedReply: string;
  originalReply?: string;
  editedReply?: string;
  rejectionReason?: string;
  status: 'pending' | 'approved' | 'rejected' | 'posted';
  createdAt: Date;
  updatedAt: Date;
}

export interface UserStyle {
  toneKeywords: string[];
  avgLength: number;
  commonPhrases: string[];
  hashtagUsage: boolean;
  emojiUsage: boolean;
  sampleTweets: string[];
}

export interface Config {
  xUsername: string;
  xPassword: string;
  checkIntervalMs: number;
  maxSuggestions: number;
  databasePath: string;
  browserHeadless: boolean;
  logLevel: string;
  logFile: string;
  llmProvider: 'openai' | 'claude' | 'grok';
  openaiApiKey?: string;
  claudeApiKey?: string;
}

export type FeedType = 'following' | 'foryou';
