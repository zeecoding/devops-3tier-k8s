# Design System: IT Incident & Status Report Hub

> Synthesized with `impeccable` (Operate mode, `seed:df09d0860bfd3cd2`), `antislop-ui`, `antislop-human` (WCAG 2.2 AA contrast-verified), and `ui-ux-pro-max` (`design-system/incident-hub/MASTER.md`).

---

## 1. Visual World & Operate-Mode Strategy

- **Mode:** **Operate** — Every surface serves task completion under pressure. The interface borrows four disciplined traits from an industrial Network Operations Center (NOC) ledger: **committed slate navigation chrome, high-contrast paper/charcoal canvases, crisp `1px` structural borders, and tabular cockpit monospace (`B612 Mono`) for operational telemetry**.
- **Anti-Slop Guardrails (Mandatory):**
  - **No** blue-purple gradients, blurred radial orbs, glassmorphism walls, glowing badges, or animated pulsing status dots.
  - **No** eyebrow/kicker labels above page `<h1>` headings—let headings carry their own hierarchy.
  - **No** colored `border-left` / `border-right` stripes (>1px) on cards, list rows, or alerts; express severity and status through dedicated semantic badge columns pairing **icon + text label + contrast-verified surface**.
  - **No** emojis in UI copy, navigation, buttons, or headings; use **Phosphor Icons** (`@phosphor-icons/react`, consistent `regular` stroke weight) exclusively.
  - **No** fabricated data: zero synthetic `+12%` deltas, zero invented 99.9% uptime claims, zero fake activity feeds, and zero `John Doe` placeholders.

---

## 2. Color Tokens & Verified WCAG 2.2 AA Contrast

Every pairing below was verified with `antislop-human/contrast-check.py` (minimum `4.5:1` for normal text, `3.0:1` for large text and non-text UI boundaries).

### Light Mode — Warm Industrial Paper + Deep Slate Rail
| Token | Hex | Paired Background | Contrast Ratio | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F4F5F2` | — | — | Main workspace ground |
| `--bg-surface` | `#FFFFFF` | — | — | Ledger table, cards, drawers |
| `--bg-subtle` | `#EAEDE8` | — | — | Table headers, secondary panels |
| `--bg-rail` | `#132229` | — | — | Committed navigation rail |
| `--text-primary` | `#14191F` | `#F4F5F2` / `#FFFFFF` | `16.15:1` / `17.67:1` | Headings, incident titles, body |
| `--text-secondary` | `#46525E` | `#F4F5F2` | `7.30:1` | Metadata, labels, timestamps |
| `--text-rail` | `#F1F5F3` | `#132229` | `14.82:1` | Active rail links, brand title |
| `--text-rail-muted` | `#A8BCC4` | `#132229` | `8.27:1` | Section labels, inactive rail items |
| `--accent-primary` | `#0F5E4C` | `#FFFFFF` (on-accent) | `7.70:1` | Primary CTA (`Report Incident`, `Save`) |
| `--border-default` | `#64748B` | `#FFFFFF` | `4.76:1` | Input borders, control outlines |
| `--border-hairline` | `#D5DBD3` | `#FFFFFF` | Structural divider | Table row & panel dividers |
| `--sev-critical` | `#991B1B` on `#FEE2E2` | — | `6.80:1` | Critical severity badge |
| `--sev-high` | `#92400E` on `#FEF3C7` | — | `6.37:1` | High severity / Investigating badge |
| `--sev-medium` | `#1E40AF` on `#DBEAFE` | — | `7.15:1` | Medium severity badge |
| `--sev-low` | `#334155` on `#E2E8F0` | — | `8.40:1` | Low severity badge |
| `--status-resolved` | `#166534` on `#DCFCE7` | — | `6.49:1` | Resolved / Operational badge |
| `--focus-ring` | `#0F5E4C` | `#F4F5F2` | `7.04:1` | 2px `:focus-visible` outline |

### Dark Mode — NOC Slate-Charcoal
| Token | Hex | Paired Background | Contrast Ratio | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#0E1519` | — | — | Main dark workspace ground |
| `--bg-surface` | `#162127` | — | — | Cards, tables, forms |
| `--bg-subtle` | `#1D2B33` | — | — | Table headers, hover surfaces |
| `--bg-rail` | `#0A1114` | — | — | Deep navigation rail |
| `--text-primary` | `#F1F5F3` | `#0E1519` / `#162127` | `16.75:1` / `14.91:1` | Headings, titles, body |
| `--text-secondary` | `#9FB2BC` | `#0E1519` | `8.39:1` | Metadata, secondary labels |
| `--accent-primary` | `#34D399` | `#0B1418` (on-accent) | `9.69:1` | Primary CTA fill with dark ink |
| `--border-default` | `#5B727E` | `#162127` | `3.24:1` | Non-text input & control borders |
| `--border-hairline` | `#24353E` | `#162127` | Structural divider | Row & section dividers |
| `--sev-critical` | `#FECACA` on `#451010` | — | `10.88:1` | Critical severity badge |
| `--sev-high` | `#FDE68A` on `#452708` | — | `10.90:1` | High severity / Investigating badge |
| `--sev-medium` | `#BFDBFE` on `#172554` | — | `10.34:1` | Medium severity badge |
| `--sev-low` | `#CBD5E1` on `#1E293B` | — | `9.85:1` | Low severity badge |
| `--status-resolved` | `#BBF7D0` on `#0D3321` | — | `11.46:1` | Resolved / Operational badge |
| `--focus-ring` | `#34D399` | `#162127` | `8.53:1` | 2px `:focus-visible` outline |

---

## 3. Typography & Scale

- **UI & Headings:** `Public Sans`, system-ui, -apple-system, sans-serif (weights `400`, `500`, `600`, `700`).
- **Operational Telemetry (`font-variant-numeric: tabular-nums`):** `B612 Mono`, ui-monospace, monospace (weights `400`, `700`) — used strictly for incident IDs (`INC-0042`), timestamps, DB query latency (`1.8 ms`), and HTTP status codes.
- **Scale:**
  - Page `<h1>`: `1.5rem` (`24px`), weight `700`, tracking `-0.02em`.
  - Section `<h2>`: `1.0625rem` (`17px`), weight `600`.
  - Body & Table Cells: `0.9375rem` (`15px`), weight `400`, line-height `1.5`.
  - Mono Metadata / Badges: `0.8125rem` (`13px`), weight `500`/`700`.

---

## 4. Layout, Spacing, Radii & Elevation Caps

- **Radius:** Strictly restrained — `6px` (`--radius-sm`) for buttons, inputs, and badges; `8px` (`--radius-md`) for panels and table containers. No uniform pill-everything styling.
- **Elevation:** Flat-first `1px` crisp borders (`--border-hairline` / `--border-default`). Only the slide-over Create Incident drawer and mobile navigation sheet carry subtle shadow (`0 12px 28px rgba(10, 17, 20, 0.22)`).
- **Spacing Rhythm (Density 7/10):** `4px`, `8px`, `12px`, `16px`, `24px`, `32px`.
- **Browser Surface Polish:** Custom scrollbar track/thumb, `::selection` themed from `--accent-primary`, `scroll-padding-top: 4.5rem`, and tabular numerals in every table and count strip.

---

## 5. Designed Navigation Shell (`AppShell`)

- **Desktop Left Rail (`240px` expanded / `68px` collapsed):**
  - Brand mark + title (`Incident Hub`) + collapse toggle (`<button aria-expanded>`).
  - Grouped sections with quiet uppercase labels:
    - **Operations:** `Active Triage` (`/`), `Service Status` (`/status`)
    - **Diagnostics:** `System Health` (`/health`)
  - Active item distinguished by **high-contrast solid fill + bold label + crisp `2px` inner indicator**, remaining unmistakable when collapsed to icon-only (with `aria-label` and `title`).
  - Bottom rail footer: live Light/Dark theme toggle button showing current mode clearly.
- **Mobile (`< 768px`):** Sticky top header with menu `<button aria-expanded>` opening an accessible slide-over drawer (`Escape` closes, backdrop click closes, focus returns to trigger).
- **Skip Link:** Visually hidden `.sr-only` link becoming visible on focus (`Skip to main content`).

---

## 6. Interactive & Accessibility Contracts (`antislop-human`)

- **Cursors:** Global base layer assigns `cursor: pointer` to `button:not(:disabled)`, `a[href]`, `select:not(:disabled)`, `label[for]`, `summary`, `[role="button"]`; `cursor: not-allowed` on `:disabled` / `[aria-disabled="true"]`.
- **Focus:** Never `outline: none` without replacement. All controls use `:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }`.
- **Validation:** Every field uses a visible `<label for>` + inline `<p id="...-error">` linked via `aria-describedby`. Multi-field or failed form submission renders a focusable `role="alert"` error summary at the top of the form with jump links to invalid fields.
- **Data States (Required on Every View):**
  - **Loading:** Explicit contextual text (`Loading live incidents from PostgreSQL...`) + structured skeleton rows.
  - **First-Run Empty:** Clear explanation + primary CTA (`No incidents recorded yet. Report an incident to verify live tracking.`).
  - **Filtered Empty:** Clear explanation + `Clear all filters` action.
  - **Error:** States exact failure reason + `Retry` button (`role="alert"`).
- **Motion:** Transitions limited to `150ms` hover/focus color shifts; completely disabled under `@media (prefers-reduced-motion: reduce)`.

---

## 7. Page Blueprints (4 Routed Views)

1. **`/` — Active Triage (`ActiveTriagePage`):**
   - Header (`<h1>Active Incident Triage</h1>`) + primary CTA (`Report Incident`).
   - Live Database Posture Strip: real `Open`, `Critical Open`, `Investigating`, and `Resolved` counts from PostgreSQL (explicitly labeled as live DB counts, no fake deltas).
   - Filter Bar: Status tabs (`All`, `Open`, `Investigating`, `Resolved`), Severity `<select>`, Service/Title search `<input>`.
   - Incident Ledger Table (desktop) / Structured Cards (mobile `< 768px`): columns ordered by triage decision: `ID` (mono), `Severity` (icon + badge), `Incident Title & Service`, `Status` (icon + badge), `Opened` (mono timestamp), `Actions` (`Resolve` / `Reopen`, `Delete`, `Inspect`).
   - Accessible Slide-Over Drawer for creating a new incident (`Title`, `Severity`, `Service`, `Description`).
2. **`/incidents/:id` — Incident Detail & Audit Timeline (`IncidentDetailPage`):**
   - Breadcrumb back to Active Triage.
   - Incident header with ID, Severity, Status, Created/Resolved timestamps.
   - Status Transition Bar (`Mark Open`, `Mark Investigating`, `Mark Resolved`) + Editable Details form (`Severity`, `Service`, `Description`) + `Delete Incident` action.
   - Chronological **Audit Timeline** rendered directly from `incident_events` in PostgreSQL.
3. **`/status` — Live Service Status (`ServiceStatusPage`):**
   - Overall operational summary banner derived strictly from active (`Open`/`Investigating`) incidents in PostgreSQL + last DB check time.
   - Per-service breakdown table showing affected service name, open incident count, highest active severity, and link to filtered triage queue (honest empty state when 0 incidents exist).
4. **`/health` — 3-Tier System Health (`SystemHealthPage`):**
   - Live status cards for **Tier 1 (Nginx SPA)**, **Tier 2 (Express REST API — uptime & version)**, and **Tier 3 (PostgreSQL — connection status, measured `SELECT 1` latency in ms, total persisted rows)**.
   - Manual `Run Health Probe` button + `Pause / Resume Auto-Probe (15s)` toggle (automatically pauses when tab is hidden).
