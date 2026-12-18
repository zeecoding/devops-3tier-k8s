const express = require('express');
const pkg = require('../../package.json');

/**
 * Health check router verifying Tier 2 API responsiveness and Tier 3 PostgreSQL connectivity.
 */
function createHealthRouter(db) {
  const router = express.Router();

  router.get('/', async (_req, res) => {
    const startedAt = process.hrtime.bigint();
    try {
      const result = await db.query('SELECT COUNT(*)::int AS incident_count FROM incidents');
      const latencyMs = Number(process.hrtime.bigint() - startedAt) / 1e6;

      return res.status(200).json({
        status: 'ok',
        service: pkg.name,
        version: pkg.version,
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        database: {
          connected: true,
          latencyMs: Number(latencyMs.toFixed(2)),
          incidentCount: result.rows[0]?.incident_count ?? 0,
        },
      });
    } catch (err) {
      const latencyMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
      return res.status(503).json({
        status: 'degraded',
        service: pkg.name,
        version: pkg.version,
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        database: {
          connected: false,
          latencyMs: Number(latencyMs.toFixed(2)),
          error: err.message || 'Database connection failed',
        },
      });
    }
  });

  return router;
}

module.exports = { createHealthRouter };
