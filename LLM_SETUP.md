# LLM Provider Setup

The X Post Suggester now supports multiple LLM providers for generating tweet replies!

## Supported Providers

1. **OpenAI (ChatGPT)** - Recommended, cheap and fast
2. **Anthropic (Claude)** - High quality, great for matching style
3. **Grok (via X UI)** - Fallback option, requires X Premium+ and has rate limits

## Setup Instructions

### Option 1: OpenAI (Recommended)

**Cost:** ~$0.15 per 1000 suggestions (using gpt-4o-mini)

1. Get an API key from https://platform.openai.com/api-keys
2. Add to your `.env` file:
```env
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxx
```

### Option 2: Claude

**Cost:** ~$0.25 per 1000 suggestions (using claude-3-5-haiku)

1. Get an API key from https://console.anthropic.com/
2. Add to your `.env` file:
```env
LLM_PROVIDER=claude
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxx
```

### Option 3: Grok (via X)

**Cost:** Requires X Premium+ subscription

1. No API key needed
2. Uses Playwright to interact with Grok through X's UI
3. Has rate limits (10 questions per 12 hours on free tier)
4. Set in `.env`:
```env
LLM_PROVIDER=grok
```

## Which Should You Choose?

| Provider | Cost | Speed | Quality | Rate Limits |
|----------|------|-------|---------|-------------|
| **OpenAI** | 💰 Cheapest | ⚡ Fastest | ⭐⭐⭐⭐ | ✅ 10K/day |
| **Claude** | 💰💰 Moderate | ⚡ Fast | ⭐⭐⭐⭐⭐ | ✅ High |
| **Grok** | 💰💰💰 Subscription | 🐌 Slow | ⭐⭐⭐ | ❌ 10/12hr (free) |

**Recommendation:** Use **OpenAI** (gpt-4o-mini) - it's the best balance of cost, speed, and quality.

## Example Costs

Assuming each suggestion requires ~200 tokens:

- **OpenAI (gpt-4o-mini):** $0.15 per 1000 suggestions
- **Claude (haiku):** $0.25 per 1000 suggestions
- **Grok:** Included with X Premium+ ($16/month)

For 100 suggestions per day:
- **OpenAI:** ~$0.45/month
- **Claude:** ~$0.75/month
- **Grok:** $16/month (X Premium+)

## Testing Your Setup

After adding your API key, test it:

```bash
npm run service
```

You should see:
```
info: Using LLM provider: openai
info: Generating reply via OpenAI
info: Generated reply from OpenAI
```

## Troubleshooting

**"OpenAI API key is required"**
- Make sure you've set `OPENAI_API_KEY` in `.env`
- Restart the service after updating `.env`

**"Invalid API key"**
- Check your API key is correct
- Make sure you have credits in your OpenAI/Anthropic account

**Rate limit errors**
- OpenAI: You have 10,000 requests per day (more than enough)
- Claude: Very high limits
- Grok: Only 10 per 12 hours on free tier

## Switching Providers

You can switch providers anytime by changing `LLM_PROVIDER` in `.env`:

```env
# Try OpenAI first
LLM_PROVIDER=openai

# Switch to Claude if you prefer
LLM_PROVIDER=claude

# Fall back to Grok (slow, rate limited)
LLM_PROVIDER=grok
```

No code changes needed - just restart the service!
