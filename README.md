# X Post Suggester

An AI-powered tool that monitors your X (Twitter) feed, analyzes your writing style, and suggests witty replies using Grok.

## Features

- 🤖 **Automated Feed Monitoring**: Continuously watches your Following and For You feeds
- 🎨 **Style Analysis**: Learns your writing style from your existing tweets
- 💡 **AI-Powered Suggestions**: Uses Grok to generate replies that match your style
- 📥 **Suggestion Queue**: Maintains an inbox of suggested replies
- ✅ **Interactive CLI**: Review, edit, approve, or reject suggestions
- 📮 **One-Click Posting**: Post approved suggestions directly to X
- 🔄 **Background Service**: Runs continuously in the background

## Architecture

```
┌─────────────────────┐
│  Background Service │  (Monitors feeds, generates suggestions)
└──────────┬──────────┘
           │
           ├─► Feed Scraper ──► Style Analyzer ──► Grok Client ──► Suggestion Queue
           │
           └─► SQLite Database (Stores suggestions)
                     ▲
                     │
           ┌─────────┴─────────┐
           │   Interactive CLI  │  (Review, edit, post)
           └───────────────────┘
```

## Prerequisites

- Node.js 18+
- X (Twitter) account with credentials
- Access to Grok on X (Premium subscription may be required)

## Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd x-post-suggester
```

2. Install dependencies:
```bash
npm install
```

3. Install Playwright browsers:
```bash
npx playwright install chromium
```

4. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your credentials:
```env
X_USERNAME=your_username
X_PASSWORD=your_password
CHECK_INTERVAL_MS=300000
MAX_SUGGESTIONS=20
BROWSER_HEADLESS=false
```

## Usage

### Starting the Background Service

The background service monitors your X feeds and generates suggestions:

```bash
npm run service
```

This will:
1. Log in to X using your credentials
2. Analyze your tweet style
3. Monitor Following and For You feeds every 5 minutes (configurable)
4. Generate suggestions using Grok
5. Store suggestions in the database

### Using the CLI

In a separate terminal, start the interactive CLI:

```bash
npm run cli
```

The CLI allows you to:
- 📥 View pending suggestions
- ✅ Approve suggestions for posting
- ✏️ Edit suggestions before approving
- ❌ Reject suggestions you don't want
- 📮 Post approved suggestions to X

### Development Mode

Run with TypeScript directly (no build step):

```bash
npm run dev cli       # Start CLI
npm run dev service   # Start background service
```

### Production Build

Build and run compiled JavaScript:

```bash
npm run build
npm start cli
npm start service
```

## Configuration

All configuration is done via environment variables in `.env`:

| Variable | Description | Default |
|----------|-------------|---------|
| `X_USERNAME` | Your X username or email | Required |
| `X_PASSWORD` | Your X password | Required |
| `CHECK_INTERVAL_MS` | How often to check feeds (ms) | 300000 (5 min) |
| `MAX_SUGGESTIONS` | Maximum pending suggestions | 20 |
| `DATABASE_PATH` | Path to SQLite database | ./data/suggestions.db |
| `BROWSER_HEADLESS` | Run browser in headless mode | false |
| `LOG_LEVEL` | Logging level (debug, info, warn, error) | info |
| `LOG_FILE` | Path to log file | ./logs/app.log |

## Project Structure

```
src/
├── auth/
│   └── credentials.ts         # Credential management
├── browser/
│   ├── session.ts             # Browser session management
│   ├── login.ts               # X login automation
│   └── grok.ts                # Grok integration via X UI
├── scraper/
│   └── feed-scraper.ts        # Feed monitoring and tweet extraction
├── analyzer/
│   └── style-analyzer.ts      # Tweet style analysis
├── generator/
│   └── suggestion-generator.ts # Suggestion generation orchestration
├── database/
│   ├── db.ts                  # Database initialization
│   └── models.ts              # Data models and CRUD operations
├── queue/
│   └── suggestion-queue.ts    # Suggestion queue management
├── poster/
│   └── tweet-poster.ts        # Post tweets to X
├── cli/
│   ├── commands.ts            # CLI command handlers
│   └── ui.ts                  # CLI user interface
├── service/
│   └── background-service.ts  # Background monitoring service
├── utils/
│   ├── types.ts               # TypeScript types
│   ├── config.ts              # Configuration loader
│   ├── logger.ts              # Winston logger setup
│   └── helpers.ts             # Utility functions
└── index.ts                   # Main entry point
```

## How It Works

### 1. Style Analysis

When you first run the service, it scrapes your recent tweets and analyzes:
- Average tweet length
- Common keywords and phrases
- Emoji usage patterns
- Hashtag usage patterns
- Tone and style characteristics

This creates a profile that Grok uses to match your writing style.

### 2. Feed Monitoring

The background service:
1. Scrapes tweets from your Following and For You feeds
2. Filters tweets based on engagement (avoids viral tweets)
3. Identifies good opportunities for replies
4. Sends tweet content + your style profile to Grok
5. Stores generated suggestions in the database

### 3. Review & Approval

Using the CLI, you can:
- View all pending suggestions
- See the original tweet and suggested reply side-by-side
- Approve, edit, reject, or delete suggestions
- Post individual suggestions or batch post all approved ones

### 4. Posting

When you approve and post:
1. Browser navigates to the tweet URL
2. Clicks the reply button
3. Fills in your approved text
4. Submits the reply
5. Marks suggestion as "posted" in the database

## Troubleshooting

### Login Issues

If X asks for additional verification:
- The tool will pause and wait 60 seconds for manual verification
- Complete the verification in the browser window
- The tool will continue automatically

### Grok Not Available

If Grok is unavailable:
- Ensure you have X Premium (Grok access may require premium)
- Check the logs for specific error messages
- Try running with `BROWSER_HEADLESS=false` to see what's happening

### Rate Limiting

If you hit rate limits:
- Increase `CHECK_INTERVAL_MS` to check less frequently
- Reduce the number of tweets processed per iteration
- Add more delays between operations

### Browser Session Lost

If the browser session expires:
- Delete `.auth/playwright-state.json`
- Restart the background service
- It will re-login and save a new session

## Security Notes

- **Credentials**: Never commit your `.env` file. It contains sensitive credentials.
- **Session State**: The `.auth/` directory contains browser session data. Don't share it.
- **Database**: The SQLite database contains your suggestions. Back it up if needed.

## Limitations

- Requires Grok access on X (may need premium subscription)
- X's UI can change, breaking selectors (will need updates)
- Rate limiting on X may affect scraping frequency
- Grok response parsing may need adjustment based on UI changes

## Development

### Running Tests

```bash
npm test
```

### Type Checking

```bash
npx tsc --noEmit
```

### Linting

Add your preferred linter configuration.

## Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT

## Disclaimer

This tool automates interaction with X (Twitter). Use responsibly and in accordance with X's Terms of Service. The authors are not responsible for any account actions taken by X.
