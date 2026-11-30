import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Cpu,
  AlertTriangle,
  Zap,
  TrendingUp,
  ShieldCheck,
  Activity,
  ArrowRight,
  Filter,
  Bot,
  Clock,
  Sparkles
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { api } from '../services/api';
import { DashboardSummary } from '../types';

export const Overview: React.FC = () => {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedMachine, setSelectedMachine] = useState('ALL');
  const [selectedSeverity, setSelectedSeverity] = useState('ALL');
  const [selectedType, setSelectedType] = useState('ALL');

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const summary = await api.getDashboardSummary({
        machine_id: selectedMachine,
        severity: selectedSeverity,
        anomaly_type: selectedType
      });
      setData(summary);
    } catch (err: any) {
      setError(err.message || 'Error loading dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedMachine, selectedSeverity, selectedType]);

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Activity className="w-8 h-8 text-teal-600 animate-spin" />
          <p className="text-sm font-medium text-slate-600">Aggregating industrial operational telemetry...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-800">
        <h3 className="font-semibold text-lg mb-1">Failed to connect to backend telemetry</h3>
        <p className="text-sm mb-4">{error || 'Unknown error'}</p>
        <button
          onClick={loadData}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm font-medium transition"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const { metrics, energy_trend, machine_health, recent_alerts, recent_investigations, recommended_actions } = data;

  return (
    <div className="space-y-6">
      {/* Top Banner / Headline */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Operations Intelligence Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time machine health, multivariate anomaly diagnostics, and autonomous agent findings.
          </p>
        </div>
        
        {/* Filter controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg shadow-sm text-xs text-slate-600">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-medium">Filter by:</span>
          </div>

          <select
            value={selectedMachine}
            onChange={(e) => setSelectedMachine(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-600"
          >
            <option value="ALL">All Monitored Machines</option>
            {machine_health.map((m) => (
              <option key={m.id} value={m.id}>{m.name} ({m.id})</option>
            ))}
          </select>

          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-600"
          >
            <option value="ALL">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Moderate">Moderate</option>
            <option value="Low">Low</option>
          </select>

          {(selectedMachine !== 'ALL' || selectedSeverity !== 'ALL') && (
            <button
              onClick={() => { setSelectedMachine('ALL'); setSelectedSeverity('ALL'); }}
              className="text-xs text-teal-700 hover:text-teal-900 font-semibold px-2"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 6 Key Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Total Machines */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Monitored Assets</span>
            <Cpu className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{metrics.total_machines}</div>
          <div className="text-[11px] text-slate-500 mt-1">All telemetry active</div>
        </div>

        {/* Normal Machines */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-emerald-600 mb-2">
            <span className="text-xs font-medium">Nominal State</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-700">{metrics.normal_machines}</div>
          <div className="text-[11px] text-slate-500 mt-1">Operating in baseline corridor</div>
        </div>

        {/* Anomaly Machines */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-amber-600 mb-2">
            <span className="text-xs font-medium">Flagged Anomalies</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-700">{metrics.anomaly_machines}</div>
          <div className="text-[11px] text-slate-500 mt-1">Require inspection/review</div>
        </div>

        {/* Critical Alerts */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-rose-600 mb-2">
            <span className="text-xs font-medium">Critical Alerts</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-rose-700">{metrics.critical_risk_alerts}</div>
          <div className="text-[11px] text-slate-500 mt-1">Risk score &ge; 60 pts</div>
        </div>

        {/* Avg Anomaly Score */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-teal-600 mb-2">
            <span className="text-xs font-medium">Avg Anomaly Score</span>
            <TrendingUp className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-2xl font-bold text-teal-800">{metrics.avg_anomaly_score.toFixed(3)}</div>
          <div className="text-[11px] text-slate-500 mt-1">Isolation forest metric</div>
        </div>

        {/* Energy Consumption */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Mean Active Power</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{metrics.avg_power_kw} <span className="text-xs font-normal text-slate-500">kW</span></div>
          <div className="text-[11px] text-slate-500 mt-1">{metrics.total_energy_kwh.toLocaleString()} kWh recorded</div>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Telemetry & Power Consumption Trend */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Active Power Consumption Trend (kW)</h2>
              <p className="text-xs text-slate-500">Sequential telemetry readings showing machine electrical load</p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] font-medium text-slate-600">
              Live Stream
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={energy_trend}>
                <defs>
                  <linearGradient id="colorPower" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="timestamp" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="power_kw" name="Power (kW)" stroke="#0d9488" strokeWidth={2} fillOpacity={1} fill="url(#colorPower)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Temperature & Vibration Correlation Chart */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Thermal & Vibration Trajectory</h2>
              <p className="text-xs text-slate-500">Core temperature (°C) vs mechanical vibration (mm/s RMS)</p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 text-[11px] font-medium">
              Multivariate
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={energy_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="timestamp" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis yAxisId="left" stroke="#0284c7" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                <YAxis yAxisId="right" orientation="right" stroke="#e11d48" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Line yAxisId="left" type="monotone" dataKey="temperature" name="Temperature (°C)" stroke="#0284c7" strokeWidth={2} dot={false} />
                <Line yAxisId="right" type="monotone" dataKey="vibration" name="Vibration (mm/s)" stroke="#e11d48" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Machine Health Grid */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Monitored Assets Health Status</h2>
            <p className="text-xs text-slate-500">Real-time parameters against calibrated baselines</p>
          </div>
          <Link
            to="/machines"
            className="text-xs font-semibold text-teal-700 hover:text-teal-900 flex items-center gap-1"
          >
            Detailed Monitor <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {machine_health.map((m) => {
            const isCritical = m.status === 'CRITICAL' || m.risk_score >= 80;
            const isWarning = m.status === 'WARNING' || (m.risk_score >= 50 && m.risk_score < 80);
            
            return (
              <Link
                key={m.id}
                to={`/machines/${m.id}`}
                className="p-4 rounded-lg border border-slate-200 hover:border-teal-500 hover:shadow-md transition bg-slate-50/50 block group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{m.id}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isCritical
                        ? 'bg-rose-100 text-rose-700'
                        : isWarning
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {m.status}
                  </span>
                </div>

                <div className="font-semibold text-sm text-slate-900 truncate group-hover:text-teal-700 transition">
                  {m.name}
                </div>
                <div className="text-xs text-slate-500 mb-3">{m.machine_type}</div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-200/80">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Temp</span>
                    <span className="font-medium text-slate-800">{m.temperature} °C</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Vibration</span>
                    <span className="font-medium text-slate-800">{m.vibration} mm/s</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Power</span>
                    <span className="font-medium text-slate-800">{m.power_kw} kW</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Risk Score</span>
                    <span className={`font-semibold ${isCritical ? 'text-rose-600' : isWarning ? 'text-amber-600' : 'text-slate-700'}`}>
                      {m.risk_score}/100
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Bottom Section: Recent AI Investigations & Action Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent AI Investigations */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-teal-50 text-teal-700">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Recent Multi-Agent Investigations</h2>
                  <p className="text-xs text-slate-500">Autonomous 5-agent root-cause diagnoses</p>
                </div>
              </div>
              <Link to="/investigations" className="text-xs font-semibold text-teal-700 hover:text-teal-900 flex items-center gap-1">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {recent_investigations.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-lg">
                  No investigations triggered yet. Launch an investigation from Machine Monitor or Simulation.
                </div>
              ) : (
                recent_investigations.map((inv) => (
                  <Link
                    key={inv.id}
                    to={`/investigations?id=${inv.id}`}
                    className="p-3 rounded-lg border border-slate-100 hover:border-slate-300 hover:bg-slate-50 transition block"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-800">{inv.machine_id}</span>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {inv.created_at} ({inv.execution_duration_ms}ms)
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">{inv.summary}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 text-[10px] font-medium flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5" />
                        {inv.processing_mode}
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Recommended Actions */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Prioritized Action Recommendations</h2>
                <p className="text-xs text-slate-500">Generated by Action Planning Agent for human review</p>
              </div>
              <Link to="/recommendations" className="text-xs font-semibold text-teal-700 hover:text-teal-900 flex items-center gap-1">
                Review <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {recommended_actions.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-lg">
                  No pending recommendations.
                </div>
              ) : (
                recommended_actions.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3 rounded-lg border border-slate-100 hover:bg-slate-50/70 transition flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            rec.priority.includes('P1')
                              ? 'bg-rose-100 text-rose-700'
                              : rec.priority.includes('P2')
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {rec.priority}
                        </span>
                        <span className="text-xs font-medium text-slate-500">{rec.machine_id}</span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900">{rec.action_title}</div>
                      <p className="text-[11px] text-slate-600">{rec.reason}</p>
                    </div>

                    <span
                      className={`px-2 py-1 rounded text-[10px] font-medium shrink-0 ${
                        rec.status === 'Approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : rec.status === 'Pending review'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
