# IT Incident & Status Report Hub (`devops-3tier-k8s`)

A 3-tier **DevSecOps operations application** and automated **multi-node auto-scaling Kubernetes (K3s)** pipeline on AWS (`ap-southeast-1`).

## Architecture Diagram

```mermaid
flowchart LR
    subgraph VCS["Version Control (Git & GitHub)"]
        BR["feature/* -> dev -> main (PR + Review)"]
    end

    subgraph CI["GitHub Actions CI/CD"]
        S1["1. Unit Tests + Build + SonarQube SAST<br/>(qualitygate.wait=true)"]
        S2["2. Docker Build + Trivy CVE Gate<br/>(HIGH/CRITICAL)"]
        S3["3. Push to Docker Hub<br/>(main push only)"]
        S4["4. SSH Deploy to K3s + Rollout"]
        S5["5. Playwright E2E Suite"]
        S1 --> S2 --> S3 --> S4 --> S5
    end

    subgraph AWS_K3S["AWS K3s Multi-Node Cluster (Terraform + Ansible)"]
        subgraph MASTER["k8s-master (c7i-flex.large, tier=frontend)"]
            FE["Tier 1: React + Nginx SPA<br/>NodePort :30080 -> :8080 (2-4 pods HPA)"]
            DB["Tier 3: PostgreSQL 16<br/>1Gi PVC (local-path)"]
        end
        subgraph WORKER["k8s-workers-asg (1-3x c7i-flex.large, tier=backend)"]
            BE["Tier 2: Express REST API<br/>/api/health + /api/metrics (2-6 pods HPA)"]
        end
        FE --> BE --> DB
    end

    subgraph AWS_MON["monitoring-server (Isolated EC2)"]
        SQ["SonarQube :9000"]
        PROM["Prometheus :9090<br/>scrapes :9100 & /api/metrics"]
        GRAF["Grafana :3000<br/>Dashboard + Alert Rules"]
        PROM --> GRAF
    end

    BR --> S1
    S1 -.-> SQ
    S4 --> FE
    S5 --> FE
    PROM --> MASTER
    PROM --> WORKER
    PROM --> BE
```

## Components

- **Tier 1 (Frontend):** React 19 + TypeScript + Tailwind CSS + Phosphor Icons served via `nginxinc/nginx-unprivileged:alpine-slim` on port `8080` (`NodePort 30080 -> 8080`), scheduled on `k8s-master` (`tier=frontend`).
- **Tier 2 (Backend):** Node.js 22 / Express REST API (`/api/health`, `/api/metrics` via `prom-client`, `/api/incidents`), scheduled separately on auto-scaling `k8s-worker` EC2 nodes (`tier=backend`, `incident-hub-workers-asg`, `1–3` `c7i-flex.large` nodes @ `60%` CPU).
- **Tier 3 (Database):** PostgreSQL 16 (`incidents` + `incident_events`) backed by a `1Gi` `local-path` PVC on `k8s-master`.
- **Auto-Scaling:** AWS EC2 Auto Scaling Group (`incident-hub-workers-asg`) + Kubernetes `HorizontalPodAutoscaler` (`backend-hpa`: `2–6` pods, `frontend-hpa`: `2–4` pods).
- **Observability & DevSecOps:** Separate `monitoring-server` running **SonarQube** (`:9000`), **Prometheus** (`:9090`, scraping Node Exporter `:9100` + Backend `/api/metrics`), and **Grafana** (`:3000`, auto-provisioned **`IT Incident Hub - 3-Tier & K3s Observability`** dashboard + **`Incident Hub App Down`** and **`High EC2 Node CPU Usage`** alert rules).

## Branching & Pull Request Workflow

- `main`: Protected production branch; pushes trigger full CI/CD including Docker Hub push, K3s deploy, and Playwright E2E.
- `dev`: Integration branch; pull requests into `dev` or `main` run SonarQube SAST, unit tests, frontend build, Docker build, and Trivy CVE scans without deploying unmerged code.
- `feature/*`: Short-lived feature branches merged via Pull Request + review.

## Local Development (Docker Compose)

```bash
docker compose up --build -d
# App & API available at http://localhost:30080
# Prometheus metrics at http://localhost:30080/api/metrics
cd tests && npm install && npx playwright test
```

## Cloud Provisioning & Configuration

```bash
# 1. Provision AWS EC2 cluster, worker ASG, and monitoring node
cd terraform
terraform init
terraform apply -auto-approve

# 2. Configure nodes, Prometheus scrape jobs, Grafana dashboard & alerts via Ansible (WSL/Linux)
ANSIBLE_HOST_KEY_CHECKING=False ansible-playbook -i ansible/inventory.ini ansible/playbook.yml

# 3. Deploy K3s manifests & HPA
kubectl apply -f k8s/
```
