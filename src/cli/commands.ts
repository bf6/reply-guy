import { CLI } from './ui.js';
import { getSuggestionQueue } from '../queue/suggestion-queue.js';
import { getBrowserSession, closeBrowserSession } from '../browser/session.js';
import { ensureLoggedIn } from '../browser/login.js';
import { TweetPoster } from '../poster/tweet-poster.js';
import { logger } from '../utils/logger.js';
import { initializeDatabase } from '../database/db.js';
import { SuggestionModel } from '../database/models.js';

export class CommandHandler {
  private cli: CLI;
  private queue: ReturnType<typeof getSuggestionQueue>;

  constructor() {
    this.cli = new CLI();
    this.queue = getSuggestionQueue();
  }

  async run(): Promise<void> {
    try {
      // Initialize database
      initializeDatabase();

      this.cli.displayWelcome();

      let running = true;
      while (running) {
        const action = await this.cli.promptMainMenu();

        switch (action) {
          case 'view_pending':
            await this.viewPendingSuggestions();
            break;
          case 'view_approved':
            await this.viewApprovedSuggestions();
            break;
          case 'view_all':
            await this.viewAllSuggestions();
            break;
          case 'post_approved':
            await this.postApprovedSuggestions();
            break;
          case 'refresh':
            this.cli.displayInfo('Background service should be running to generate new suggestions');
            await this.cli.pause();
            break;
          case 'settings':
            await this.showSettings();
            break;
          case 'exit':
            running = false;
            break;
        }
      }

      this.cli.displaySuccess('Goodbye!');
    } catch (error) {
      logger.error('Error in command handler', error);
      this.cli.displayError('An error occurred');
    }
  }

  private async viewPendingSuggestions(): Promise<void> {
    const suggestions = this.queue.getPendingSuggestions();
    this.cli.displaySuggestionList(suggestions);

    if (suggestions.length > 0) {
      const suggestionId = await this.cli.promptSelectSuggestion(suggestions);

      if (suggestionId !== null) {
        await this.handleSuggestion(suggestionId);
      }
    } else {
      await this.cli.pause();
    }
  }

  private async viewApprovedSuggestions(): Promise<void> {
    const suggestions = this.queue.getApprovedSuggestions();
    this.cli.displaySuggestionList(suggestions);

    if (suggestions.length > 0) {
      const suggestionId = await this.cli.promptSelectSuggestion(suggestions);

      if (suggestionId !== null) {
        await this.handleSuggestion(suggestionId);
      }
    } else {
      await this.cli.pause();
    }
  }

  private async viewAllSuggestions(): Promise<void> {
    const suggestions = this.queue.getAllSuggestions();
    this.cli.displaySuggestionList(suggestions);

    if (suggestions.length > 0) {
      const suggestionId = await this.cli.promptSelectSuggestion(suggestions);

      if (suggestionId !== null) {
        await this.handleSuggestion(suggestionId);
      }
    } else {
      await this.cli.pause();
    }
  }

  private async handleSuggestion(suggestionId: number): Promise<void> {
    const suggestion = this.queue.getSuggestion(suggestionId);

    if (!suggestion) {
      this.cli.displayError('Suggestion not found');
      await this.cli.pause();
      return;
    }

    this.cli.displaySuggestion(suggestion);

    const action = await this.cli.promptSuggestionAction(suggestion);

    switch (action) {
      case 'approve':
        this.queue.approveSuggestion(suggestionId);
        this.cli.displaySuccess('Suggestion approved!');
        await this.cli.pause();
        break;

      case 'reject':
        this.queue.rejectSuggestion(suggestionId);
        this.cli.displaySuccess('Suggestion rejected');
        await this.cli.pause();
        break;

      case 'delete':
        const confirmDelete = await this.cli.promptConfirmation(
          'Are you sure you want to delete this suggestion?'
        );
        if (confirmDelete) {
          this.queue.deleteSuggestion(suggestionId);
          this.cli.displaySuccess('Suggestion deleted');
        }
        await this.cli.pause();
        break;

      case 'edit':
        const newReply = await this.cli.promptEditReply(suggestion.suggestedReply);
        if (newReply && newReply !== suggestion.suggestedReply) {
          this.queue.editSuggestion(suggestionId, newReply);
          this.cli.displaySuccess('Suggestion updated!');
        }
        await this.cli.pause();
        break;

      case 'approve_post':
        await this.approveAndPost(suggestion);
        break;

      case 'back':
        // Do nothing, just return
        break;
    }
  }

  private async approveAndPost(suggestion: any): Promise<void> {
    try {
      this.cli.displayInfo('Initializing browser and posting...');

      const session = await getBrowserSession();
      const page = session.getPage();

      await ensureLoggedIn(page);

      const poster = new TweetPoster(page);

      // Approve first
      this.queue.approveSuggestion(suggestion.id!);

      // Post
      const success = await poster.postReply(suggestion);

      if (success) {
        this.cli.displaySuccess('Reply posted successfully!');
      } else {
        this.cli.displayError('Failed to post reply');
      }

      await closeBrowserSession();
    } catch (error) {
      logger.error('Error posting reply', error);
      this.cli.displayError('Error posting reply');
    }

    await this.cli.pause();
  }

  private async postApprovedSuggestions(): Promise<void> {
    const approved = this.queue.getApprovedSuggestions();

    if (approved.length === 0) {
      this.cli.displayInfo('No approved suggestions to post');
      await this.cli.pause();
      return;
    }

    const confirmed = await this.cli.promptConfirmation(
      `Post ${approved.length} approved suggestion(s)?`
    );

    if (!confirmed) {
      return;
    }

    try {
      this.cli.displayInfo('Initializing browser and posting...');

      const session = await getBrowserSession();
      const page = session.getPage();

      await ensureLoggedIn(page);

      const poster = new TweetPoster(page);
      const count = await poster.postApprovedSuggestions();

      this.cli.displaySuccess(`Posted ${count} of ${approved.length} suggestions`);

      await closeBrowserSession();
    } catch (error) {
      logger.error('Error posting approved suggestions', error);
      this.cli.displayError('Error posting suggestions');
    }

    await this.cli.pause();
  }

  private async showSettings(): Promise<void> {
    const stats = {
      pending: this.queue.getPendingCount(),
      approved: this.queue.getApprovedCount(),
      posted: SuggestionModel.countByStatus('posted'),
      rejected: SuggestionModel.countByStatus('rejected'),
    };

    this.cli.displayStats(stats);
    await this.cli.pause();
  }
}

// Main entry point for CLI
if (import.meta.url === `file://${process.argv[1]}`) {
  const handler = new CommandHandler();
  handler.run().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}
