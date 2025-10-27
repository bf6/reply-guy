import inquirer from 'inquirer';
import chalk from 'chalk';
import { Suggestion } from '../utils/types.js';
import { truncate } from '../utils/helpers.js';

export class CLI {
  displayWelcome(): void {
    console.log(chalk.cyan.bold('\n=== X Post Suggester ===\n'));
  }

  displaySuggestion(suggestion: Suggestion): void {
    console.log(chalk.gray('─'.repeat(80)));
    console.log(chalk.bold(`\nSuggestion #${suggestion.id}`));
    console.log(chalk.gray(`Status: ${suggestion.status}`));
    console.log(chalk.gray(`Created: ${suggestion.createdAt.toLocaleString()}`));

    console.log(chalk.blue.bold('\n📝 Original Tweet:'));
    console.log(chalk.blue(`  @${suggestion.tweetAuthor}`));
    console.log(`  "${truncate(suggestion.tweetContent, 200)}"`);
    console.log(chalk.gray(`  ${suggestion.tweetUrl}`));

    console.log(chalk.green.bold('\n💡 Suggested Reply:'));
    console.log(chalk.green(`  "${suggestion.suggestedReply}"`));
    console.log('');
  }

  displaySuggestionList(suggestions: Suggestion[]): void {
    if (suggestions.length === 0) {
      console.log(chalk.yellow('\nNo suggestions found.\n'));
      return;
    }

    console.log(chalk.cyan.bold(`\n📋 ${suggestions.length} Suggestion(s):\n`));

    suggestions.forEach((s, i) => {
      const statusColor =
        s.status === 'pending'
          ? chalk.yellow
          : s.status === 'approved'
            ? chalk.green
            : s.status === 'posted'
              ? chalk.blue
              : chalk.red;

      console.log(
        `${i + 1}. [${statusColor(s.status.toUpperCase())}] #${s.id} - @${truncate(s.tweetAuthor, 20)}`
      );
      console.log(
        `   Tweet: ${truncate(s.tweetContent, 60)}`
      );
      console.log(
        `   Reply: ${truncate(s.suggestedReply, 60)}`
      );
      console.log('');
    });
  }

  async promptMainMenu(): Promise<string> {
    const answer = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'What would you like to do?',
        choices: [
          { name: '📥 View Pending Suggestions', value: 'view_pending' },
          { name: '✅ View Approved Suggestions', value: 'view_approved' },
          { name: '📮 Post Approved Suggestions', value: 'post_approved' },
          { name: '📊 View All Suggestions', value: 'view_all' },
          { name: '🔄 Refresh/Generate New Suggestions', value: 'refresh' },
          { name: '⚙️  Settings', value: 'settings' },
          { name: '🚪 Exit', value: 'exit' },
        ],
      },
    ]);

    return answer.action;
  }

  async promptSuggestionAction(suggestion: Suggestion): Promise<string> {
    const answer = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'What would you like to do with this suggestion?',
        choices: [
          { name: '✅ Approve', value: 'approve' },
          { name: '✏️  Edit', value: 'edit' },
          { name: '❌ Reject', value: 'reject' },
          { name: '🗑️  Delete', value: 'delete' },
          { name: '📮 Approve & Post Now', value: 'approve_post' },
          { name: '⬅️  Back', value: 'back' },
        ],
      },
    ]);

    return answer.action;
  }

  async promptEditReply(currentReply: string): Promise<string> {
    const answer = await inquirer.prompt([
      {
        type: 'editor',
        name: 'reply',
        message: 'Edit the reply:',
        default: currentReply,
      },
    ]);

    return answer.reply.trim();
  }

  async promptConfirmation(message: string): Promise<boolean> {
    const answer = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirmed',
        message,
        default: false,
      },
    ]);

    return answer.confirmed;
  }

  async promptSelectSuggestion(suggestions: Suggestion[]): Promise<number | null> {
    if (suggestions.length === 0) {
      return null;
    }

    const choices = suggestions.map((s) => ({
      name: `#${s.id} - ${truncate(s.tweetContent, 50)} → ${truncate(s.suggestedReply, 50)}`,
      value: s.id!,
    }));

    choices.push({ name: '⬅️  Back', value: -1 });

    const answer = await inquirer.prompt([
      {
        type: 'list',
        name: 'suggestionId',
        message: 'Select a suggestion:',
        choices,
        pageSize: 10,
      },
    ]);

    return answer.suggestionId === -1 ? null : answer.suggestionId;
  }

  displaySuccess(message: string): void {
    console.log(chalk.green.bold(`\n✓ ${message}\n`));
  }

  displayError(message: string): void {
    console.log(chalk.red.bold(`\n✗ ${message}\n`));
  }

  displayInfo(message: string): void {
    console.log(chalk.blue(`\nℹ ${message}\n`));
  }

  displayWarning(message: string): void {
    console.log(chalk.yellow(`\n⚠ ${message}\n`));
  }

  displayStats(stats: { pending: number; approved: number; posted: number; rejected: number }): void {
    console.log(chalk.cyan.bold('\n📊 Stats:'));
    console.log(`  ${chalk.yellow('Pending:')} ${stats.pending}`);
    console.log(`  ${chalk.green('Approved:')} ${stats.approved}`);
    console.log(`  ${chalk.blue('Posted:')} ${stats.posted}`);
    console.log(`  ${chalk.red('Rejected:')} ${stats.rejected}`);
    console.log('');
  }

  async pause(): Promise<void> {
    await inquirer.prompt([
      {
        type: 'input',
        name: 'continue',
        message: 'Press Enter to continue...',
      },
    ]);
  }
}
