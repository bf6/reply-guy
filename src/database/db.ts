import Database from 'better-sqlite3';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';
import { existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';

let db: Database.Database | null = null;

export function initializeDatabase(): Database.Database {
  if (db) {
    return db;
  }

  const dbDir = dirname(config.databasePath);
  if (!existsSync(dbDir)) {
    mkdirSync(dbDir, { recursive: true });
  }

  logger.info(`Initializing database at ${config.databasePath}`);
  db = new Database(config.databasePath);

  // Enable foreign keys
  db.pragma('foreign_keys = ON');

  // Create tables
  createTables(db);

  logger.info('Database initialized successfully');
  return db;
}

function createTables(database: Database.Database): void {
  // Suggestions table
  database.exec(`
    CREATE TABLE IF NOT EXISTS suggestions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tweet_id TEXT NOT NULL,
      tweet_content TEXT NOT NULL,
      tweet_author TEXT NOT NULL,
      tweet_url TEXT NOT NULL,
      suggested_reply TEXT NOT NULL,
      original_reply TEXT,
      edited_reply TEXT,
      rejection_reason TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(tweet_id)
    );
  `);

  // Create index on status for faster queries
  database.exec(`
    CREATE INDEX IF NOT EXISTS idx_suggestions_status ON suggestions(status);
  `);

  // Create index on created_at for sorting
  database.exec(`
    CREATE INDEX IF NOT EXISTS idx_suggestions_created_at ON suggestions(created_at);
  `);

  // User style cache table (for storing analyzed user style)
  database.exec(`
    CREATE TABLE IF NOT EXISTS user_style (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      style_data TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  logger.info('Database tables created/verified');

  // Run migrations for existing databases
  migrateTables(database);
}

function migrateTables(database: Database.Database): void {
  logger.info('Running database migrations...');

  // Check if feedback columns exist and add them if missing
  const tableInfo = database.pragma('table_info(suggestions)') as Array<{name: string}>;
  const columnNames = tableInfo.map(col => col.name);

  if (!columnNames.includes('original_reply')) {
    logger.info('Adding original_reply column');
    database.exec('ALTER TABLE suggestions ADD COLUMN original_reply TEXT');
  }

  if (!columnNames.includes('edited_reply')) {
    logger.info('Adding edited_reply column');
    database.exec('ALTER TABLE suggestions ADD COLUMN edited_reply TEXT');
  }

  if (!columnNames.includes('rejection_reason')) {
    logger.info('Adding rejection_reason column');
    database.exec('ALTER TABLE suggestions ADD COLUMN rejection_reason TEXT');
  }

  logger.info('Database migrations completed');
}

export function getDatabase(): Database.Database {
  if (!db) {
    return initializeDatabase();
  }
  return db;
}

export function closeDatabase(): void {
  if (db) {
    logger.info('Closing database connection');
    db.close();
    db = null;
  }
}
