---
version: 1
slug: "app-frontend-src-app-tsx"
primary_target: "app/frontend/src/App.tsx"
related_targets: []
---

# Surface Brief: IT Incident & Status Report Hub (`app/frontend/src/App.tsx`)

- **Mode:** Operate
- **Audience & Job:** On-call IT/SRE responders triaging, creating, investigating, resolving, and deleting live incidents; engineering stakeholders verifying service status and 3-tier system health.
- **Data Truth:** All counts, incident rows, audit timeline entries, service groupings, and PostgreSQL latency values come directly from `/api/incidents` and `/api/health`. Zero fabricated metrics, uptime percentages, or synthetic activity feeds.

## Direction contract

- **THESIS:** An industrial NOC operations ledger built around rapid severity triage and real database auditability—refusing the generic SaaS "4 stat cards + fake trend chart + activity feed" template.
- **OWN-WORLD:** Committed Deep Slate navigation rail (`#132229`) paired with Warm Industrial Paper (`#F4F5F2`) in daylight mode and NOC Slate-Charcoal (`#0E1519`) in dark mode, `Public Sans` UI copy, `B612 Mono` tabular IDs/timestamps/latencies, and Phosphor vector icons (`@phosphor-icons/react`).
- **STORY:** Responders land directly on active triage posture, scan prioritized incidents by severity and elapsed age, log or resolve incidents with immediate PostgreSQL persistence, inspect per-incident audit history, and verify live service and database health.
- **FIRST VIEWPORT:** Left collapsible Deep Slate rail (`Operations` & `Diagnostics`) + main triage canvas with live PostgreSQL posture summary bar, primary `Report Incident` action, status/severity/search filters, and scannable incident ledger sorted by operational priority.
- **FORM:** Candidate 5 (Industrial Operations Ledger), `seed:df09d0860bfd3cd2`.
- **FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
