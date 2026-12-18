import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Trash, WarningCircle, ClockCounterClockwise } from '@phosphor-icons/react';
import { ApiClientError, deleteIncident, fetchIncidentDetail, updateIncident } from '../api/client';
import type { Incident, IncidentEvent, IncidentStatus, Severity } from '../types/incident';
import { SeverityBadge, StatusBadge } from '../components/Badges';
import { formatFullTimestamp, formatIncidentCode } from '../utils/format';

const STATUSES: IncidentStatus[] = ['Open', 'Investigating', 'Resolved'];
const SEVERITIES: Severity[] = ['Critical', 'High', 'Medium', 'Low'];

export function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const numericId = Number(id);

  const [incident, setIncident] = useState<Incident | null>(null);
  const [events, setEvents] = useState<IncidentEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [severity, setSeverity] = useState<Severity>('Medium');
  const [service, setService] = useState('');
  const [description, setDescription] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  const loadDetail = useCallback(async () => {
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setError('Invalid incident identifier.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await fetchIncidentDetail(numericId);
      setIncident(data.incident);
      setEvents(data.events);
      setSeverity(data.incident.severity);
      setService(data.incident.service);
      setDescription(data.incident.description);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load incident details.');
    } finally {
      setLoading(false);
    }
  }, [numericId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleStatusTransition = async (nextStatus: IncidentStatus) => {
    if (!incident || incident.status === nextStatus) return;
    setSaving(true);
    setSaveMessage('');
    setError('');
    try {
      const updated = await updateIncident(incident.id, { status: nextStatus });
      setIncident(updated.incident);
      setEvents(updated.events);
      setSaveMessage(`Status updated to ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDetails = async (e: FormEvent) => {
    e.preventDefault();
    if (!incident) return;
    setSaving(true);
    setSaveMessage('');
    setError('');
    try {
      const updated = await updateIncident(incident.id, {
        severity,
        service: service.trim() || 'Core Infrastructure',
        description: description.trim(),
      });
      setIncident(updated.incident);
      setEvents(updated.events);
      setSaveMessage('Incident details saved to PostgreSQL.');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to save incident details.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!incident) return;
    setSaving(true);
    try {
      await deleteIncident(incident.id);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete incident.');
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft size={16} weight="regular" aria-hidden="true" />
          <span>Back to Active Triage</span>
        </Link>
      </div>

      {loading && (
        <div
          className="rounded-[8px] border p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
        >
          <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            Loading incident record and audit timeline...
          </p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-[8px] border p-4"
          style={{
            backgroundColor: 'var(--sev-critical-bg)',
            color: 'var(--sev-critical-fg)',
            borderColor: 'var(--sev-critical-fg)',
          }}
        >
          <div className="flex items-center gap-2 text-sm font-medium">
            <WarningCircle size={18} weight="regular" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadDetail()}
            className="rounded-[6px] border px-3 py-1.5 text-xs font-semibold"
            style={{ borderColor: 'var(--sev-critical-fg)', color: 'var(--sev-critical-fg)' }}
          >
            Retry
          </button>
        </div>
      )}

      {!loading && incident && (
        <>
          <div
            className="rounded-[8px] border p-6 flex flex-col gap-4"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono-ops text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>
                    {formatIncidentCode(incident.id)}
                  </span>
                  <SeverityBadge severity={incident.severity} />
                  <StatusBadge status={incident.status} />
                </div>
                <h1 className="text-2xl font-bold tracking-tight">{incident.title}</h1>
                <p className="text-xs font-mono-ops" style={{ color: 'var(--text-secondary)' }}>
                  Opened: {formatFullTimestamp(incident.created_at)}
                  {incident.resolved_at ? ` · Resolved: ${formatFullTimestamp(incident.resolved_at)}` : ''}
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDelete()}
                className="inline-flex items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-sm font-semibold self-start"
                style={{
                  backgroundColor: 'var(--danger-bg)',
                  color: 'var(--danger-fg)',
                  opacity: saving ? 0.6 : 1,
                }}
              >
                <Trash size={16} weight="regular" aria-hidden="true" />
                <span>Delete Incident</span>
              </button>
            </div>

            <div className="pt-4 border-t flex flex-wrap items-center gap-2" style={{ borderColor: 'var(--border-hairline)' }}>
              <span className="text-xs font-semibold mr-2" style={{ color: 'var(--text-secondary)' }}>
                Transition Status:
              </span>
              {STATUSES.map((statusOption) => {
                const isCurrent = incident.status === statusOption;
                return (
                  <button
                    key={statusOption}
                    type="button"
                    disabled={saving || isCurrent}
                    aria-pressed={isCurrent}
                    onClick={() => void handleStatusTransition(statusOption)}
                    className="rounded-[6px] border px-3 py-1.5 text-xs font-semibold transition-colors duration-150"
                    style={{
                      backgroundColor: isCurrent ? 'var(--accent-primary)' : 'var(--bg-surface)',
                      color: isCurrent ? 'var(--text-on-accent)' : 'var(--text-primary)',
                      borderColor: isCurrent ? 'var(--accent-primary)' : 'var(--border-default)',
                    }}
                  >
                    {statusOption}
                  </button>
                );
              })}
              {saveMessage && (
                <span role="status" className="text-xs font-semibold ml-auto" style={{ color: 'var(--status-resolved-fg)' }}>
                  {saveMessage}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Editable Metadata */}
            <form
              onSubmit={handleSaveDetails}
              className="lg:col-span-7 rounded-[8px] border p-6 flex flex-col gap-4"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
            >
              <h2 className="text-base font-bold">Operational Details</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="detail-severity" className="block text-sm font-semibold mb-1.5">
                    Severity
                  </label>
                  <select
                    id="detail-severity"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as Severity)}
                    className="w-full rounded-[6px] border px-3 py-2 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      borderColor: 'var(--border-default)',
                    }}
                  >
                    {SEVERITIES.map((sev) => (
                      <option key={sev} value={sev}>
                        {sev}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="detail-service" className="block text-sm font-semibold mb-1.5">
                    Affected Service
                  </label>
                  <input
                    id="detail-service"
                    type="text"
                    value={service}
                    onChange={(e) => setService(e.target.value)}
                    className="w-full rounded-[6px] border px-3 py-2 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      borderColor: 'var(--border-default)',
                    }}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="detail-description" className="block text-sm font-semibold mb-1.5">
                  Incident Notes &amp; Root Cause
                </label>
                <textarea
                  id="detail-description"
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Document impact scope, mitigation steps, or root cause findings..."
                  className="w-full rounded-[6px] border px-3 py-2 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-default)',
                  }}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-[6px] px-4 py-2 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--text-on-accent)',
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>

            {/* Real Persisted Audit Timeline */}
            <section
              aria-label="Persisted audit timeline"
              className="lg:col-span-5 rounded-[8px] border p-6 flex flex-col gap-4"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-2">
                <ClockCounterClockwise size={18} weight="regular" aria-hidden="true" />
                <h2 className="text-base font-bold">Audit Timeline</h2>
              </div>

              {events.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  No audit events recorded for this incident.
                </p>
              ) : (
                <ol className="flex flex-col gap-3" role="list">
                  {events.map((evt) => (
                    <li
                      key={evt.id}
                      className="rounded-[6px] border p-3 text-sm"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-ops text-xs font-bold">{evt.action}</span>
                        <span className="font-mono-ops text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {formatFullTimestamp(evt.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {evt.detail}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
