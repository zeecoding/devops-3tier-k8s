const VALID_SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
const VALID_STATUSES = ['Open', 'Investigating', 'Resolved'];

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Validate payload for creating an incident.
 */
function validateCreateIncident(body = {}) {
  const fieldErrors = {};
  const title = normalizeText(body.title);
  const severity = normalizeText(body.severity) || 'Medium';
  const service = normalizeText(body.service) || 'Core Infrastructure';
  const description = typeof body.description === 'string' ? body.description.trim() : '';

  if (!title) {
    fieldErrors.title = 'Enter a concise incident title (for example, "API Gateway 502 spike").';
  } else if (title.length < 3 || title.length > 200) {
    fieldErrors.title = 'Incident title must be between 3 and 200 characters.';
  }

  if (!VALID_SEVERITIES.includes(severity)) {
    fieldErrors.severity = `Severity must be one of: ${VALID_SEVERITIES.join(', ')}.`;
  }

  if (service.length < 2 || service.length > 80) {
    fieldErrors.service = 'Affected service name must be between 2 and 80 characters.';
  }

  if (description.length > 2000) {
    fieldErrors.description = 'Description must not exceed 2000 characters.';
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    data: { title, severity, service, description },
  };
}

/**
 * Validate partial payload for updating an incident.
 */
function validatePatchIncident(body = {}) {
  const fieldErrors = {};
  const updates = {};

  if (body.title !== undefined) {
    const title = normalizeText(body.title);
    if (!title || title.length < 3 || title.length > 200) {
      fieldErrors.title = 'Incident title must be between 3 and 200 characters.';
    } else {
      updates.title = title;
    }
  }

  if (body.severity !== undefined) {
    const severity = normalizeText(body.severity);
    if (!VALID_SEVERITIES.includes(severity)) {
      fieldErrors.severity = `Severity must be one of: ${VALID_SEVERITIES.join(', ')}.`;
    } else {
      updates.severity = severity;
    }
  }

  if (body.status !== undefined) {
    const status = normalizeText(body.status);
    if (!VALID_STATUSES.includes(status)) {
      fieldErrors.status = `Status must be one of: ${VALID_STATUSES.join(', ')}.`;
    } else {
      updates.status = status;
    }
  }

  if (body.service !== undefined) {
    const service = normalizeText(body.service);
    if (service.length < 2 || service.length > 80) {
      fieldErrors.service = 'Affected service name must be between 2 and 80 characters.';
    } else {
      updates.service = service;
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.trim().length > 2000) {
      fieldErrors.description = 'Description must be a string up to 2000 characters.';
    } else {
      updates.description = body.description.trim();
    }
  }

  if (Object.keys(updates).length === 0 && Object.keys(fieldErrors).length === 0) {
    fieldErrors.general = 'Provide at least one valid field to update.';
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    updates,
  };
}

function parsePositiveId(rawId) {
  if (!/^\d+$/.test(String(rawId))) {
    return null;
  }
  const num = Number(rawId);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

module.exports = {
  VALID_SEVERITIES,
  VALID_STATUSES,
  validateCreateIncident,
  validatePatchIncident,
  parsePositiveId,
};
