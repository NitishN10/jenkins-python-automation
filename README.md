# Jenkins-Based Automated Build and Testing System Using Python

A full-stack DevOps system that automates Python application validation and testing with **Jenkins LTS**, **GitHub**, **FastAPI**, and **React + TypeScript**.

---

## Project Introduction

When a developer pushes updated Python code to GitHub—or triggers a pipeline run manually from the web dashboard—Jenkins fetches the latest commit, provisions an isolated Python virtual environment, installs dependencies, performs Python syntax and CLI build checks, executes the Pytest test suite, and publishes JUnit XML reports. The React dashboard communicates exclusively with the FastAPI backend to display real build statuses, console logs, pipeline stage breakdowns, and test results.

## Project Objectives

- Automate Python build validation and Pytest execution through a 6-stage Declarative `Jenkinsfile`.
- Integrate GitHub repository push events with Jenkins via webhooks (or SCM polling fallback for local setups).
- Provide a clean, developer-focused dashboard to trigger builds manually, stream console output, inspect Pytest reports, and review build history.
- Keep all Jenkins credentials and CSRF handling securely on the FastAPI backend.

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts, React Router |
| **Backend** | Python 3, FastAPI, Uvicorn, HTTPX, Pydantic Settings |
| **CI/CD Automation** | Jenkins LTS, Declarative Pipeline (`Jenkinsfile`), JUnit Plugin, Pipeline Stage View (`wfapi`) |
| **Target Python App** | Python 3 (`calculator` package + CLI), Pytest, JUnit XML reporting |
| **Version Control** | Git, GitHub, GitHub Webhooks |

## Architecture

```
Developer / GitHub (main branch)
        │
        │  1. Git push -> Webhook (or SCM polling)
        ▼
┌───────────────────────────────┐
│        Jenkins LTS (:8080)    │
│  6-Stage Declarative Pipeline │
│  Checkout -> Env -> Deps ->   │
│  Build -> Pytest -> JUnit     │
└───────────────▲───────────────┘
                │
                │  2. Authenticated REST API + CSRF Crumb (HTTPX)
                │
┌───────────────┴───────────────┐
│     FastAPI Backend (:8000)   │
│  /api/health, /api/jenkins/*  │
│  /api/builds/*, /api/pipeline │
│  Credentials loaded from .env │
└───────────────▲───────────────┘
                │
                │  3. JSON over HTTP (Vite proxy / CORS)
                │
┌───────────────┴───────────────┐
│   React Dashboard (:5173)     │
│  Home, Build Details, About   │
└───────────────────────────────┘
```

## Folder Structure

```
Devops-mini-proj/
├── .env.example              # Backend environment template (never commit .env)
├── .gitignore
├── Jenkinsfile               # 6-stage Declarative Jenkins Pipeline
├── README.md
├── python-app/               # Target Python application & Pytest suite
│   ├── requirements.txt
│   ├── calculator/
│   │   ├── __init__.py
│   │   ├── operations.py
│   │   └── cli.py
│   └── tests/
│       ├── __init__.py
│       ├── test_operations.py
│       └── test_cli.py
├── backend/                  # FastAPI integration API
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── app/
│   │   ├── __init__.py
│   │   ├── config.py
│   │   ├── dependencies.py
│   │   ├── main.py
│   │   ├── schemas.py
│   │   ├── routers/
│   │   │   ├── builds.py
│   │   │   ├── health.py
│   │   │   ├── jenkins.py
│   │   │   └── pipeline.py
│   │   └── services/
│   │       └── jenkins_client.py
│   └── tests/
│       └── test_api.py
└── frontend/                 # React + Vite + TypeScript dashboard
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── index.css
        ├── main.tsx
        ├── api/client.ts
        ├── types/ci.ts
        ├── utils/format.ts
        ├── components/
        └── pages/
```

---

## Installation & Setup (macOS)

### 1. Python Application Setup

```bash
cd python-app
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Run CLI smoke check
python3 -m calculator.cli add 12 8

# Run Pytest with JUnit XML output
pytest -v --junitxml=reports/junit-results.xml
```

### 2. Backend Setup (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Run backend unit/API tests
pytest -v
```

Copy `.env.example` to `.env` in the repository root (or inside `backend/.env`) and fill in your real Jenkins credentials:

```bash
cp .env.example .env
```

### 3. Frontend Setup (React + Vite)

```bash
cd frontend
npm install
npm run build
```

### 4. Jenkins Installation (macOS via Homebrew)

```bash
brew install jenkins-lts
brew services start jenkins-lts
```

1. Open `http://localhost:8080` in your browser.
2. Retrieve the initial unlock password:
   ```bash
   cat ~/.jenkins/secrets/initialAdminPassword
   ```
3. Install **Suggested Plugins** (includes Git, Pipeline, JUnit, GitHub, and Pipeline Stage View).
4. Create your admin user—do **not** disable authentication.
5. Generate an API Token: click your username (top right) → **Security** → **API Tokens** → **Add new Token**, then copy it into `JENKINS_API_TOKEN` in `.env`.

---

## GitHub Repository Connection & Jenkins Pipeline Configuration

1. **Push this repository to GitHub** on the `main` branch:
   ```bash
   git add .
   git commit -m "Initial Jenkins Python CI/CD project"
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. **Create the Jenkins Pipeline Job**:
   - In Jenkins, click **New Item** → name it `python-ci-pipeline` (matching `JENKINS_JOB_NAME` in `.env`) → select **Pipeline** → **OK**.
   - Under **Pipeline**:
     - **Definition**: `Pipeline script from SCM`
     - **SCM**: `Git`
     - **Repository URL**: `https://github.com/<your-username>/<your-repo>.git`
     - **Branch Specifier**: `*/main`
     - **Script Path**: `Jenkinsfile`
   - Click **Save**.

---

## Webhook Configuration (Automatic Builds on Push)

Because GitHub cannot reach `http://localhost:8080` directly, choose one of the two supported local approaches:

### Option A: GitHub Webhook via Secure Tunnel (Recommended for Live Demo)

1. Expose **only** the local Jenkins port over HTTPS using a tunnel tool such as `cloudflared` or `ngrok`:
   ```bash
   # Example with cloudflared
   cloudflared tunnel --url http://localhost:8080
   # Or with ngrok
   ngrok http 8080
   ```
2. In your Jenkins job configuration (`python-ci-pipeline` → **Configure** → **Triggers**), enable:
   - **GitHub hook trigger for GITScm polling**
3. In your GitHub repository → **Settings** → **Webhooks** → **Add webhook**:
   - **Payload URL**: `https://<your-tunnel-domain>/github-webhook/`
   - **Content type**: `application/json`
   - **Which events**: `Just the push event`
4. Keep Jenkins authentication enabled—`/github-webhook/` accepts signed/verified GitHub push notifications without exposing admin credentials.

### Option B: Jenkins SCM Polling Fallback (No Tunnel Required)

If webhook forwarding is unavailable on your network:
1. In Jenkins job configuration → **Triggers**, enable **Poll SCM**.
2. Set schedule to `* * * * *` (checks GitHub every minute for new commits on `main`).
3. Jenkins will automatically launch a build whenever a new commit is pushed to `main`.

---

## Environment Variables

Configured in `.env` (backend only; never exposed to React or committed to Git):

| Variable | Description | Example |
| --- | --- | --- |
| `JENKINS_URL` | Base URL of your Jenkins instance | `http://localhost:8080` |
| `JENKINS_USER` | Jenkins username for API Basic Auth | `nitish` |
| `JENKINS_API_TOKEN` | Jenkins user API token | `(generated in Jenkins UI)` |
| `JENKINS_JOB_NAME` | Name of the Jenkins Pipeline job | `python-ci-pipeline` |
| `GITHUB_REPO_URL` | GitHub repository URL shown for context | `https://github.com/user/repo` |
| `CORS_ORIGINS` | Allowed frontend origins | `http://localhost:5173` |
| `REQUEST_TIMEOUT_SECONDS` | HTTPX request timeout to Jenkins | `10.0` |

---

## How to Run the Project

Start the three local components in separate terminals:

1. **Jenkins LTS**:
   ```bash
   brew services start jenkins-lts
   ```
2. **FastAPI Backend** (`http://localhost:8000`):
   ```bash
   cd backend
   .venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
3. **React Frontend** (`http://localhost:5173`):
   ```bash
   cd frontend
   npm run dev
   ```

Open `http://localhost:5173` in your browser.

---

## How to Trigger Manual Builds

1. Open `http://localhost:5173` and verify **Jenkins: Connected**.
2. Click the **Run Build** quick action card.
3. Confirm the action in the confirmation modal.
4. The dashboard displays the newly queued/created build number, automatically polls status while running, and shows `Manual` as the trigger source.

## How to Demonstrate Automatic Builds

1. Make a small change in `python-app/calculator/` or `python-app/tests/`.
2. Commit and push to GitHub (`git push origin main`).
3. GitHub notifies Jenkins via `/github-webhook/` (or Poll SCM picks up the commit).
4. Refresh or watch the dashboard: the new build appears automatically with **Trigger: GitHub Push**, the branch name (`main`), commit SHA, 6-stage pipeline progress, live console logs, and updated Pytest JUnit results.

---

## Troubleshooting

- **"Jenkins is currently disconnected. Start Jenkins and check your connection settings."**
  - Verify Jenkins is running (`brew services list` or `lsof -i :8080`).
  - Confirm `JENKINS_URL` in `.env` matches `http://localhost:8080`.
- **HTTP 401 / Authentication Rejected**
  - Re-generate your Jenkins API token in Jenkins UI and update `JENKINS_USER` and `JENKINS_API_TOKEN` in `.env`, then restart Uvicorn.
- **Job Not Found (404)**
  - Ensure the Jenkins Pipeline job name matches `JENKINS_JOB_NAME` in `.env` (`python-ci-pipeline`).
- **Stage Breakdown Shows Pending / Unavailable**
  - Ensure the **Pipeline: Stage View** plugin (`pipeline-stage-view`) is installed in Jenkins so `/wfapi/describe` is active.
- **No Test Results Displayed**
  - Verify Stage 5 (`Testing`) ran `pytest --junitxml=reports/junit-results.xml` and Stage 6 (`Report`) published `python-app/reports/junit-results.xml` via `junit`.
