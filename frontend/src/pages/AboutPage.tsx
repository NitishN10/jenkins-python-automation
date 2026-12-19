import { Cpu, GitBranch, Layers, Server, ShieldCheck } from "lucide-react";

const TECH_STACK = [
  { group: "Frontend", items: "React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts" },
  { group: "Backend API", items: "Python 3, FastAPI, Uvicorn, HTTPX, Pydantic Settings" },
  { group: "CI/CD Automation", items: "Jenkins LTS, Declarative Pipeline (Jenkinsfile), JUnit Plugin" },
  { group: "Python App & Testing", items: "Python 3 Calculator Package, Pytest, JUnit XML Reports" },
  { group: "Version Control", items: "Git, GitHub, GitHub Webhooks / SCM Polling" },
];

const PIPELINE_STEPS = [
  "1. Checkout — Fetches latest source from GitHub and logs branch & commit SHA.",
  "2. Environment Setup — Verifies Python 3 and provisions an isolated virtual environment.",
  "3. Dependency Installation — Installs packages defined in python-app/requirements.txt.",
  "4. Build Checks — Runs Python syntax validation (compileall) and CLI sanity checks.",
  "5. Testing — Executes Pytest across calculator & CLI tests and outputs JUnit XML.",
  "6. Report — Publishes JUnit test results, archives XML artifacts, and sets build status.",
];

export function AboutPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-800 bg-[#0f1522] p-6">
        <h1 className="text-xl font-semibold tracking-tight text-slate-100">
          Jenkins-Based Automated Build and Testing System Using Python
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          This DevOps project automates source retrieval, environment provisioning, syntax
          validation, Pytest execution, and JUnit test reporting for a Python application using
          Jenkins Declarative Pipelines, exposed securely through a FastAPI backend to a React
          developer dashboard.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#0f1522] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Cpu className="h-4 w-4 text-blue-400" />
            <h2>Technologies Used</h2>
          </div>
          <dl className="mt-4 space-y-3 text-xs">
            {TECH_STACK.map((entry) => (
              <div key={entry.group} className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
                <dt className="font-medium text-slate-200">{entry.group}</dt>
                <dd className="mt-1 text-slate-400">{entry.items}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0f1522] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Layers className="h-4 w-4 text-violet-400" />
            <h2>Project Architecture</h2>
          </div>
          <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-300">
            <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
              <div className="font-medium text-slate-100">1. Python Target Application</div>
              <p className="mt-1 text-slate-400">
                Located in <code className="text-slate-200">python-app/</code>, providing validated
                arithmetic operations and comprehensive Pytest coverage.
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
              <div className="font-medium text-slate-100">2. Jenkins Automation Controller</div>
              <p className="mt-1 text-slate-400">
                Executes the root <code className="text-slate-200">Jenkinsfile</code> pipeline on
                manual trigger or GitHub push events and stores build logs and JUnit XML results.
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
              <div className="font-medium text-slate-100">3. FastAPI Integration Layer</div>
              <p className="mt-1 text-slate-400">
                Authenticates with Jenkins via API tokens and CSRF crumbs on the server side,
                keeping credentials completely out of browser code.
              </p>
            </div>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#0f1522] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Server className="h-4 w-4 text-emerald-400" />
            <h2>How Jenkins Automation Works</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-slate-300">
            {PIPELINE_STEPS.map((step) => (
              <li key={step} className="rounded-lg border border-slate-800 bg-[#0b0f17] px-3 py-2">
                {step}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0f1522] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <GitBranch className="h-4 w-4 text-violet-400" />
            <h2>GitHub Integration &amp; Security</h2>
          </div>
          <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Jenkins pulls the project via <strong className="text-slate-100">Pipeline from SCM</strong>{" "}
              tracking the <code className="text-slate-200">main</code> branch. When commits are
              pushed to GitHub, a webhook delivers an authenticated push event to Jenkins at{" "}
              <code className="text-slate-200">/github-webhook/</code> (via a secure tunnel during
              local macOS development, or SCM polling as a local fallback).
            </p>
            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-emerald-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                All Jenkins credentials stay in backend environment variables (<code>.env</code>),
                never committed to Git or bundled into React.
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
