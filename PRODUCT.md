# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

- **Frontend (Tier 1):** React 19 (Vite + TypeScript + Tailwind CSS + `@phosphor-icons/react` + `react-router-dom`) compiled to static assets and served by `nginxinc/nginx-unprivileged:1.27-alpine` listening on port `8080`, reverse-proxying `/api/*` to the backend service.
- **Backend (Tier 2):** Node.js 22 / Express 4 REST API with PostgreSQL connection pooling, parameterized queries, and `/api/health` readiness probes.
- **Database (Tier 3):** PostgreSQL 16 with persistent volume storage (`incidents` and `incident_events` tables).
- **Infrastructure & CI/CD:** Docker, K3s on AWS `ap-southeast-1` (`c7i-flex.large`), Terraform, Ansible, self-hosted SonarQube, Trivy, Prometheus, Grafana, GitHub Actions, and Playwright E2E.

## Users

- **Primary Users:** On-call IT operations engineers, SREs, and DevOps responders managing live service disruptions during active triage and post-incident cleanup.
- **Secondary Users:** Engineering stakeholders checking current service status and system health, plus DevSecOps evaluators inspecting live CRUD persistence and automated K3s deployment during a live demonstration.

## Product Purpose

Provide a single, high-clarity operational hub to log, investigate, resolve, and delete IT incidents backed by real PostgreSQL persistence, while surfacing live service status and 3-tier system health without fabricated telemetry.

## Positioning

Unlike generic SaaS templates that display decorative charts and synthetic metrics, every count, incident status, audit event, and database latency reading in the IT Incident & Status Report Hub is computed directly from PostgreSQL and live `/api/health` probes.

## Operating Context

- Responders use the hub during active triage, incident handoffs, and automated E2E verification runs (`Playwright` testing Create -> Reload persistence -> Resolve -> Delete).
- Deployed across two environments with identical API/routing semantics: local Docker Compose (`http://localhost:30080`) and AWS K3s NodePort (`http://<K8S_SERVER_IP>:30080`).

## Capabilities and Constraints

- **Incident Lifecycle (CRUD + Audit):** Create incidents with title, severity (`Critical`, `High`, `Medium`, `Low`), service name, and description; filter by status, severity, service, or search text; transition status (`Open`, `Investigating`, `Resolved`); edit details; delete incidents; inspect persisted chronological `incident_events` per incident.
- **Live Service Status:** Aggregates active (`Open` and `Investigating`) incidents by service directly from PostgreSQL.
- **3-Tier Health Diagnostics:** Probes Frontend delivery, Backend API uptime, and live PostgreSQL connectivity (`SELECT 1`, measured query latency in ms, and total incident count).
- **Strict Non-Fabrication Constraint:** Zero invented uptime percentages, zero fake activity feeds, zero placeholder customer names (`John Doe`), and zero simulated trend deltas.

## Evidence on Hand

- Live data originates exclusively from PostgreSQL (`incidents`, `incident_events`) and the Express `/api/health` endpoint.
- Automated verification includes backend `node:test` + `supertest` suite and Playwright E2E persistence tests (`tests/e2e.spec.js`).
- **Absences not to fabricate:** No external PagerDuty/Slack webhook integrations, no authentication/SSO user directory, and no historical 90-day SLA uptime series are configured in this scope.

## Product Principles

1. **Decision First, Chrome Second:** Active triage and severity clarity lead every operational screen; nothing decorative competes with incident severity or status actions.
2. **Strict Data Honesty:** Show real database counts, real timestamps, and explicit empty/error states when no incidents exist or the API is unreachable.
3. **Resilient 3-Tier Verification:** Every user action maps cleanly to durable PostgreSQL state and survives full page reloads and K3s pod restarts.
4. **Accessible Under Stress:** High-contrast light and dark modes, full keyboard operability, clear inline and summary validation errors, and zero motion clutter.

## Accessibility & Inclusion

- Conform to **WCAG 2.2 AA** contrast ratios (>= 4.5:1 for normal text, >= 3.0:1 for large text and UI control boundaries) verified in both Light and Dark themes.
- Full keyboard navigation (`Tab`, `Enter`, `Space`, `Escape`), visible `:focus-visible` outlines, native form labels with `aria-describedby` errors, and `prefers-reduced-motion` compliance.
