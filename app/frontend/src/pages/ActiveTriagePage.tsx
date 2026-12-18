import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  MagnifyingGlass,
  CheckCircle,
  ArrowCounterClockwise,
  Trash,
  ArrowRight,
  WarningCircle,
  ClipboardText,
} from '@phosphor-icons/react';
import { deleteIncident, fetchIncidents, updateIncident } from '../api/client';
import type { Incident, IncidentStatus, IncidentSummary, Severity } from '../types/incident';
import { SeverityBadge, StatusBadge } from '../components/Badges';
import { ReportIncidentDrawer } from '../components/ReportIncidentDrawer';
import { formatIncidentCode, formatUtcTimestamp } from '../utils/format';

const STATUS_TABS: ('All' | IncidentStatus)[] = ['All', 'Open', 'Investigating', 'Resolved'];
const SEVERITY_OPTIONS: ('All' | Severity)[] = ['All', 'Critical', 'High', 'Medium', 'Low'];

export function ActiveTriagePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [summary, setSummary] = useState<IncidentSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get('status') || 'All');
  const [severityFilter, setSeverityFilter] = useState<string>(searchParams.get('severity') || 'All');
  const [serviceFilter, setServiceFilter] = useState<string>(searchParams.get('service') || '');
  const [searchQuery, setSearchQuery] = useState<string>(searchParams.get('q') || '');

  const reportBtnRef = useRef<HTMLButtonElement | null>(null);

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchIncidents({
        status: statusFilter,
        severity: severityFilter,
        service: serviceFilter,
        q: searchQuery,
      });
      setIncidents(data.incidents);
      setSummary(data.summary);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load incidents from PostgreSQL.'
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, severityFilter, serviceFilter, searchQuery]);

  useEffect(() => {
    void loadIncidents();
  }, [loadIncidents]);

  const syncParams = (next: Record<string, string>) => {
    const updated = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v && v !== 'All') updated.set(k, v);
    });
    setSearchParams(updated, { replace: true });
  };

  const handleStatusTab = (nextStatus: string) => {
    setStatusFilter(nextStatus);
    syncParams({ status: nextStatus, severity: severityFilter, service: serviceFilter, q: searchQuery });
  };

  const handleSeverityChange = (nextSeverity: string) => {
    setSeverityFilter(nextSeverity);
    syncParams({ status: statusFilter, severity: nextSeverity, service: serviceFilter, q: searchQuery });
  };

  const handleClearFilters = () => {
    setStatusFilter('All');
    setSeverityFilter('All');
    setServiceFilter('');
    setSearchQuery('');
    setSearchParams({}, { replace: true });
  };

  const handleToggleResolve = async (incident: Incident) => {
    setBusyId(incident.id);
    setError('');
    const nextStatus: IncidentStatus = incident.status === 'Resolved' ? 'Open' : 'Resolved';
    try {
      await updateIncident(incident.id, { status: nextStatus });
      await loadIncidents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update incident status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (incident: Incident) => {
    setBusyId(incident.id);
    setError('');
    try {
      await deleteIncident(incident.id);
      await loadIncidents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete incident.');
    } finally {
      setBusyId(null);
    }
  };

  const hasActiveFilters =
    statusFilter !== 'All' ||
    severityFilter !== 'All' ||
    Boolean(serviceFilter.trim()) ||
    Boolean(searchQuery.trim());

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Active Incident Triage</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Live operational queue backed by PostgreSQL. Incidents are ordered by status and severity.
          </p>
        </div>

        <button
          ref={reportBtnRef}
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-[6px] px-4 py-2.5 text-sm font-semibold transition-colors duration-150 shrink-0"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--text-on-accent)',
          }}
        >
          <Plus size={18} weight="bold" aria-hidden="true" />
          <span>Report Incident</span>
        </button>
      </div>

      {/* Live Database Posture Strip */}
      <section aria-label="Live incident posture" className="rounded-[8px] border p-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Live PostgreSQL Counts
          </span>
          <span className="font-mono-ops text-xs" style={{ color: 'var(--text-secondary)' }}>
            {summary ? `Queried ${formatUtcTimestamp(summary.queriedAt)}` : 'Waiting for database...'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Open</p>
            <p className="mt-1 font-mono-ops text-2xl font-bold">{summary ? summary.openCount : '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Critical Active</p>
            <p
              className="mt-1 font-mono-ops text-2xl font-bold"
              style={{ color: summary && summary.criticalOpenCount > 0 ? 'var(--sev-critical-fg)' : 'var(--text-primary)' }}
            >
              {summary ? summary.criticalOpenCount : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Investigating</p>
            <p className="mt-1 font-mono-ops text-2xl font-bold">{summary ? summary.investigatingCount : '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Resolved Total</p>
            <p className="mt-1 font-mono-ops text-2xl font-bold">{summary ? summary.resolvedCount : '—'}</p>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section
        aria-label="Filter incidents"
        className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between rounded-[8px] border p-3"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
      >
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Status filter">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                aria-pressed={active}
                onClick={() => handleStatusTab(tab)}
                className="rounded-[6px] px-3 py-1.5 text-sm font-semibold transition-colors duration-150"
                style={{
                  backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                  color: active ? 'var(--text-on-accent)' : 'var(--text-primary)',
                }}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label htmlFor="filter-severity" className="text-xs font-semibold whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
              Severity
            </label>
            <select
              id="filter-severity"
              value={severityFilter}
              onChange={(e) => handleSeverityChange(e.target.value)}
              className="rounded-[6px] border px-3 py-1.5 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                borderColor: 'var(--border-default)',
              }}
            >
              {SEVERITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex-1 sm:w-64">
            <label htmlFor="filter-search" className="sr-only">
              Search incidents by title or service
            </label>
            <MagnifyingGlass
              size={16}
              weight="regular"
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-secondary)' }}
            />
            <input
              id="filter-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or service..."
              className="w-full rounded-[6px] border pl-9 pr-3 py-1.5 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                borderColor: 'var(--border-default)',
              }}
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="rounded-[6px] border px-3 py-1.5 text-xs font-semibold"
              style={{
                borderColor: 'var(--border-default)',
                color: 'var(--text-primary)',
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[8px] border p-4"
          style={{
            backgroundColor: 'var(--sev-critical-bg)',
            color: 'var(--sev-critical-fg)',
            borderColor: 'var(--sev-critical-fg)',
          }}
        >
          <div className="flex items-start gap-2.5 text-sm font-medium">
            <WarningCircle size={20} weight="regular" aria-hidden="true" className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadIncidents()}
            className="rounded-[6px] border px-3 py-1.5 text-xs font-semibold self-start sm:self-auto"
            style={{
              borderColor: 'var(--sev-critical-fg)',
              color: 'var(--sev-critical-fg)',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div
          aria-live="polite"
          className="rounded-[8px] border p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
        >
          <p className="text-sm font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>
            Loading live incidents from PostgreSQL...
          </p>
          <div className="space-y-3">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-12 rounded-[6px] animate-pulse"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty States */}
      {!loading && !error && incidents.length === 0 && (
        <div
          className="rounded-[8px] border p-8 text-center"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
        >
          <ClipboardText
            size={32}
            weight="regular"
            aria-hidden="true"
            className="mx-auto mb-3"
            style={{ color: 'var(--text-secondary)' }}
          />
          {hasActiveFilters ? (
            <>
              <h2 className="text-base font-bold">No incidents match your current filters</h2>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Adjust the status, severity, or search query to inspect other records.
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-4 inline-flex items-center gap-2 rounded-[6px] border px-4 py-2 text-sm font-semibold"
                style={{ borderColor: 'var(--border-default)', color: 'var(--text-primary)' }}
              >
                Clear all filters
              </button>
            </>
          ) : (
            <>
              <h2 className="text-base font-bold">No incidents recorded yet</h2>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                PostgreSQL returned zero incident rows. Report an incident to start live tracking.
              </p>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-[6px] px-4 py-2 text-sm font-semibold"
                style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--text-on-accent)' }}
              >
                <Plus size={16} weight="bold" aria-hidden="true" />
                <span>Report First Incident</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Incident Ledger (Desktop Table + Mobile Cards) */}
      {!loading && incidents.length > 0 && (
        <>
          {/* Desktop Table */}
          <div
            className="hidden md:block overflow-x-auto rounded-[8px] border"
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
                  <th scope="col" className="px-4 py-3">ID</th>
                  <th scope="col" className="px-4 py-3">Severity</th>
                  <th scope="col" className="px-4 py-3">Incident &amp; Service</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Opened</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((incident) => {
                  const isBusy = busyId === incident.id;
                  const isResolved = incident.status === 'Resolved';
                  return (
                    <tr
                      key={incident.id}
                      data-testid={`incident-row-${incident.id}`}
                      className="border-b last:border-b-0 transition-colors duration-150"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <td className="px-4 py-3.5 align-top font-mono-ops text-xs font-bold whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                        {formatIncidentCode(incident.id)}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <SeverityBadge severity={incident.severity} />
                      </td>
                      <td className="px-4 py-3.5 align-top min-w-[240px]">
                        <Link
                          to={`/incidents/${incident.id}`}
                          className="font-semibold text-sm hover:underline"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {incident.title}
                        </Link>
                        <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                          Service: {incident.service}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <StatusBadge status={incident.status} />
                      </td>
                      <td className="px-4 py-3.5 align-top font-mono-ops text-xs whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                        {formatUtcTimestamp(incident.created_at)}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleResolve(incident)}
                            className="inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1.5 text-xs font-semibold transition-colors duration-150"
                            style={{
                              borderColor: 'var(--border-default)',
                              color: 'var(--text-primary)',
                              backgroundColor: 'var(--bg-surface)',
                              opacity: isBusy ? 0.6 : 1,
                            }}
                          >
                            {isResolved ? (
                              <>
                                <ArrowCounterClockwise size={14} weight="regular" aria-hidden="true" />
                                <span>Reopen</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle size={14} weight="regular" aria-hidden="true" />
                                <span>Resolve</span>
                              </>
                            )}
                          </button>
                          <Link
                            to={`/incidents/${incident.id}`}
                            aria-label={`Inspect ${incident.title}`}
                            className="inline-flex items-center gap-1 rounded-[6px] border px-2.5 py-1.5 text-xs font-semibold"
                            style={{
                              borderColor: 'var(--border-default)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            <span>Details</span>
                            <ArrowRight size={13} weight="regular" aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(incident)}
                            aria-label={`Delete ${incident.title}`}
                            className="inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-xs font-semibold"
                            style={{
                              backgroundColor: 'var(--danger-bg)',
                              color: 'var(--danger-fg)',
                              opacity: isBusy ? 0.6 : 1,
                            }}
                          >
                            <Trash size={14} weight="regular" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <ul className="md:hidden flex flex-col gap-3" role="list">
            {incidents.map((incident) => {
              const isBusy = busyId === incident.id;
              const isResolved = incident.status === 'Resolved';
              return (
                <li
                  key={incident.id}
                  className="rounded-[8px] border p-4 flex flex-col gap-3"
                  style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-ops text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                      {formatIncidentCode(incident.id)}
                    </span>
                    <span className="font-mono-ops text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {formatUtcTimestamp(incident.created_at)}
                    </span>
                  </div>

                  <div>
                    <Link to={`/incidents/${incident.id}`} className="text-base font-semibold hover:underline">
                      {incident.title}
                    </Link>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Service: {incident.service}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={incident.severity} />
                    <StatusBadge status={incident.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleResolve(incident)}
                      className="inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-2 text-xs font-semibold"
                      style={{ borderColor: 'var(--border-default)', color: 'var(--text-primary)' }}
                    >
                      {isResolved ? 'Reopen' : 'Resolve'}
                    </button>
                    <Link
                      to={`/incidents/${incident.id}`}
                      className="inline-flex items-center gap-1 rounded-[6px] border px-3 py-2 text-xs font-semibold"
                      style={{ borderColor: 'var(--border-default)', color: 'var(--text-primary)' }}
                    >
                      Details
                    </Link>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(incident)}
                      className="inline-flex items-center gap-1 rounded-[6px] px-3 py-2 text-xs font-semibold ml-auto"
                      style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-fg)' }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <ReportIncidentDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onCreated={() => void loadIncidents()}
        triggerRef={reportBtnRef}
      />
    </div>
  );
}
