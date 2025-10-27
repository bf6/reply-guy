import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';

export interface Credentials {
  username: string;
  password: string;
}

export function getCredentials(): Credentials {
  const { xUsername, xPassword } = config;

  if (!xUsername || !xPassword) {
    logger.error('Credentials not found in environment variables');
    throw new Error(
      'X credentials not configured. Please set X_USERNAME and X_PASSWORD in .env file'
    );
  }

  return {
    username: xUsername,
    password: xPassword,
  };
}

export function hasCredentials(): boolean {
  return Boolean(config.xUsername && config.xPassword);
}
