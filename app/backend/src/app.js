const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { createHealthRouter } = require('./routes/health');
const { createIncidentsRouter } = require('./routes/incidents');
const { metricsMiddleware, createMetricsRouter } = require('./metrics');

/**
 * Construct the Express application with an injected database pool/client.
 */
function createApp(db) {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));
  app.use(metricsMiddleware);

  app.use('/api/health', createHealthRouter(db));
  app.use('/api/metrics', createMetricsRouter(db));
  app.use('/api/incidents', createIncidentsRouter(db));

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'Malformed JSON request body.' });
    }
    console.error('[api-error]', err);
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

module.exports = { createApp };
