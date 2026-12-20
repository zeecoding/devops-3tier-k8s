const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('./app');

/**
 * Minimal in-memory PostgreSQL query stub so unit tests run without a live DB server.
 */
function createMockDb({ failHealth = false } = {}) {
  const incidents = [];
  const events = [];
  let nextIncidentId = 1;
  let nextEventId = 1;

  return {
    async query(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();

      if (normalized.startsWith('SELECT COUNT(*)::int AS incident_count FROM incidents')) {
        if (failHealth) {
          throw new Error('ECONNREFUSED');
        }
        return { rows: [{ incident_count: incidents.length }] };
      }

      if (normalized.startsWith("SELECT COUNT(*)::int AS active_count FROM incidents WHERE status <> 'Resolved'")) {
        return { rows: [{ active_count: incidents.filter((i) => i.status !== 'Resolved').length }] };
      }

      if (normalized.includes('AS total_count') && normalized.includes('FROM incidents')) {
        return {
          rows: [
            {
              total_count: incidents.length,
              open_count: incidents.filter((i) => i.status === 'Open').length,
              investigating_count: incidents.filter((i) => i.status === 'Investigating').length,
              resolved_count: incidents.filter((i) => i.status === 'Resolved').length,
              critical_open_count: incidents.filter((i) => i.status !== 'Resolved' && i.severity === 'Critical').length,
              high_open_count: incidents.filter((i) => i.status !== 'Resolved' && i.severity === 'High').length,
            },
          ],
        };
      }

      if (normalized.startsWith('SELECT id, title, severity, status, service, description, created_at, resolved_at FROM incidents WHERE id = $1')) {
        const match = incidents.find((i) => i.id === params[0]);
        return { rows: match ? [{ ...match }] : [] };
      }

      if (normalized.startsWith('SELECT id, title, severity, status, service, description, created_at, resolved_at FROM incidents')) {
        return { rows: incidents.map((i) => ({ ...i })) };
      }

      if (normalized.startsWith('SELECT id, incident_id, action, detail, created_at FROM incident_events')) {
        return { rows: events.filter((e) => e.incident_id === params[0]).map((e) => ({ ...e })) };
      }

      if (normalized.startsWith('INSERT INTO incidents')) {
        const item = {
          id: nextIncidentId++,
          title: params[0],
          severity: params[1],
          status: 'Open',
          service: params[2],
          description: params[3],
          created_at: new Date().toISOString(),
          resolved_at: null,
        };
        incidents.push(item);
        return { rows: [{ ...item }] };
      }

      if (normalized.startsWith('INSERT INTO incident_events')) {
        const evt = {
          id: nextEventId++,
          incident_id: params[0],
          action: params[1],
          detail: params[2],
          created_at: new Date().toISOString(),
        };
        events.push(evt);
        return { rows: [{ ...evt }] };
      }

      if (normalized.startsWith('UPDATE incidents SET')) {
        const id = params[params.length - 1];
        const target = incidents.find((i) => i.id === id);
        if (!target) return { rows: [] };
        if (normalized.includes('status = $')) {
          const statusParam = params.find((p) => ['Open', 'Investigating', 'Resolved'].includes(p));
          if (statusParam) target.status = statusParam;
        }
        if (normalized.includes('resolved_at = NOW()')) {
          target.resolved_at = new Date().toISOString();
        } else if (normalized.includes('resolved_at = NULL')) {
          target.resolved_at = null;
        }
        return { rows: [{ ...target }] };
      }

      if (normalized.startsWith('DELETE FROM incidents WHERE id = $1')) {
        const idx = incidents.findIndex((i) => i.id === params[0]);
        if (idx === -1) return { rows: [] };
        const [removed] = incidents.splice(idx, 1);
        return { rows: [{ id: removed.id }] };
      }

      return { rows: [] };
    },
  };
}

describe('Incident Hub Backend API', () => {
  it('GET /api/health returns 200 and connected database telemetry', async () => {
    const app = createApp(createMockDb());
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database.connected, true);
    assert.equal(typeof res.body.database.latencyMs, 'number');
  });

  it('GET /api/health returns 503 when PostgreSQL is unreachable', async () => {
    const app = createApp(createMockDb({ failHealth: true }));
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 503);
    assert.equal(res.body.status, 'degraded');
    assert.equal(res.body.database.connected, false);
  });

  it('POST /api/incidents validates missing title and invalid severity', async () => {
    const app = createApp(createMockDb());
    const res = await request(app)
      .post('/api/incidents')
      .send({ title: '  ', severity: 'Extreme' });
    assert.equal(res.status, 400);
    assert.ok(res.body.fieldErrors.title);
    assert.ok(res.body.fieldErrors.severity);
  });

  it('supports full CRUD lifecycle and audit timeline persistence', async () => {
    const app = createApp(createMockDb());

    // Create
    const createRes = await request(app).post('/api/incidents').send({
      title: 'Redis cluster high memory saturation',
      severity: 'Critical',
      service: 'Session Cache',
      description: 'Memory utilization reached 96% on primary node.',
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.incident.status, 'Open');
    assert.equal(createRes.body.events.length, 1);
    const id = createRes.body.incident.id;

    // List
    const listRes = await request(app).get('/api/incidents');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.incidents.length, 1);
    assert.equal(listRes.body.summary.criticalOpenCount, 1);

    // Resolve
    const patchRes = await request(app).patch(`/api/incidents/${id}`).send({ status: 'Resolved' });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.incident.status, 'Resolved');
    assert.ok(patchRes.body.incident.resolved_at);
    assert.equal(patchRes.body.events.length, 2);

    // Detail
    const detailRes = await request(app).get(`/api/incidents/${id}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.events[1].action, 'STATUS_CHANGED');

    // Delete
    const delRes = await request(app).delete(`/api/incidents/${id}`);
    assert.equal(delRes.status, 204);

    // Confirm 404 after delete
    const missingRes = await request(app).get(`/api/incidents/${id}`);
    assert.equal(missingRes.status, 404);
  });

  it('rejects non-numeric incident IDs with 400', async () => {
    const app = createApp(createMockDb());
    const res = await request(app).get('/api/incidents/abc');
    assert.equal(res.status, 400);
  });

  it('GET /api/metrics exposes Prometheus metrics for request count, latency, and DB status', async () => {
    const app = createApp(createMockDb());
    await request(app).get('/api/health');
    const res = await request(app).get('/api/metrics');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'] || '', /text\/plain/);
    assert.match(res.text, /incident_hub_http_requests_total/);
    assert.match(res.text, /incident_hub_http_request_duration_seconds/);
    assert.match(res.text, /incident_hub_db_connected 1/);
  });
});
