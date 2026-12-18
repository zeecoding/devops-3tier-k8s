require('dotenv').config();
const { createPool, ensureSchema } = require('./db');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT || 5000);

async function start() {
  const pool = createPool();
  await ensureSchema(pool);

  const app = createApp(pool);
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Incident Hub API listening on port ${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  console.error('Failed to start Incident Hub API:', err);
  process.exit(1);
});
