import type {
  CreateIncidentPayload,
  HealthResponse,
  IncidentDetailResponse,
  IncidentsResponse,
  UpdateIncidentPayload,
} from '../types/incident';

export class ApiClientError extends Error {
  status: number;
  fieldErrors: Record<string, string>;

  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response fallback
  }

  if (!response.ok && response.status !== 503) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : `Request failed with HTTP ${response.status}.`;
    const fieldErrors =
      data.fieldErrors && typeof data.fieldErrors === 'object'
        ? (data.fieldErrors as Record<string, string>)
        : {};
    throw new ApiClientError(message, response.status, fieldErrors);
  }

  return data as unknown as T;
}

export interface IncidentQueryFilters {
  status?: string;
  severity?: string;
  service?: string;
  q?: string;
}

export function fetchIncidents(filters: IncidentQueryFilters = {}): Promise<IncidentsResponse> {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== 'All') params.set('status', filters.status);
  if (filters.severity && filters.severity !== 'All') params.set('severity', filters.severity);
  if (filters.service) params.set('service', filters.service);
  if (filters.q) params.set('q', filters.q);

  const qs = params.toString();
  return requestJson<IncidentsResponse>(`/api/incidents${qs ? `?${qs}` : ''}`);
}

export function fetchIncidentDetail(id: number): Promise<IncidentDetailResponse> {
  return requestJson<IncidentDetailResponse>(`/api/incidents/${id}`);
}

export function createIncident(payload: CreateIncidentPayload): Promise<IncidentDetailResponse> {
  return requestJson<IncidentDetailResponse>('/api/incidents', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateIncident(
  id: number,
  payload: UpdateIncidentPayload
): Promise<IncidentDetailResponse> {
  return requestJson<IncidentDetailResponse>(`/api/incidents/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteIncident(id: number): Promise<void> {
  return requestJson<void>(`/api/incidents/${id}`, {
    method: 'DELETE',
  });
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/api/health');
}
