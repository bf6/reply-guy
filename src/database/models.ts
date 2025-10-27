import { getDatabase } from './db.js';
import { Suggestion, UserStyle } from '../utils/types.js';
import { logger } from '../utils/logger.js';

export class SuggestionModel {
  static create(suggestion: Omit<Suggestion, 'id' | 'createdAt' | 'updatedAt'>): number {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO suggestions (tweet_id, tweet_content, tweet_author, tweet_url, suggested_reply, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    try {
      const result = stmt.run(
        suggestion.tweetId,
        suggestion.tweetContent,
        suggestion.tweetAuthor,
        suggestion.tweetUrl,
        suggestion.suggestedReply,
        suggestion.status
      );
      logger.info(`Created suggestion with ID: ${result.lastInsertRowid}`);
      return Number(result.lastInsertRowid);
    } catch (error: any) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        logger.warn(`Suggestion for tweet ${suggestion.tweetId} already exists`);
        throw new Error('Suggestion for this tweet already exists');
      }
      throw error;
    }
  }

  static findById(id: number): Suggestion | null {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM suggestions WHERE id = ?');
    const row = stmt.get(id) as any;

    if (!row) return null;

    return this.mapRowToSuggestion(row);
  }

  static findAll(): Suggestion[] {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM suggestions ORDER BY created_at DESC');
    const rows = stmt.all() as any[];

    return rows.map(this.mapRowToSuggestion);
  }

  static findByStatus(status: Suggestion['status']): Suggestion[] {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM suggestions WHERE status = ? ORDER BY created_at DESC');
    const rows = stmt.all(status) as any[];

    return rows.map(this.mapRowToSuggestion);
  }

  static updateStatus(id: number, status: Suggestion['status']): void {
    const db = getDatabase();
    const stmt = db.prepare(`
      UPDATE suggestions
      SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    stmt.run(status, id);
    logger.info(`Updated suggestion ${id} status to ${status}`);
  }

  static updateReply(id: number, suggestedReply: string): void {
    const db = getDatabase();
    const stmt = db.prepare(`
      UPDATE suggestions
      SET suggested_reply = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    stmt.run(suggestedReply, id);
    logger.info(`Updated suggestion ${id} reply`);
  }

  static delete(id: number): void {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM suggestions WHERE id = ?');
    stmt.run(id);
    logger.info(`Deleted suggestion ${id}`);
  }

  static countByStatus(status: Suggestion['status']): number {
    const db = getDatabase();
    const stmt = db.prepare('SELECT COUNT(*) as count FROM suggestions WHERE status = ?');
    const result = stmt.get(status) as any;
    return result.count;
  }

  private static mapRowToSuggestion(row: any): Suggestion {
    return {
      id: row.id,
      tweetId: row.tweet_id,
      tweetContent: row.tweet_content,
      tweetAuthor: row.tweet_author,
      tweetUrl: row.tweet_url,
      suggestedReply: row.suggested_reply,
      status: row.status,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}

export class UserStyleModel {
  static save(style: UserStyle): void {
    const db = getDatabase();

    // Delete old style data
    db.prepare('DELETE FROM user_style').run();

    // Insert new style data
    const stmt = db.prepare(`
      INSERT INTO user_style (style_data)
      VALUES (?)
    `);

    stmt.run(JSON.stringify(style));
    logger.info('Saved user style to database');
  }

  static get(): UserStyle | null {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM user_style ORDER BY created_at DESC LIMIT 1');
    const row = stmt.get() as any;

    if (!row) return null;

    return JSON.parse(row.style_data);
  }
}
