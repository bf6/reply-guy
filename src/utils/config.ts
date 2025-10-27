import dotenv from 'dotenv';
import { Config } from './types.js';

// Load environment variables
dotenv.config();

export const config: Config = {
  xUsername: process.env.X_USERNAME || '',
  xPassword: process.env.X_PASSWORD || '',
  checkIntervalMs: parseInt(process.env.CHECK_INTERVAL_MS || '300000', 10),
  maxSuggestions: parseInt(process.env.MAX_SUGGESTIONS || '20', 10),
  databasePath: process.env.DATABASE_PATH || './data/suggestions.db',
  browserHeadless: process.env.BROWSER_HEADLESS === 'true',
  logLevel: process.env.LOG_LEVEL || 'info',
  logFile: process.env.LOG_FILE || './logs/app.log',
  llmProvider: (process.env.LLM_PROVIDER as 'openai' | 'claude' | 'grok') || 'openai',
  openaiApiKey: process.env.OPENAI_API_KEY,
  claudeApiKey: process.env.ANTHROPIC_API_KEY,
};

export function validateConfig(): void {
  if (!config.xUsername || !config.xPassword) {
    throw new Error('X_USERNAME and X_PASSWORD must be set in .env file');
  }
}
