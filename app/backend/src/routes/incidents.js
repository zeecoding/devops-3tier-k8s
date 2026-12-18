const express = require('express');
const {
  VALID_SEVERITIES,
  VALID_STATUSES,
  validateCreateIncident,
  validatePatchIncident,
  parsePositiveId,
} = require('../validation');

/**
 * Execute callback inside a PostgreSQL transaction when db.connect() is available,
 * or directly against db.query() for lightweight mock clients in unit tests.
 */
async function withTransaction(db, fn) {
  if (typeof db.connect !== 'function') {
    return fn(db);
  }
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

function createIncidentsRouter(db) {
  const router = express.Router();

  // GET /api/incidents — filtered list ordered by triage priority + live summary counts
  router.get('/', async (req, res, next) => {
    try {
      const conditions = [];
      const params = [];

      if (req.query.status && req.query.status !== 'All') {
        if (!VALID_STATUSES.includes(req.query.status)) {
          return res.status(400).json({ error: 'Invalid status filter.' });
        }
        params.push(req.query.status);
        conditions.push(`status = $${params.length}`);
      }

      if (req.query.severity && req.query.severity !== 'All') {
        if (!VALID_SEVERITIES.includes(req.query.severity)) {
          return res.status(400).json({ error: 'Invalid severity filter.' });
        }
        params.push(req.query.severity);
        conditions.push(`severity = $${params.length}`);
      }

      if (req.query.service && String(req.query.service).trim()) {
        params.push(String(req.query.service).trim());
        conditions.push(`LOWER(service) = LOWER($${params.length})`);
      }

      if (req.query.q && String(req.query.q).trim()) {
        params.push(`%${String(req.query.q).trim()}%`);
        conditions.push(`(title ILIKE $${params.length} OR service ILIKE $${params.length} OR description ILIKE $${params.length})`);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const listQuery = `
        SELECT id, title, severity, status, service, description, created_at, resolved_at
        FROM incidents
        ${whereClause}
        ORDER BY
          CASE status WHEN 'Open' THEN 1 WHEN 'Investigating' THEN 2 ELSE 3 END ASC,
          CASE severity WHEN 'Critical' THEN 1 WHEN 'High' THEN 2 WHEN 'Medium' THEN 3 ELSE 4 END ASC,
          created_at DESC
      `;

      const summaryQuery = `
        SELECT
          COUNT(*)::int AS total_count,
          COUNT(*) FILTER (WHERE status = 'Open')::int AS open_count,
          COUNT(*) FILTER (WHERE status = 'Investigating')::int AS investigating_count,
          COUNT(*) FILTER (WHERE status = 'Resolved')::int AS resolved_count,
          COUNT(*) FILTER (WHERE status <> 'Resolved' AND severity = 'Critical')::int AS critical_open_count,
          COUNT(*) FILTER (WHERE status <> 'Resolved' AND severity = 'High')::int AS high_open_count
        FROM incidents
      `;

      const [listResult, summaryResult] = await Promise.all([
        db.query(listQuery, params),
        db.query(summaryQuery),
      ]);

      const rawSummary = summaryResult.rows[0] || {};
      return res.status(200).json({
        incidents: listResult.rows,
        summary: {
          totalCount: rawSummary.total_count ?? 0,
          openCount: rawSummary.open_count ?? 0,
          investigatingCount: rawSummary.investigating_count ?? 0,
          resolvedCount: rawSummary.resolved_count ?? 0,
          criticalOpenCount: rawSummary.critical_open_count ?? 0,
          highOpenCount: rawSummary.high_open_count ?? 0,
          queriedAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/incidents/:id — incident details + persisted chronological audit timeline
  router.get('/:id', async (req, res, next) => {
    try {
      const id = parsePositiveId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'Incident ID must be a positive integer.' });
      }

      const incidentRes = await db.query(
        'SELECT id, title, severity, status, service, description, created_at, resolved_at FROM incidents WHERE id = $1',
        [id]
      );

      if (incidentRes.rows.length === 0) {
        return res.status(404).json({ error: `Incident #${id} not found.` });
      }

      const eventsRes = await db.query(
        'SELECT id, incident_id, action, detail, created_at FROM incident_events WHERE incident_id = $1 ORDER BY created_at ASC, id ASC',
        [id]
      );

      return res.status(200).json({
        incident: incidentRes.rows[0],
        events: eventsRes.rows,
      });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/incidents — create new incident and log initial CREATED audit event
  router.post('/', async (req, res, next) => {
    try {
      const validation = validateCreateIncident(req.body);
      if (!validation.valid) {
        return res.status(400).json({
          error: 'Please correct the highlighted fields before submitting.',
          fieldErrors: validation.fieldErrors,
        });
      }

      const { title, severity, service, description } = validation.data;
      const created = await withTransaction(db, async (client) => {
        const insertRes = await client.query(
          `INSERT INTO incidents (title, severity, status, service, description)
           VALUES ($1, $2, 'Open', $3, $4)
           RETURNING id, title, severity, status, service, description, created_at, resolved_at`,
          [title, severity, service, description]
        );
        const incident = insertRes.rows[0];
        const eventRes = await client.query(
          `INSERT INTO incident_events (incident_id, action, detail)
           VALUES ($1, 'CREATED', $2)
           RETURNING id, incident_id, action, detail, created_at`,
          [incident.id, `Logged as ${severity} incident affecting ${service}.`]
        );
        return { incident, events: eventRes.rows };
      });

      return res.status(201).json(created);
    } catch (err) {
      return next(err);
    }
  });

  // PATCH /api/incidents/:id — update status/severity/details and record audit trail
  router.patch('/:id', async (req, res, next) => {
    try {
      const id = parsePositiveId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'Incident ID must be a positive integer.' });
      }

      const validation = validatePatchIncident(req.body);
      if (!validation.valid) {
        return res.status(400).json({
          error: 'Invalid incident update payload.',
          fieldErrors: validation.fieldErrors,
        });
      }

      const result = await withTransaction(db, async (client) => {
        const existingRes = await client.query(
          'SELECT id, title, severity, status, service, description, created_at, resolved_at FROM incidents WHERE id = $1',
          [id]
        );
        if (existingRes.rows.length === 0) {
          return null;
        }
        const existing = existingRes.rows[0];
        const nextUpdates = validation.updates;

        const setClauses = [];
        const params = [];
        const changes = [];

        for (const field of ['title', 'severity', 'status', 'service', 'description']) {
          if (nextUpdates[field] !== undefined && nextUpdates[field] !== existing[field]) {
            params.push(nextUpdates[field]);
            setClauses.push(`${field} = $${params.length}`);
            changes.push(`${field}: "${existing[field]}" -> "${nextUpdates[field]}"`);
          }
        }

        if (nextUpdates.status !== undefined && nextUpdates.status !== existing.status) {
          if (nextUpdates.status === 'Resolved') {
            setClauses.push('resolved_at = NOW()');
          } else if (existing.status === 'Resolved') {
            setClauses.push('resolved_at = NULL');
          }
        }

        let updatedIncident = existing;
        if (setClauses.length > 0) {
          params.push(id);
          const updateRes = await client.query(
            `UPDATE incidents SET ${setClauses.join(', ')}
             WHERE id = $${params.length}
             RETURNING id, title, severity, status, service, description, created_at, resolved_at`,
            params
          );
          updatedIncident = updateRes.rows[0];

          const action =
            nextUpdates.status && nextUpdates.status !== existing.status ? 'STATUS_CHANGED' : 'UPDATED';
          await client.query(
            `INSERT INTO incident_events (incident_id, action, detail) VALUES ($1, $2, $3)`,
            [id, action, changes.join('; ')]
          );
        }

        const eventsRes = await client.query(
          'SELECT id, incident_id, action, detail, created_at FROM incident_events WHERE incident_id = $1 ORDER BY created_at ASC, id ASC',
          [id]
        );

        return { incident: updatedIncident, events: eventsRes.rows };
      });

      if (!result) {
        return res.status(404).json({ error: `Incident #${id} not found.` });
      }

      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  });

  // DELETE /api/incidents/:id — remove incident and cascaded events
  router.delete('/:id', async (req, res, next) => {
    try {
      const id = parsePositiveId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'Incident ID must be a positive integer.' });
      }

      const deleteRes = await db.query('DELETE FROM incidents WHERE id = $1 RETURNING id', [id]);
      if (deleteRes.rows.length === 0) {
        return res.status(404).json({ error: `Incident #${id} not found.` });
      }

      return res.status(204).send();
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = { createIncidentsRouter };
