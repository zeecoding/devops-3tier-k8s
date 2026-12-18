import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, WarningCircle, ArrowClockwise, ArrowRight } from '@phosphor-icons/react';
import { fetchIncidents } from '../api/client';
import type { Incident, Severity } from '../types/incident';
import { SeverityBadge } from '../components/Badges';
import { formatUtcTimestamp } from '../utils/format';

interface ServiceAggregate {
  service: string;
  activeCount: number;
  resolvedCount: number;
  highestSeverity: Severity | null;
}

const SEVERITY_RANK: Record<Severity, number> = {
  Critical: 1,
  High: 2,
  Medium: 3,
  Low: 4,
};

function computeServiceStatus(incidents: Incident[]): ServiceAggregate[] {
  const map = new Map<string, ServiceAggregate>();

  for (const inc of incidents) {
    const key = inc.service || 'Core Infrastructure';
    const existing = map.get(key) ?? {
      service: key,
      activeCount: 0,
      resolvedCount: 0,
      highestSeverity: null,
    };

    if (inc.status === 'Resolved') {
      existing.resolvedCount += 1;
    } else {
      existing.activeCount += 1;
      if (
        !existing.highestSeverity ||
        SEVERITY_RANK[inc.severity] < SEVERITY_RANK[existing.highestSeverity]
      ) {
        existing.highestSeverity = inc.severity;
      }
    }

    map.set(key, existing);
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.activeCount !== a.activeCount) return b.activeCount - a.activeCount;
    return a.service.localeCompare(b.service);
  });
}

export function ServiceStatusPage() {
  const [services, setServices] = useState<ServiceAggregate[]>([]);
  const [queriedAt, setQueriedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchIncidents();
      setServices(computeServiceStatus(data.incidents));
      setQueriedAt(data.summary.queriedAt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to query service status.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const impactedServices = services.filter((s) => s.activeCount > 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Live Service Status</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Operational posture aggregated directly from active PostgreSQL incident records.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadStatus()}
          className="inline-flex items-center gap-2 rounded-[6px] border px-3.5 py-2 text-sm font-semibold self-start sm:self-auto"
          style={{
            borderColor: 'var(--border-default)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
          }}
        >
          <ArrowClockwise size={16} weight="regular" aria-hidden="true" />
          <span>Refresh Status</span>
        </button>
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
            onClick={() => void loadStatus()}
            className="rounded-[6px] border px-3 py-1.5 text-xs font-semibold"
            style={{ borderColor: 'var(--sev-critical-fg)', color: 'var(--sev-critical-fg)' }}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div
          className="rounded-[8px] border p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
        >
          <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            Evaluating service records from PostgreSQL...
          </p>
        </div>
      ) : (
        <>
          <section
            aria-label="Overall status summary"
            className="rounded-[8px] border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              backgroundColor:
                impactedServices.length > 0 ? 'var(--sev-high-bg)' : 'var(--status-resolved-bg)',
              color:
                impactedServices.length > 0 ? 'var(--sev-high-fg)' : 'var(--status-resolved-fg)',
              borderColor:
                impactedServices.length > 0 ? 'var(--sev-high-fg)' : 'var(--status-resolved-fg)',
            }}
          >
            <div className="flex items-center gap-3">
              {impactedServices.length > 0 ? (
                <WarningCircle size={22} weight="regular" aria-hidden="true" />
              ) : (
                <CheckCircle size={22} weight="regular" aria-hidden="true" />
              )}
              <div>
                <p className="text-base font-bold">
                  {impactedServices.length > 0
                    ? `${impactedServices.length} service${impactedServices.length === 1 ? '' : 's'} currently reporting active incidents`
                    : 'All tracked services operational — 0 active incidents'}
                </p>
                <p className="text-xs font-mono-ops opacity-90">
                  Last database check: {formatUtcTimestamp(queriedAt)}
                </p>
              </div>
            </div>
          </section>

          {services.length === 0 ? (
            <div
              className="rounded-[8px] border p-8 text-center"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
            >
              <h2 className="text-base font-bold">No service incident history yet</h2>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Services appear here automatically once incidents are logged against them.
              </p>
              <Link
                to="/"
                className="mt-4 inline-flex items-center gap-1.5 rounded-[6px] px-4 py-2 text-sm font-semibold"
                style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--text-on-accent)' }}
              >
                <span>Go to Active Triage</span>
                <ArrowRight size={15} weight="regular" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div
              className="overflow-x-auto rounded-[8px] border"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
            >
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr
                    className="border-b text-xs font-semibold uppercase tracking-wider"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <th scope="col" className="px-4 py-3">Service</th>
                    <th scope="col" className="px-4 py-3">Current State</th>
                    <th scope="col" className="px-4 py-3">Active Incidents</th>
                    <th scope="col" className="px-4 py-3">Resolved History</th>
                    <th scope="col" className="px-4 py-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((svc) => (
                    <tr
                      key={svc.service}
                      className="border-b last:border-b-0"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <td className="px-4 py-3.5 text-sm font-semibold">{svc.service}</td>
                      <td className="px-4 py-3.5">
                        {svc.highestSeverity ? (
                          <SeverityBadge severity={svc.highestSeverity} />
                        ) : (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-semibold"
                            style={{
                              backgroundColor: 'var(--status-resolved-bg)',
                              color: 'var(--status-resolved-fg)',
                            }}
                          >
                            <CheckCircle size={14} weight="regular" aria-hidden="true" />
                            <span>Operational</span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-mono-ops text-sm font-bold">{svc.activeCount}</td>
                      <td className="px-4 py-3.5 font-mono-ops text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {svc.resolvedCount}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          to={`/?service=${encodeURIComponent(svc.service)}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          <span>View queue</span>
                          <ArrowRight size={13} weight="regular" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
