import express from 'express';
import cors from 'cors';
import { SuggestionModel } from '../database/models.js';
import { initializeDatabase } from '../database/db.js';
import { BrowserSession } from '../browser/session.js';
import { ensureLoggedIn } from '../browser/login.js';
import { TweetPoster } from '../poster/tweet-poster.js';
import { logger } from '../utils/logger.js';

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize database
initializeDatabase();

// Initialize browser session for the API server
let browserSession: BrowserSession | null = null;

async function initializeBrowserSession() {
  if (!browserSession) {
    logger.info('Initializing browser session for API server');
    browserSession = new BrowserSession();
    await browserSession.initialize();
    logger.info('Browser session ready');
  }
  return browserSession;
}

// GET /api/suggestions - Get all suggestions
app.get('/api/suggestions', (req, res) => {
  try {
    const status = req.query.status as string | undefined;

    let suggestions;
    if (status) {
      suggestions = SuggestionModel.findByStatus(status as any);
    } else {
      suggestions = SuggestionModel.findAll();
    }

    res.json(suggestions);
  } catch (error) {
    logger.error('Error fetching suggestions', error);
    res.status(500).json({ error: 'Failed to fetch suggestions' });
  }
});

// GET /api/suggestions/:id - Get single suggestion
app.get('/api/suggestions/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const suggestion = SuggestionModel.findById(id);

    if (!suggestion) {
      return res.status(404).json({ error: 'Suggestion not found' });
    }

    res.json(suggestion);
  } catch (error) {
    logger.error('Error fetching suggestion', error);
    res.status(500).json({ error: 'Failed to fetch suggestion' });
  }
});

// POST /api/suggestions/:id/approve - Approve suggestion
app.post('/api/suggestions/:id/approve', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    SuggestionModel.updateStatus(id, 'approved');
    const updated = SuggestionModel.findById(id);

    logger.info(`Approved suggestion ${id}`);
    res.json(updated);
  } catch (error) {
    logger.error('Error approving suggestion', error);
    res.status(500).json({ error: 'Failed to approve suggestion' });
  }
});

// POST /api/suggestions/:id/edit - Edit and approve suggestion
app.post('/api/suggestions/:id/edit', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { editedReply } = req.body;

    if (!editedReply) {
      return res.status(400).json({ error: 'editedReply is required' });
    }

    SuggestionModel.editReply(id, editedReply);
    const updated = SuggestionModel.findById(id);

    logger.info(`Edited and approved suggestion ${id}`);
    res.json(updated);
  } catch (error) {
    logger.error('Error editing suggestion', error);
    res.status(500).json({ error: 'Failed to edit suggestion' });
  }
});

// POST /api/suggestions/:id/reject - Reject suggestion with reason
app.post('/api/suggestions/:id/reject', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ error: 'reason is required' });
    }

    SuggestionModel.rejectWithReason(id, reason);
    const updated = SuggestionModel.findById(id);

    logger.info(`Rejected suggestion ${id} with reason: ${reason}`);
    res.json(updated);
  } catch (error) {
    logger.error('Error rejecting suggestion', error);
    res.status(500).json({ error: 'Failed to reject suggestion' });
  }
});

// POST /api/suggestions/:id/post - Post approved suggestion to X
app.post('/api/suggestions/:id/post', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const suggestion = SuggestionModel.findById(id);

    if (!suggestion) {
      return res.status(404).json({ error: 'Suggestion not found' });
    }

    if (suggestion.status !== 'approved') {
      return res.status(400).json({ error: 'Suggestion must be approved before posting' });
    }

    // Initialize browser and post
    logger.info(`Starting post process for suggestion ${id}`);
    const session = await initializeBrowserSession();
    const page = session.getPage();

    logger.info('Ensuring logged in...');
    await ensureLoggedIn(page);

    logger.info('Creating poster and posting...');
    const poster = new TweetPoster(page);
    const success = await poster.postReply(suggestion);

    if (success) {
      // Update status to posted
      SuggestionModel.updateStatus(id, 'posted');
      const updated = SuggestionModel.findById(id);
      logger.info(`Posted suggestion ${id} to X`);
      res.json(updated);
    } else {
      logger.warn(`Failed to post suggestion ${id}`);
      res.status(500).json({ error: 'Failed to post to X - check logs for details' });
    }
  } catch (error) {
    logger.error('Error posting suggestion', error);
    res.status(500).json({ error: `Failed to post suggestion: ${error instanceof Error ? error.message : 'Unknown error'}` });
  }
});

// GET /api/stats - Get statistics
app.get('/api/stats', (req, res) => {
  try {
    const stats = {
      pending: SuggestionModel.countByStatus('pending'),
      approved: SuggestionModel.countByStatus('approved'),
      rejected: SuggestionModel.countByStatus('rejected'),
      posted: SuggestionModel.countByStatus('posted'),
    };

    res.json(stats);
  } catch (error) {
    logger.error('Error fetching stats', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Start server
export async function startServer() {
  // Initialize browser session on startup
  try {
    await initializeBrowserSession();
    logger.info('Browser session initialized successfully');
  } catch (error) {
    logger.warn('Failed to initialize browser on startup, will retry on first post request', error);
  }

  app.listen(PORT, () => {
    logger.info(`API server running on http://localhost:${PORT}`);
    console.log(`\n🚀 Web UI available at http://localhost:5173`);
    console.log(`📡 API server running at http://localhost:${PORT}\n`);
  });

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    logger.info('Shutting down API server...');
    if (browserSession) {
      await browserSession.close();
    }
    process.exit(0);
  });
}

// Auto-start server when this file is executed
startServer();
