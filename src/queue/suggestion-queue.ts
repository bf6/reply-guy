import { SuggestionModel } from '../database/models.js';
import { Suggestion } from '../utils/types.js';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';

export class SuggestionQueue {
  addSuggestion(
    tweetId: string,
    tweetContent: string,
    tweetAuthor: string,
    tweetUrl: string,
    suggestedReply: string
  ): number | null {
    try {
      // Check if we've reached max suggestions
      const pendingCount = SuggestionModel.countByStatus('pending');
      if (pendingCount >= config.maxSuggestions) {
        logger.warn(
          `Max suggestions limit reached (${config.maxSuggestions}). Skipping new suggestion.`
        );
        return null;
      }

      // Create new suggestion
      const id = SuggestionModel.create({
        tweetId,
        tweetContent,
        tweetAuthor,
        tweetUrl,
        suggestedReply,
        status: 'pending',
      });

      return id;
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        logger.debug(`Suggestion for tweet ${tweetId} already exists, skipping`);
        return null;
      }
      throw error;
    }
  }

  getPendingSuggestions(): Suggestion[] {
    return SuggestionModel.findByStatus('pending');
  }

  getApprovedSuggestions(): Suggestion[] {
    return SuggestionModel.findByStatus('approved');
  }

  getRejectedSuggestions(): Suggestion[] {
    return SuggestionModel.findByStatus('rejected');
  }

  getPostedSuggestions(): Suggestion[] {
    return SuggestionModel.findByStatus('posted');
  }

  getAllSuggestions(): Suggestion[] {
    return SuggestionModel.findAll();
  }

  getSuggestion(id: number): Suggestion | null {
    return SuggestionModel.findById(id);
  }

  approveSuggestion(id: number): void {
    SuggestionModel.updateStatus(id, 'approved');
  }

  rejectSuggestion(id: number): void {
    SuggestionModel.updateStatus(id, 'rejected');
  }

  markAsPosted(id: number): void {
    SuggestionModel.updateStatus(id, 'posted');
  }

  editSuggestion(id: number, newReply: string): void {
    SuggestionModel.updateReply(id, newReply);
  }

  deleteSuggestion(id: number): void {
    SuggestionModel.delete(id);
  }

  getPendingCount(): number {
    return SuggestionModel.countByStatus('pending');
  }

  getApprovedCount(): number {
    return SuggestionModel.countByStatus('approved');
  }
}

// Singleton instance
let queueInstance: SuggestionQueue | null = null;

export function getSuggestionQueue(): SuggestionQueue {
  if (!queueInstance) {
    queueInstance = new SuggestionQueue();
  }
  return queueInstance;
}
