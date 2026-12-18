import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X, WarningCircle } from '@phosphor-icons/react';
import { ApiClientError, createIncident } from '../api/client';
import type { Incident, Severity } from '../types/incident';

interface ReportIncidentDrawerProps {
  open: boolean;
  onClose: () => void;
  onCreated: (incident: Incident) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const SEVERITIES: Severity[] = ['Critical', 'High', 'Medium', 'Low'];

export function ReportIncidentDrawer({
  open,
  onClose,
  onCreated,
  triggerRef,
}: ReportIncidentDrawerProps) {
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState<Severity>('High');
  const [service, setService] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const errorSummaryRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    titleInputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, submitting, onClose, triggerRef]);

  if (!open) return null;

  const handleClose = () => {
    if (submitting) return;
    onClose();
    triggerRef.current?.focus();
  };

  const validateClient = () => {
    const errs: Record<string, string> = {};
    const trimmedTitle = title.trim();
    const trimmedService = service.trim();

    if (!trimmedTitle) {
      errs.title = 'Enter an incident title (for example, "PostgreSQL connection pool exhausted").';
    } else if (trimmedTitle.length < 3 || trimmedTitle.length > 200) {
      errs.title = 'Incident title must be between 3 and 200 characters.';
    }

    if (trimmedService && (trimmedService.length < 2 || trimmedService.length > 80)) {
      errs.service = 'Affected service must be between 2 and 80 characters.';
    }

    if (description.trim().length > 2000) {
      errs.description = 'Description cannot exceed 2000 characters.';
    }

    return errs;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const clientErrors = validateClient();

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setTimeout(() => errorSummaryRef.current?.focus(), 0);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await createIncident({
        title: title.trim(),
        severity,
        service: service.trim() || 'Core Infrastructure',
        description: description.trim(),
      });
      setTitle('');
      setSeverity('High');
      setService('');
      setDescription('');
      onCreated(res.incident);
      onClose();
      triggerRef.current?.focus();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setFieldErrors(err.fieldErrors);
        setSubmitError(err.message);
      } else {
        setSubmitError('Unable to reach the Incident API. Confirm the backend service is running.');
      }
      setTimeout(() => errorSummaryRef.current?.focus(), 0);
    } finally {
      setSubmitting(false);
    }
  };

  const errorEntries = Object.entries(fieldErrors);
  const hasErrors = errorEntries.length > 0 || Boolean(submitError);

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-incident-title"
    >
      <div className="fixed inset-0 bg-black/50" onClick={handleClose} aria-hidden="true" />
      <div
        className="relative z-50 flex h-full w-full max-w-lg flex-col border-l"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          boxShadow: 'var(--shadow-drawer)',
        }}
      >
        <div
          className="flex items-center justify-between border-b px-6 py-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h2 id="report-incident-title" className="text-lg font-bold">
            Report Incident
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close report incident drawer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <X size={18} weight="regular" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col justify-between overflow-y-auto p-6 gap-5">
          <div className="flex flex-col gap-5">
            {hasErrors && (
              <div
                ref={errorSummaryRef}
                role="alert"
                tabIndex={-1}
                aria-labelledby="form-error-summary-title"
                className="rounded-[6px] border p-4"
                style={{
                  backgroundColor: 'var(--sev-critical-bg)',
                  color: 'var(--sev-critical-fg)',
                  borderColor: 'var(--sev-critical-fg)',
                }}
              >
                <div className="flex items-center gap-2 font-semibold text-sm" id="form-error-summary-title">
                  <WarningCircle size={18} weight="regular" aria-hidden="true" />
                  <span>{submitError || 'There is a problem with your submission'}</span>
                </div>
                {errorEntries.length > 0 && (
                  <ul className="mt-2 list-disc pl-5 text-sm space-y-1">
                    {errorEntries.map(([field, msg]) => (
                      <li key={field}>
                        <a href={`#incident-${field}`} className="underline font-medium">
                          {msg}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div>
              <label htmlFor="incident-title" className="block text-sm font-semibold mb-1.5">
                Incident Title <span aria-hidden="true">*</span>
              </label>
              <input
                ref={titleInputRef}
                id="incident-title"
                name="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Checkout API returning HTTP 502"
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? 'incident-title-error' : undefined}
                className="w-full rounded-[6px] border px-3 py-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  borderColor: fieldErrors.title ? 'var(--sev-critical-fg)' : 'var(--border-default)',
                }}
              />
              {fieldErrors.title && (
                <p
                  id="incident-title-error"
                  className="mt-1.5 text-xs font-medium"
                  style={{ color: 'var(--sev-critical-fg)' }}
                >
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="incident-severity" className="block text-sm font-semibold mb-1.5">
                  Severity
                </label>
                <select
                  id="incident-severity"
                  name="severity"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as Severity)}
                  aria-describedby={fieldErrors.severity ? 'incident-severity-error' : undefined}
                  className="w-full rounded-[6px] border px-3 py-2.5 text-sm"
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
                {fieldErrors.severity && (
                  <p
                    id="incident-severity-error"
                    className="mt-1.5 text-xs font-medium"
                    style={{ color: 'var(--sev-critical-fg)' }}
                  >
                    {fieldErrors.severity}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="incident-service" className="block text-sm font-semibold mb-1.5">
                  Affected Service
                </label>
                <input
                  id="incident-service"
                  name="service"
                  type="text"
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  placeholder="Core Infrastructure"
                  aria-invalid={Boolean(fieldErrors.service)}
                  aria-describedby={fieldErrors.service ? 'incident-service-error' : undefined}
                  className="w-full rounded-[6px] border px-3 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    borderColor: fieldErrors.service ? 'var(--sev-critical-fg)' : 'var(--border-default)',
                  }}
                />
                {fieldErrors.service && (
                  <p
                    id="incident-service-error"
                    className="mt-1.5 text-xs font-medium"
                    style={{ color: 'var(--sev-critical-fg)' }}
                  >
                    {fieldErrors.service}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="incident-description" className="block text-sm font-semibold mb-1.5">
                Operational Impact &amp; Notes
              </label>
              <textarea
                id="incident-description"
                name="description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe symptoms, affected endpoints, or initial mitigation steps..."
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={fieldErrors.description ? 'incident-description-error' : undefined}
                className="w-full rounded-[6px] border px-3 py-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  borderColor: fieldErrors.description ? 'var(--sev-critical-fg)' : 'var(--border-default)',
                }}
              />
              {fieldErrors.description && (
                <p
                  id="incident-description-error"
                  className="mt-1.5 text-xs font-medium"
                  style={{ color: 'var(--sev-critical-fg)' }}
                >
                  {fieldErrors.description}
                </p>
              )}
            </div>
          </div>

          <div
            className="flex items-center justify-end gap-3 border-t pt-4"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-[6px] border px-4 py-2.5 text-sm font-semibold"
              style={{
                borderColor: 'var(--border-default)',
                color: 'var(--text-primary)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[6px] px-4 py-2.5 text-sm font-semibold transition-colors duration-150"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-on-accent)',
                opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting ? 'Saving...' : 'Submit Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
