const express = require('express');
const client = require('prom-client');

const register = new client.Registry();

client.collectDefaultMetrics({
  register,
  prefix: 'incident_hub_',
});

const httpRequestsTotal = new client.Counter({
  name: 'incident_hub_http_requests_total',
  help: 'Total number of HTTP requests handled by the Incident Hub API',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

const httpRequestDurationSeconds = new client.Histogram({
  name: 'incident_hub_http_request_duration_seconds',
  help: 'HTTP request duration in seconds for the Incident Hub API',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
  registers: [register],
});

const dbConnectedGauge = new client.Gauge({
  name: 'incident_hub_db_connected',
  help: 'Whether PostgreSQL is currently reachable (1 = connected, 0 = disconnected)',
  registers: [register],
});

const activeIncidentsGauge = new client.Gauge({
  name: 'incident_hub_active_incidents_total',
  help: 'Current number of non-resolved (Open or Investigating) incidents in PostgreSQL',
  registers: [register],
});

function resolveRouteLabel(req) {
  if (req.route && req.route.path) {
    return `${req.baseUrl || ''}${req.route.path}`;
  }
  const pathOnly = (req.originalUrl || req.url || '/').split('?')[0];
  if (pathOnly.startsWith('/api/incidents/')) {
    return '/api/incidents/:id';
  }
  return pathOnly;
}

/**
 * Middleware recording HTTP request count and duration for /api/* routes.
 * Skips /api/metrics so Prometheus scrapes do not distort traffic metrics.
 */
function metricsMiddleware(req, res, next) {
  const pathOnly = (req.originalUrl || req.url || '').split('?')[0];
  if (pathOnly === '/api/metrics' || !pathOnly.startsWith('/api/')) {
    return next();
  }

  const endTimer = httpRequestDurationSeconds.startTimer();
  res.on('finish', () => {
    const labels = {
      method: req.method,
      route: resolveRouteLabel(req),
      status_code: String(res.statusCode),
    };
    httpRequestsTotal.inc(labels);
    endTimer(labels);
  });

  return next();
}

/**
 * Router exposing Prometheus-format telemetry at GET /api/metrics.
 */
function createMetricsRouter(db) {
  const router = express.Router();

  router.get('/', async (_req, res) => {
    try {
      const result = await db.query(
        "SELECT COUNT(*)::int AS active_count FROM incidents WHERE status <> 'Resolved'"
      );
      dbConnectedGauge.set(1);
      activeIncidentsGauge.set(result.rows[0]?.active_count ?? 0);
    } catch {
      dbConnectedGauge.set(0);
    }

    res.set('Content-Type', register.contentType);
    res.status(200).send(await register.metrics());
  });

  return router;
}

module.exports = {
  register,
  metricsMiddleware,
  createMetricsRouter,
};
