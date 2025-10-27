#!/usr/bin/env node

import { CommandHandler } from './cli/commands.js';
import { BackgroundService } from './service/background-service.js';
import { logger } from './utils/logger.js';
import chalk from 'chalk';

const USAGE = `
${chalk.cyan.bold('X Post Suggester')}

${chalk.bold('Usage:')}
  npm run dev [command]

${chalk.bold('Commands:')}
  cli        Start the interactive CLI to manage suggestions
  service    Start the background service to monitor feeds and generate suggestions
  help       Show this help message

${chalk.bold('Examples:')}
  npm run dev cli        # Start interactive CLI
  npm run dev service    # Start background service

${chalk.bold('Configuration:')}
  Copy .env.example to .env and configure your X credentials:
    X_USERNAME=your_username
    X_PASSWORD=your_password

${chalk.bold('Workflow:')}
  1. Configure your credentials in .env
  2. Start the background service: npm run service
  3. In another terminal, start the CLI: npm run cli
  4. Review, edit, and approve suggestions in the CLI
  5. Post approved suggestions to X
`;

async function main() {
  const command = process.argv[2] || 'help';

  try {
    switch (command) {
      case 'cli':
        console.log(chalk.cyan('Starting CLI...\n'));
        const cli = new CommandHandler();
        await cli.run();
        break;

      case 'service':
        console.log(chalk.cyan('Starting background service...\n'));
        const service = new BackgroundService();
        await service.start();
        break;

      case 'help':
      case '--help':
      case '-h':
        console.log(USAGE);
        break;

      default:
        console.log(chalk.red(`Unknown command: ${command}\n`));
        console.log(USAGE);
        process.exit(1);
    }
  } catch (error: any) {
    logger.error('Fatal error', error);
    console.error(chalk.red.bold('\n✗ Fatal Error:'), error.message);
    console.error(chalk.gray('\nCheck the logs for more details.'));
    process.exit(1);
  }
}

// Only run if this is the main module
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { CommandHandler, BackgroundService };
