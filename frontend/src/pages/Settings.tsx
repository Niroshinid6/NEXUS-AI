import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Shield,
  Activity,
  Database,
  ExternalLink,
  Cpu,
  Info,
  CheckCircle2,
  Terminal
} from 'lucide-react';
import { api } from '../services/api';

export const Settings: React.FC = () => {
  const [health, setHealth] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getHealth()
      .then(setHealth)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="pb-2 border-b border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Settings & Architecture Configuration</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Operational engine parameters, multi-agent configuration, and hackathon prototype telemetry status.
        </p>
      </div>

      {/* System Status & Processing Mode Card */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Activity className="w-5 h-5 text-teal-600" />
          <h2 className="text-base font-bold text-slate-900">Current Operational Engine Status</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-slate-50 rounded-lg">
            <span className="text-slate-400 block text-[10px] font-medium">Processing Engine</span>
            <span className="text-sm font-bold text-slate-900 block mt-0.5">
              Deterministic Verification Engine
            </span>
            <span className="text-[11px] text-teal-700 block mt-1">Rule-Based & Statistical Grounding</span>
          </div>

          <div className="p-4 bg-slate-50 rounded-lg">
            <span className="text-slate-400 block text-[10px] font-medium">LLM Augmentation Mode</span>
            <span className="text-sm font-bold text-slate-800 block mt-0.5">
              Local Grounded Fallback (Active)
            </span>
            <span className="text-[11px] text-slate-500 block mt-1">Runs 100% locally without paid API key</span>
          </div>

          <div className="p-4 bg-slate-50 rounded-lg">
            <span className="text-slate-400 block text-[10px] font-medium">Database Persistence</span>
            <span className="text-sm font-bold text-emerald-700 block mt-0.5">
              SQLite (SQLAlchemy ORM)
            </span>
            <span className="text-[11px] text-slate-500 block mt-1">Migratable to PostgreSQL</span>
          </div>
        </div>

        {health && (
          <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg flex items-center justify-between text-xs text-teal-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-600" />
              <span>Service Version: <strong>{health.version}</strong> &bull; Total Telemetry Records: <strong>{health.active_dataset_records}</strong></span>
            </div>
            <a
              href="/docs"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-teal-800 hover:text-teal-900 flex items-center gap-1 underline"
            >
              Open FastAPI Swagger Docs <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>

      {/* Industrial Safety & Decision Support Boundaries */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Shield className="w-5 h-5 text-amber-600" />
          <h2 className="text-base font-bold text-slate-900">Industrial Safety & Decision Support Guardrails</h2>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          NEXUS AI is architected strictly as an <strong>industrial decision-support system</strong>.
          Under no circumstances does this software execute automated machine control or bypass human approval.
        </p>

        <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
          <li>Never directly actuates physical PLC outputs, variable frequency drives, or hydraulic valves.</li>
          <li>Every recommendation is classified by responsible operational role and requires supervisor authorization.</li>
          <li>Lockout/Tagout (LOTO) protocols are embedded into all maintenance verification workflows.</li>
          <li>All sensor evidence is factually verified against historical baselines before hypothesis generation.</li>
        </ul>
      </div>

      {/* Hackathon Project Identity */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <h2 className="text-base font-bold text-slate-900">BUILD 2036 Hackathon Identity</h2>
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div className="p-3 bg-slate-50 rounded-lg">
            <span className="text-slate-400 block text-[10px]">Track</span>
            <span className="font-semibold text-slate-900">Applied AI & Agentic Intelligence</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg">
            <span className="text-slate-400 block text-[10px]">Tagline</span>
            <span className="font-semibold text-slate-900">"Detect. Investigate. Prioritize. Recommend."</span>
          </div>
        </div>
      </div>
    </div>
  );
};
