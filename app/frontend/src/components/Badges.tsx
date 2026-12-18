import {
  WarningOctagon,
  Warning,
  Info,
  MinusCircle,
  CheckCircle,
  MagnifyingGlass,
  CircleDashed,
} from '@phosphor-icons/react';
import type { IncidentStatus, Severity } from '../types/incident';

const SEVERITY_STYLE: Record<Severity, { bg: string; fg: string; Icon: typeof WarningOctagon }> = {
  Critical: { bg: 'var(--sev-critical-bg)', fg: 'var(--sev-critical-fg)', Icon: WarningOctagon },
  High: { bg: 'var(--sev-high-bg)', fg: 'var(--sev-high-fg)', Icon: Warning },
  Medium: { bg: 'var(--sev-medium-bg)', fg: 'var(--sev-medium-fg)', Icon: Info },
  Low: { bg: 'var(--sev-low-bg)', fg: 'var(--sev-low-fg)', Icon: MinusCircle },
};

const STATUS_STYLE: Record<IncidentStatus, { bg: string; fg: string; Icon: typeof CheckCircle }> = {
  Open: { bg: 'var(--sev-critical-bg)', fg: 'var(--sev-critical-fg)', Icon: CircleDashed },
  Investigating: { bg: 'var(--sev-high-bg)', fg: 'var(--sev-high-fg)', Icon: MagnifyingGlass },
  Resolved: { bg: 'var(--status-resolved-bg)', fg: 'var(--status-resolved-fg)', Icon: CheckCircle },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const { bg, fg, Icon } = SEVERITY_STYLE[severity] ?? SEVERITY_STYLE.Medium;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-semibold leading-none whitespace-nowrap"
      style={{ backgroundColor: bg, color: fg }}
    >
      <Icon size={14} weight="regular" aria-hidden="true" />
      <span>{severity}</span>
    </span>
  );
}

export function StatusBadge({ status }: { status: IncidentStatus }) {
  const { bg, fg, Icon } = STATUS_STYLE[status] ?? STATUS_STYLE.Open;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-semibold leading-none whitespace-nowrap"
      style={{ backgroundColor: bg, color: fg }}
    >
      <Icon size={14} weight="regular" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
