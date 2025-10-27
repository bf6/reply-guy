# X Post Suggester

An AI-powered tool that monitors your X (Twitter) feed, analyzes your writing style, and suggests witty replies using your choice of AI provider (OpenAI, Claude, or Grok).

## Features

- 🤖 **Automated Feed Monitoring**: Continuously watches your Following and For You feeds
- 🎨 **Style Analysis**: Learns your writing style from your existing tweets
- 💡 **Multiple AI Providers**: Choose between OpenAI (recommended), Claude, or Grok
- 🌐 **Web UI**: Modern web interface for managing suggestions
- 🔌 **REST API**: HTTP API for integrations and custom workflows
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
           ├─► Feed Scraper ──► Style Analyzer ──► LLM Client ──► Suggestion Queue
           │                                          (OpenAI/Claude/Grok)
           │
           └─► SQLite Database (Stores suggestions)
                     ▲
                     │
           ┌─────────┴─────────┬──────────────┬──────────────┐
           │   Interactive CLI  │   Web UI     │  REST API    │
           │   (Review, post)   │  (Browser)   │ (HTTP/JSON)  │
           └───────────────────┴──────────────┴──────────────┘
```

## Prerequisites

- Node.js 18+
- X (Twitter) account with credentials
- **One of the following AI providers:**
  - OpenAI API key (recommended - ~$0.45/month for 100 suggestions/day)
  - Anthropic API key (Claude - ~$0.75/month for 100 suggestions/day)
  - X Premium+ for Grok access (via X UI - $16/month, slower with rate limits)

See [LLM_SETUP.md](LLM_SETUP.md) for detailed provider comparison and setup instructions.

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
# X (Twitter) Credentials
X_USERNAME=your_username
X_PASSWORD=your_password

# LLM Provider (choose one: openai, claude, or grok)
LLM_PROVIDER=openai

# API Keys (only need the one for your chosen provider)
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxx    # Get from https://platform.openai.com/api-keys
ANTHROPIC_API_KEY=                      # Get from https://console.anthropic.com/

# Configuration
CHECK_INTERVAL_MS=300000
MAX_SUGGESTIONS=20
BROWSER_HEADLESS=false
```

See [LLM_SETUP.md](LLM_SETUP.md) for detailed setup instructions for each provider.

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
4. Generate suggestions using your chosen LLM provider (OpenAI/Claude/Grok)
5. Store suggestions in the database

### Three Ways to Manage Suggestions

#### Option 1: Web UI (Recommended)

Start the web interface and API server:

```bash
# Terminal 1: Background service
npm run service

# Terminal 2: API server
npm run api

# Terminal 3: Web UI
npm run web
```

Open http://localhost:5173 in your browser to:
- View suggestions in a modern interface
- Approve, edit, or reject suggestions
- Post approved suggestions to X

#### Option 2: Interactive CLI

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

#### Option 3: REST API

Start the API server:

```bash
npm run api
```

The API runs on http://localhost:3000 with endpoints:
- `GET /api/suggestions` - List all suggestions
- `GET /api/suggestions/:id` - Get a specific suggestion
- `PUT /api/suggestions/:id` - Update suggestion status
- `POST /api/suggestions/:id/post` - Post a suggestion to X
- `GET /api/stats` - Get statistics

### All Available Commands

| Command | Description |
|---------|-------------|
| `npm run service` | Start background monitoring service |
| `npm run cli` | Start interactive CLI |
| `npm run api` | Start REST API server (port 3000) |
| `npm run web` | Start web UI dev server (port 5173) |
| `npm run web:build` | Build web UI for production |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Run compiled JavaScript |
| `npm run dev` | Run TypeScript directly with tsx |

## Configuration

All configuration is done via environment variables in `.env`:

| Variable | Description | Default |
|----------|-------------|---------|
| `X_USERNAME` | Your X username or email | Required |
| `X_PASSWORD` | Your X password | Required |
| `LLM_PROVIDER` | AI provider: `openai`, `claude`, or `grok` | Required |
| `OPENAI_API_KEY` | OpenAI API key (if using openai) | - |
| `ANTHROPIC_API_KEY` | Anthropic API key (if using claude) | - |
| `CHECK_INTERVAL_MS` | How often to check feeds (ms) | 300000 (5 min) |
| `MAX_SUGGESTIONS` | Maximum pending suggestions | 20 |
| `DATABASE_PATH` | Path to SQLite database | ./data/suggestions.db |
| `BROWSER_HEADLESS` | Run browser in headless mode | false |
| `LOG_LEVEL` | Logging level (debug, info, warn, error) | info |
| `LOG_FILE` | Path to log file | ./logs/app.log |

### Choosing an LLM Provider

| Provider | Cost | Speed | Quality | Rate Limits | Setup |
|----------|------|-------|---------|-------------|-------|
| **OpenAI** | 💰 Cheapest | ⚡ Fastest | ⭐⭐⭐⭐ | ✅ 10K/day | API key only |
| **Claude** | 💰💰 Moderate | ⚡ Fast | ⭐⭐⭐⭐⭐ | ✅ High | API key only |
| **Grok** | 💰💰💰 Subscription | 🐌 Slow | ⭐⭐⭐ | ❌ 10/12hr | X Premium+ |

**Recommendation:** Use **OpenAI** (gpt-4o-mini) for the best balance of cost, speed, and quality.

See [LLM_SETUP.md](LLM_SETUP.md) for detailed comparison and setup instructions.

## Project Structure

```
src/
├── auth/
│   └── credentials.ts         # Credential management
├── browser/
│   ├── session.ts             # Browser session management
│   ├── login.ts               # X login automation
│   ├── grok.ts                # Grok integration via X UI
│   └── llm-client.ts          # Multi-provider LLM client (OpenAI/Claude/Grok)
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
├── server/
│   └── api.ts                 # Express REST API server
├── service/
│   └── background-service.ts  # Background monitoring service
├── utils/
│   ├── types.ts               # TypeScript types
│   ├── config.ts              # Configuration loader
│   ├── logger.ts              # Winston logger setup
│   └── helpers.ts             # Utility functions
├── index.ts                   # Main entry point
└── web/                       # React web UI (Vite)
    └── ...                    # Frontend components
```

## How It Works

### 1. Style Analysis

When you first run the service, it scrapes your recent tweets and analyzes:
- Average tweet length
- Common keywords and phrases
- Emoji usage patterns
- Hashtag usage patterns
- Tone and style characteristics

This creates a profile that your chosen LLM provider uses to match your writing style.

### 2. Feed Monitoring

The background service:
1. Scrapes tweets from your Following and For You feeds
2. Filters tweets based on engagement (avoids viral tweets)
3. Identifies good opportunities for replies
4. Sends tweet content + your style profile to your chosen LLM provider
5. Stores generated suggestions in the database

### 3. Review & Approval

Using the Web UI, CLI, or API, you can:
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

### LLM Provider Issues

**OpenAI errors:**
- Verify your `OPENAI_API_KEY` is correct
- Check you have credits at https://platform.openai.com/usage
- Ensure `LLM_PROVIDER=openai` is set in `.env`

**Claude errors:**
- Verify your `ANTHROPIC_API_KEY` is correct
- Check you have credits at https://console.anthropic.com/
- Ensure `LLM_PROVIDER=claude` is set in `.env`

**Grok not available:**
- Ensure you have X Premium+ subscription
- Verify you can access Grok at x.com/i/grok
- Try running with `BROWSER_HEADLESS=false` to see what's happening
- Ensure `LLM_PROVIDER=grok` is set in `.env`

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

- **Grok option only**: Requires X Premium+ subscription and is slower with rate limits
- **OpenAI/Claude options**: Require API keys and credits, but are faster and more reliable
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
