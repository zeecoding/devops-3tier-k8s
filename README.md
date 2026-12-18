# IT Incident & Status Report Hub (`devops-3tier-k8s`)

A 3-tier **DevSecOps operations application** and automated **multi-node auto-scaling Kubernetes (K3s)** pipeline on AWS (`ap-southeast-1`).

## Architecture

- **Tier 1 (Frontend):** React 19 + TypeScript + Tailwind CSS + Phosphor Icons served via `nginxinc/nginx-unprivileged:1.27-alpine` on port `8080` (`NodePort 30080 -> 8080`), scheduled on `k8s-master` (`tier=frontend`).
- **Tier 2 (Backend):** Node.js 22 / Express REST API (`/api/health`, `/api/incidents`), scheduled separately on auto-scaling `k8s-worker` EC2 nodes (`tier=backend`, `incident-hub-workers-asg`, `1–3` `c7i-flex.large` nodes @ `60%` CPU).
- **Tier 3 (Database):** PostgreSQL 16 (`incidents` + `incident_events`) backed by a `1Gi` `local-path` PVC on `k8s-master`.
- **Auto-Scaling:** AWS EC2 Auto Scaling Group (`incident-hub-workers-asg`) + Kubernetes `HorizontalPodAutoscaler` (`backend-hpa`: `2–6` pods, `frontend-hpa`: `2–4` pods).
- **Observability & DevSecOps:** Self-hosted **SonarQube** (`:9000`), **Prometheus** (`:9090`), **Grafana** (`:3000`), **Trivy** (`CRITICAL,HIGH` CVE gate), **GitHub Actions**, and **Playwright** E2E verification.

## Local Development (Docker Compose)

```bash
docker compose up --build -d
# App & API available at http://localhost:30080
cd tests && npm install && npx playwright test
```

## Cloud Provisioning & Configuration

```bash
# 1. Provision AWS EC2 cluster, worker ASG, and monitoring node
cd terraform
terraform init
terraform apply -auto-approve

# 2. Configure nodes via Ansible (WSL/Linux)
ansible-playbook -i ansible/inventory.ini ansible/playbook.yml

# 3. Deploy K3s manifests & HPA
kubectl apply -f k8s/
```

## Automated CI/CD (`.github/workflows/cicd.yml`)

Every push to `main` executes:
1. **SonarQube SAST & Unit Tests** (`npm test`, `tsc`, `vite build`, `sonarqube-scan-action`)
2. **Docker Build, Trivy CVE Scan & Push** (`zee587/incident-hub-backend`, `zee587/incident-hub-frontend`)
3. **Deploy to Multi-Node AWS K3s Cluster** (`kubectl apply` + rolling restart)
4. **Playwright E2E Verification** against live `http://<EC2_HOST>:30080`
