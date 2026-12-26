const express = require('express');

// Builds the Express app. Kept separate from listen() so tests can use it directly.
function createApp() {
  const app = express();
  app.use(express.json());

  const items = [
    { id: 1, name: 'Keyboard' },
    { id: 2, name: 'Mouse' },
  ];

  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/items', (req, res) => {
    res.json(items);
  });

  app.get('/api/items/:id', (req, res) => {
    const item = items.find((i) => i.id === Number(req.params.id));
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.json(item);
  });

  return app;
}

module.exports = { createApp };
