import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle,
  WarningCircle,
  ArrowClockwise,
  Pause,
  Play,
  Database,
  PlugsConnected,
  Globe,
} from '@phosphor-icons/react';
import { fetchHealth } from '../api/client';
import type { HealthResponse } from '../types/incident';
import { formatDuration, formatFullTimestamp } from '../utils/format';

export function SystemHealthPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [autoProbe, setAutoProbe] = useState(false);

  const runProbe = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchHealth();
      setHealth(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach /api/health endpoint.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void runProbe();
  }, [runProbe]);

  useEffect(() => {
    if (!autoProbe) return;
    const interval = window.setInterval(() => {
      if (!document.hidden) {
        void runProbe();
      }
    }, 15000);
    return () => window.clearInterval(interval);
  }, [autoProbe, runProbe]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">3-Tier System Health</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Live probe measurements across Nginx Frontend, Express Backend, and PostgreSQL Database.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoProbe((prev) => !prev)}
            aria-pressed={autoProbe}
            className="inline-flex items-center gap-2 rounded-[6px] border px-3.5 py-2 text-sm font-semibold"
            style={{
              borderColor: 'var(--border-default)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
            }}
          >
            {autoProbe ? (
              <>
                <Pause size={16} weight="regular" aria-hidden="true" />
                <span>Pause Auto-Probe (15s)</span>
              </>
            ) : (
              <>
                <Play size={16} weight="regular" aria-hidden="true" />
                <span>Enable Auto-Probe (15s)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void runProbe()}
            className="inline-flex items-center gap-2 rounded-[6px] px-4 py-2 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-on-accent)',
            }}
          >
            <ArrowClockwise size={16} weight="regular" aria-hidden="true" />
            <span>Run Probe</span>
          </button>
        </div>
      </div>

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
            onClick={() => void runProbe()}
            className="rounded-[6px] border px-3 py-1.5 text-xs font-semibold"
            style={{ borderColor: 'var(--sev-critical-fg)', color: 'var(--sev-critical-fg)' }}
          >
            Retry
          </button>
        </div>
      )}

      {loading && !health ? (
        <div
          className="rounded-[8px] border p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
        >
          <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            Running live /api/health probe...
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Tier 1 */}
          <section
            className="rounded-[8px] border p-5 flex flex-col gap-3"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Globe size={18} weight="regular" aria-hidden="true" />
                <span>Tier 1: Frontend UI</span>
              </div>
              <span
                className="inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--status-resolved-bg)',
                  color: 'var(--status-resolved-fg)',
                }}
              >
                <CheckCircle size={14} weight="regular" aria-hidden="true" />
                <span>Serving</span>
              </span>
            </div>
            <dl className="text-xs space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
              <div className="flex justify-between">
                <dt>Origin</dt>
                <dd className="font-mono-ops" style={{ color: 'var(--text-primary)' }}>
                  {window.location.host}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>API Proxy</dt>
                <dd className="font-mono-ops" style={{ color: 'var(--text-primary)' }}>/api/*</dd>
              </div>
            </dl>
          </section>

          {/* Tier 2 */}
          <section
            className="rounded-[8px] border p-5 flex flex-col gap-3"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <PlugsConnected size={18} weight="regular" aria-hidden="true" />
                <span>Tier 2: Express API</span>
              </div>
              {health ? (
                <span
                  className="inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor:
                      health.status === 'ok' ? 'var(--status-resolved-bg)' : 'var(--sev-high-bg)',
                    color:
                      health.status === 'ok' ? 'var(--status-resolved-fg)' : 'var(--sev-high-fg)',
                  }}
                >
                  {health.status === 'ok' ? (
                    <CheckCircle size={14} weight="regular" aria-hidden="true" />
                  ) : (
                    <WarningCircle size={14} weight="regular" aria-hidden="true" />
                  )}
                  <span>{health.status === 'ok' ? 'Healthy' : 'Degraded'}</span>
                </span>
              ) : (
                <span className="text-xs font-semibold" style={{ color: 'var(--sev-critical-fg)' }}>
                  Unreachable
                </span>
              )}
            </div>
            <dl className="text-xs space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
              <div className="flex justify-between">
                <dt>Service</dt>
                <dd className="font-mono-ops" style={{ color: 'var(--text-primary)' }}>
                  {health?.service ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Uptime</dt>
                <dd className="font-mono-ops" style={{ color: 'var(--text-primary)' }}>
                  {health ? formatDuration(health.uptimeSeconds) : '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Last Probe</dt>
                <dd className="font-mono-ops" style={{ color: 'var(--text-primary)' }}>
                  {health ? formatFullTimestamp(health.timestamp) : '—'}
                </dd>
              </div>
            </dl>
          </section>

          {/* Tier 3 */}
          <section
            className="rounded-[8px] border p-5 flex flex-col gap-3"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Database size={18} weight="regular" aria-hidden="true" />
                <span>Tier 3: PostgreSQL</span>
              </div>
              <span
                className="inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: health?.database.connected
                    ? 'var(--status-resolved-bg)'
                    : 'var(--sev-critical-bg)',
                  color: health?.database.connected
                    ? 'var(--status-resolved-fg)'
                    : 'var(--sev-critical-fg)',
                }}
              >
                {health?.database.connected ? (
                  <CheckCircle size={14} weight="regular" aria-hidden="true" />
                ) : (
                  <WarningCircle size={14} weight="regular" aria-hidden="true" />
                )}
                <span>{health?.database.connected ? 'Connected' : 'Disconnected'}</span>
              </span>
            </div>
            <dl className="text-xs space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
              <div className="flex justify-between">
                <dt>Query Latency</dt>
                <dd className="font-mono-ops" style={{ color: 'var(--text-primary)' }}>
                  {health ? `${health.database.latencyMs.toFixed(2)} ms` : '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Persisted Rows</dt>
                <dd className="font-mono-ops" style={{ color: 'var(--text-primary)' }}>
                  {health?.database.incidentCount ?? '—'}
                </dd>
              </div>
              {health?.database.error && (
                <div className="pt-1 font-mono-ops text-xs" style={{ color: 'var(--sev-critical-fg)' }}>
                  {health.database.error}
                </div>
              )}
            </dl>
          </section>
        </div>
      )}
    </div>
  );
}
