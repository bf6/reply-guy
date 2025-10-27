# Quick Start Guide

## Setup (5 minutes)

1. **Install dependencies** (already done):
```bash
npm install
npx playwright install chromium
```

2. **Configure your X credentials**:

Edit `.env` file:
```bash
# Required
X_USERNAME=your_x_username_or_email
X_PASSWORD=your_x_password

# Optional (defaults are fine for testing)
CHECK_INTERVAL_MS=300000      # Check every 5 minutes
MAX_SUGGESTIONS=20            # Max suggestions in queue
BROWSER_HEADLESS=false        # Set to false to see browser
```

## Running the Tool

### Method 1: Separate Terminals (Recommended)

**Terminal 1 - Background Service:**
```bash
npm run service
```
This will:
- Log in to X
- Analyze your writing style
- Monitor your feeds every 5 minutes
- Generate suggestions using Grok
- Store them in the database

**Terminal 2 - Interactive CLI:**
```bash
npm run cli
```
This lets you:
- View pending suggestions
- Approve/edit/reject suggestions
- Post approved suggestions to X

### Method 2: Service Only

Run just the background service and use the CLI later:
```bash
npm run service
```

When you want to check suggestions:
```bash
npm run cli
```

## First Time Usage

When you first run the service:

1. **Browser will open** (unless headless mode)
2. **Login to X** - It will automatically login using your credentials
3. **Possible verification** - If X asks for phone/email verification:
   - Complete it manually in the browser
   - The tool will wait 60 seconds
4. **Style analysis** - It will scrape your recent tweets to learn your style
5. **Feed monitoring starts** - It will check feeds every 5 minutes

## Using the CLI

Main menu options:

- **📥 View Pending Suggestions** - See new suggestions waiting for review
- **✅ View Approved Suggestions** - See suggestions you've approved
- **📮 Post Approved Suggestions** - Post all approved suggestions to X
- **📊 View All Suggestions** - See everything (pending/approved/rejected/posted)
- **⚙️ Settings** - View stats and configuration

For each suggestion you can:
- ✅ **Approve** - Mark as ready to post
- ✏️ **Edit** - Modify the suggestion before approving
- ❌ **Reject** - Don't want to use this one
- 🗑️ **Delete** - Remove from database
- 📮 **Approve & Post Now** - Approve and immediately post to X

## Workflow Example

```
┌────────────────────────────────────────────────────┐
│ 1. Start background service (Terminal 1)          │
│    npm run service                                 │
│                                                     │
│    → Logs in to X                                 │
│    → Analyzes your style                          │
│    → Starts monitoring feeds                       │
└────────────────────────────────────────────────────┘
                        │
                        ▼
┌────────────────────────────────────────────────────┐
│ 2. Wait 5-10 minutes...                           │
│    Service generates suggestions in background     │
└────────────────────────────────────────────────────┘
                        │
                        ▼
┌────────────────────────────────────────────────────┐
│ 3. Open CLI (Terminal 2)                          │
│    npm run cli                                     │
│                                                     │
│    → Select "View Pending Suggestions"            │
│    → Review each suggestion                        │
│    → Approve the ones you like                     │
│    → Edit if needed                                │
│    → Reject ones you don't want                    │
└────────────────────────────────────────────────────┘
                        │
                        ▼
┌────────────────────────────────────────────────────┐
│ 4. Post to X                                       │
│    Select "Post Approved Suggestions"             │
│                                                     │
│    → Browser opens                                │
│    → Posts each approved suggestion                │
│    → Marks as "posted" in database                │
└────────────────────────────────────────────────────┘
                        │
                        ▼
┌────────────────────────────────────────────────────┐
│ 5. Background service continues...                 │
│    Keeps monitoring and generating new suggestions │
└────────────────────────────────────────────────────┘
```

## Troubleshooting

### "X credentials not configured"
- Check that `.env` file exists (not just `.env.example`)
- Verify `X_USERNAME` and `X_PASSWORD` are set correctly

### "Login failed"
- Check credentials are correct
- If X asks for verification, complete it manually
- Try setting `BROWSER_HEADLESS=false` to see what's happening

### "No suggestions found"
- Wait 5+ minutes for service to run
- Check logs in `logs/app.log`
- Verify service is running: check Terminal 1

### "Grok not available"
- Grok may require X Premium subscription
- Check if you can access Grok manually on x.com/i/grok
- Set `BROWSER_HEADLESS=false` to see error messages

### Browser session expired
- Delete `.auth/playwright-state.json`
- Restart the service - it will re-login

## Tips

- **First run**: Set `BROWSER_HEADLESS=false` to watch it work
- **Testing**: Set `CHECK_INTERVAL_MS=60000` (1 minute) for faster testing
- **Stability**: After testing, set `BROWSER_HEADLESS=true` for production
- **Monitoring**: Check `logs/app.log` for detailed logs
- **Database**: All suggestions are stored in `data/suggestions.db`

## Next Steps

1. Let the service run for 30 minutes
2. Check the CLI - you should have 5-10 suggestions
3. Review and approve the ones you like
4. Post them to X
5. Adjust settings based on your preferences

Enjoy your AI-powered X engagement! 🚀
