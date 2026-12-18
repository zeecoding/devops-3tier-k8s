export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';
export type IncidentStatus = 'Open' | 'Investigating' | 'Resolved';

export interface Incident {
  id: number;
  title: string;
  severity: Severity;
  status: IncidentStatus;
  service: string;
  description: string;
  created_at: string;
  resolved_at: string | null;
}

export interface IncidentEvent {
  id: number;
  incident_id: number;
  action: string;
  detail: string;
  created_at: string;
}

export interface IncidentSummary {
  totalCount: number;
  openCount: number;
  investigatingCount: number;
  resolvedCount: number;
  criticalOpenCount: number;
  highOpenCount: number;
  queriedAt: string;
}

export interface IncidentsResponse {
  incidents: Incident[];
  summary: IncidentSummary;
}

export interface IncidentDetailResponse {
  incident: Incident;
  events: IncidentEvent[];
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  uptimeSeconds: number;
  timestamp: string;
  database: {
    connected: boolean;
    latencyMs: number;
    incidentCount?: number;
    error?: string;
  };
}

export interface CreateIncidentPayload {
  title: string;
  severity: Severity;
  service: string;
  description: string;
}

export interface UpdateIncidentPayload {
  title?: string;
  severity?: Severity;
  status?: IncidentStatus;
  service?: string;
  description?: string;
}
