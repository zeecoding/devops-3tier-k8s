# DevOps Mini-Project Plan: IT Incident & Status Report Hub

A fully automated, 3-tier **DevSecOps deployment pipeline** on AWS (`ap-southeast-1`) using `c7i-flex.large` EC2 instances (2 vCPU, 4 GiB RAM each), self-hosted **SonarQube**, and **K3s (Kubernetes)**.

## Tech Stack & Required Tools Mapping
| Category | Tool | Role |
| :--- | :--- | :--- |
| **Source Control** | Git & GitHub | Single monorepo for app code, IaC, K8s manifests, and tests |
| **IaC** | Terraform | Provisions AWS Security Groups and 2x `c7i-flex.large` EC2 instances |
| **Config Mgmt** | Ansible | Installs Docker, K3s, Node Exporter, Prometheus, Grafana & SonarQube |
| **CI/CD** | GitHub Actions | Orchestrates build, SonarQube scan, Trivy scan, Docker push, auto-deploy & Playwright |
| **SAST** | Self-Hosted SonarQube | Static code analysis & quality gate running on `monitoring-server:9000` |
| **Container Scan** | Trivy | Scans Docker images for `HIGH`/`CRITICAL` CVEs before pushing |
| **Containerization** | Docker | Packages Frontend and Backend tiers; pushes to Docker Hub |
| **Orchestration** | Kubernetes (K3s) | Automatically pulls latest images and deploys 3-tier app with PVC & replicas |
| **Observability** | Prometheus & Grafana | Scrapes metrics and visualizes cluster/node health |
| **E2E Testing** | Playwright | Verifies live CRUD persistence against the deployed EC2 URL |

---

## Phase 1: Repository & 3-Tier App Setup
**Goal:** Establish the monorepo structure and lightweight 3-tier app before automating.

- [ ] Initialize Git repository and create GitHub remote (`devops-3tier-k8s`).
- [ ] Set up directory structure: `app/`, `terraform/`, `ansible/`, `k8s/`, `tests/`, `.github/workflows/`.
- [ ] Add **Tier 1 (Frontend):** Minimal HTML/JS/Nginx dashboard displaying incidents (`Create`, `Resolve`, `Delete`).
- [ ] Add **Tier 2 (Backend):** Node.js/Express REST API with `/api/health` and CRUD endpoints.
- [ ] Add **Tier 3 (Database):** PostgreSQL schema for a single `incidents` table (`id`, `title`, `severity`, `status`, `created_at`).
- [ ] Create `Dockerfile` for both `app/frontend` and `app/backend`.
- [ ] Push initial baseline to `main`.

---

## Phase 2: AWS Infrastructure Provisioning (Terraform)
**Goal:** Provision both `c7i-flex.large` instances declaratively with all required ports open.

- [ ] Configure AWS CLI credentials locally for `ap-southeast-1`.
- [ ] Create/verify an EC2 Key Pair (e.g., `devops-key`) in AWS.
- [ ] Configure `terraform/main.tf`:
  - Set `instance_type = "c7i-flex.large"` (2 vCPU, 4 GiB RAM — Free Tier eligible for accounts created on/after July 15, 2025).
  - Open Security Group ports:
    - `22` (SSH)
    - `3000` (Grafana)
    - `6443` (K3s API)
    - `9000` (Self-Hosted SonarQube)
    - `9090` (Prometheus)
    - `9100` (Node Exporter)
    - `30080` (Frontend NodePort)
  - Provision `k8s-server` and `monitoring-server` (20 GB `gp3` each).
- [ ] Run `terraform init`, `terraform plan`, and `terraform apply -auto-approve`.
- [ ] Save the output public IPs for both instances.

---

## Phase 3: Server Configuration, SonarQube & Observability (Ansible)
**Goal:** Bootstrap both EC2 instances automatically with K3s, self-hosted SonarQube, Prometheus, and Grafana.

- [ ] Populate `ansible/inventory.ini` with the Terraform output IPs and `.pem` key path.
- [ ] Configure `ansible/playbook.yml` to:
  - **`k8s-server`:** Install Docker, **K3s** (with `--write-kubeconfig-mode 644`), and **Node Exporter** (`:9100`).
  - **`monitoring-server`:** Install Docker & Docker Compose, set `vm.max_map_count=262144` (required for SonarQube's embedded Elasticsearch), and launch:
    - **SonarQube** (`:9000`, `sonarqube:2026.5-community` or `sonarqube:lts-community`)
    - **Prometheus** (`:9090`) scraping `k8s-server:9100`
    - **Grafana** (`:3000`)
- [ ] Run `ansible-playbook -i ansible/inventory.ini ansible/playbook.yml`.
- [ ] Open `http://<MONITORING_IP>:9000`, log in (`admin` / `admin`), change password, create project `incident-hub`, and generate a **SonarQube Token**.
- [ ] Open `http://<MONITORING_IP>:3000`, add Prometheus data source, and import Node Exporter dashboard ID `1860`.

---

## Phase 4: Initial Kubernetes Deployment (K3s)
**Goal:** Deploy all 3 tiers inside K3s configured to automatically pull the latest Docker images.

- [ ] Create `k8s/01-postgres.yaml` (Secret, 1Gi PVC, Deployment, ClusterIP Service).
- [ ] Create `k8s/02-backend.yaml` (2 replicas, `imagePullPolicy: Always`, `/api/health` readiness probe, ClusterIP Service).
- [ ] Create `k8s/03-frontend.yaml` (2 replicas, `imagePullPolicy: Always`, NodePort Service on `30080`).
- [ ] Apply manifests initially on `k8s-server`: `kubectl apply -f k8s/`.
- [ ] Verify all pods are `Running`: `kubectl get pods,svc,pvc`.
- [ ] Confirm app loads at `http://<K8S_SERVER_IP>:30080`.

---

## Phase 5: Automated CI/CD — SonarQube, Trivy, Docker & Auto-Deploy (GitHub Actions)
**Goal:** Every `git push` to `main` automatically scans code, builds & scans images, pushes to Docker Hub, and forces K3s on `k8s-server` to pull and deploy the new images.

- [ ] Add GitHub Repository Secrets:
  - `DOCKERHUB_USERNAME` & `DOCKERHUB_TOKEN`
  - `SONAR_HOST_URL` (`http://<MONITORING_IP>:9000`)
  - `SONAR_TOKEN` (generated from your self-hosted SonarQube server)
  - `EC2_HOST` (`k8s-server` public IP) & `EC2_SSH_KEY` (`.pem` contents)
- [ ] Create `.github/workflows/cicd.yml` with automated stages:
  1. **SonarQube SAST Scan:** Runs `sonar-scanner` against your self-hosted SonarQube instance at `SONAR_HOST_URL`.
  2. **Docker Build & Trivy Scan:** Builds `frontend` and `backend` Docker images → scans both with **Trivy** (`CRITICAL`/`HIGH`) → pushes to Docker Hub.
  3. **Auto-Deploy to K3s:** Connects to `k8s-server` via SSH, applies `k8s/*.yaml`, and runs `kubectl rollout restart deployment/backend deployment/frontend` so K3s immediately fetches the latest Docker Hub images (`imagePullPolicy: Always`) and performs a zero-downtime rolling update.

---

## Phase 6: Automated E2E Testing (Playwright)
**Goal:** Verify the newly deployed live app works end-to-end immediately after K3s finishes rolling out.

- [ ] Initialize Playwright inside `tests/` (`npm init playwright@latest`).
- [ ] Write `tests/e2e.spec.js` to test:
  - Page load & title check.
  - Create incident → reload page to prove PostgreSQL persistence.
  - Mark incident as `Resolved` → verify badge update.
  - Delete test incident to keep DB clean.
- [ ] Add the Playwright step to the end of `.github/workflows/cicd.yml` targeting `APP_URL=http://<K8S_SERVER_IP>:30080`.
- [ ] Confirm a full green end-to-end pipeline run on GitHub Actions.

---

## Phase 7: Viva Demo Prep & Cleanup
**Goal:** Prepare a clean live demo showing full automation and destroy resources afterward to avoid charges.

- [ ] Open 5 browser tabs: GitHub Actions, self-hosted SonarQube (`:9000`), live Incident Hub (`:30080`), Grafana (`:3000`), and SSH terminal to `k8s-server`.
- [ ] **Live Demo Scenario:**
  1. Edit a heading/label in `app/frontend` and `git push` → watch GitHub Actions run SonarQube → Docker build → Trivy → push → K3s auto-pull & rolling restart → Playwright pass.
  2. Refresh the app to show the live change with zero manual EC2 commands.
  3. Kill a backend pod (`kubectl delete pod -l app=backend`) → show K3s self-healing and Grafana live metrics.
- [ ] **Post-Demo Cleanup:** Run `terraform destroy -auto-approve` to stop EC2 usage when finished.