import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cpu,
  Activity,
  Bot,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  RotateCw,
  Search,
  Filter
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { api } from '../services/api';
import { Machine } from '../types';

export const MachineMonitor: React.FC = () => {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [machineDetail, setMachineDetail] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const navigate = useNavigate();

  const loadMachines = async () => {
    try {
      setLoading(true);
      const data = await api.getMachines();
      setMachines(data);
      if (data.length > 0 && !selectedMachineId) {
        setSelectedMachineId(data[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadDetail = async (mId: string) => {
    try {
      setDetailLoading(true);
      const data = await api.getMachineDetail(mId);
      setMachineDetail(data);
    } catch (err) {
      console.error(err);
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    loadMachines();
  }, []);

  useEffect(() => {
    if (selectedMachineId) {
      loadDetail(selectedMachineId);
    }
  }, [selectedMachineId]);

  const handleLaunchInvestigation = async (mId: string) => {
    try {
      const res = await api.triggerInvestigation({
        machine_id: mId,
        trigger_mode: 'MANUAL'
      });
      navigate(`/investigations?id=${res.investigation_id}`);
    } catch (err: any) {
      alert(`Could not trigger investigation: ${err.message}`);
    }
  };

  const filteredMachines = machines.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.machine_type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || m.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Industrial Machine Monitoring</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Continuous operational telemetry, multi-sensor baselines, and condition-based status.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search machine or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="text-xs bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-slate-700 w-56 focus:outline-none focus:ring-1 focus:ring-teal-600"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-600"
          >
            <option value="ALL">All Statuses</option>
            <option value="NORMAL">Normal</option>
            <option value="WARNING">Warning</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Machine Selection Table / List */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[750px]">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Assets ({filteredMachines.length})
            </span>
            <button
              onClick={loadMachines}
              className="p-1 text-slate-500 hover:text-slate-800 transition"
              title="Refresh"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredMachines.map((m) => {
              const isSelected = m.id === selectedMachineId;
              const isCritical = m.status === 'CRITICAL' || m.last_risk_score >= 80;
              const isWarning = m.status === 'WARNING' || (m.last_risk_score >= 50 && m.last_risk_score < 80);

              return (
                <div
                  key={m.id}
                  onClick={() => setSelectedMachineId(m.id)}
                  className={`p-4 cursor-pointer transition ${
                    isSelected
                      ? 'bg-teal-50/60 border-l-4 border-teal-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono font-bold text-slate-600">{m.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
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

                  <div className="font-semibold text-sm text-slate-900 truncate">{m.name}</div>
                  <div className="text-xs text-slate-500 mb-2">{m.machine_type} &bull; {m.location}</div>

                  <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-200/60">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Temp</span>
                      <span className="font-medium text-slate-700">{m.current_temp || m.baseline_temp} °C</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Vibration</span>
                      <span className="font-medium text-slate-700">{m.current_vibration || m.baseline_vibration} mm/s</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Power</span>
                      <span className="font-medium text-slate-700">{m.current_power || m.baseline_power} kW</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Machine Deep-Dive Detail View */}
        <div className="lg:col-span-2 space-y-6">
          {detailLoading && !machineDetail ? (
            <div className="bg-white p-12 rounded-xl border border-slate-200 shadow-sm flex items-center justify-center min-h-[400px]">
              <div className="flex items-center gap-2 text-slate-500 text-sm">
                <Activity className="w-5 h-5 animate-spin text-teal-600" />
                <span>Loading telemetry deep dive...</span>
              </div>
            </div>
          ) : machineDetail ? (
            <>
              {/* Machine Header Card */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-xs font-semibold">
                        {machineDetail.machine.id}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 text-xs font-medium">
                        {machineDetail.machine.criticality} Criticality
                      </span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">{machineDetail.machine.name}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {machineDetail.machine.machine_type} &bull; {machineDetail.machine.location}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleLaunchInvestigation(machineDetail.machine.id)}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm transition"
                    >
                      <Bot className="w-4 h-4" />
                      <span>Launch AI Investigation</span>
                    </button>
                  </div>
                </div>

                {/* Baselines vs Current Readings Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-xs">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-slate-400 block text-[11px]">Temperature</span>
                    <span className="text-base font-bold text-slate-900">
                      {machineDetail.latest_reading?.temperature || machineDetail.machine.baseline_temp} °C
                    </span>
                    <span className="block text-[10px] text-slate-500 mt-0.5">
                      Baseline: {machineDetail.machine.baseline_temp} °C
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-slate-400 block text-[11px]">Vibration RMS</span>
                    <span className="text-base font-bold text-slate-900">
                      {machineDetail.latest_reading?.vibration || machineDetail.machine.baseline_vibration} mm/s
                    </span>
                    <span className="block text-[10px] text-slate-500 mt-0.5">
                      Baseline: {machineDetail.machine.baseline_vibration} mm/s
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-slate-400 block text-[11px]">Active Power</span>
                    <span className="text-base font-bold text-slate-900">
                      {machineDetail.latest_reading?.power_kw || machineDetail.machine.baseline_power} kW
                    </span>
                    <span className="block text-[10px] text-slate-500 mt-0.5">
                      Baseline: {machineDetail.machine.baseline_power} kW
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-slate-400 block text-[11px]">Rotational Speed</span>
                    <span className="text-base font-bold text-slate-900">
                      {machineDetail.latest_reading?.rpm || machineDetail.machine.baseline_rpm} RPM
                    </span>
                    <span className="block text-[10px] text-slate-500 mt-0.5">
                      Baseline: {machineDetail.machine.baseline_rpm} RPM
                    </span>
                  </div>
                </div>
              </div>

              {/* Time-Series Charts for Selected Machine */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Telemetry History (Sequential Records)</h3>
                  <p className="text-xs text-slate-500">Multivariate sensor telemetry timeline from dataset storage</p>
                </div>

                {/* Temp & Vibration Chart */}
                <div className="h-64">
                  <span className="text-xs font-medium text-slate-700 block mb-2">Temperature (°C) & Vibration (mm/s RMS)</span>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={machineDetail.readings_chart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="timestamp" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis yAxisId="left" stroke="#0284c7" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                      <YAxis yAxisId="right" orientation="right" stroke="#e11d48" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                      <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line yAxisId="left" type="monotone" dataKey="temperature" name="Temp (°C)" stroke="#0284c7" strokeWidth={2} dot={false} />
                      <Line yAxisId="right" type="monotone" dataKey="vibration" name="Vibration (mm/s)" stroke="#e11d48" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Power & RPM Chart */}
                <div className="h-64 pt-6 border-t border-slate-100">
                  <span className="text-xs font-medium text-slate-700 block mb-2">Active Power (kW) & Rotational Speed (RPM)</span>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={machineDetail.readings_chart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="timestamp" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis yAxisId="pwr" stroke="#0d9488" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                      <YAxis yAxisId="rpm" orientation="right" stroke="#7c3aed" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                      <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line yAxisId="pwr" type="monotone" dataKey="power_kw" name="Power (kW)" stroke="#0d9488" strokeWidth={2} dot={false} />
                      <Line yAxisId="rpm" type="monotone" dataKey="rpm" name="Speed (RPM)" stroke="#7c3aed" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Machine Recent Anomalies & Investigations */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">Anomaly Events History</h3>
                  <div className="space-y-2">
                    {machineDetail.anomalies.length === 0 ? (
                      <p className="text-xs text-slate-400">No anomaly events recorded for this machine.</p>
                    ) : (
                      machineDetail.anomalies.map((a: any) => (
                        <div key={a.id} className="p-2.5 rounded bg-slate-50 border border-slate-100 text-xs flex justify-between items-center">
                          <div>
                            <span className="font-semibold text-slate-800">{a.anomaly_type}</span>
                            <span className="text-[10px] text-slate-400 block">{a.timestamp}</span>
                          </div>
                          <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-rose-50 text-rose-700">
                            Score: {a.anomaly_score}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">AI Investigations Conducted</h3>
                  <div className="space-y-2">
                    {machineDetail.investigations.length === 0 ? (
                      <p className="text-xs text-slate-400">No investigations conducted yet.</p>
                    ) : (
                      machineDetail.investigations.map((inv: any) => (
                        <div
                          key={inv.id}
                          onClick={() => navigate(`/investigations?id=${inv.id}`)}
                          className="p-2.5 rounded bg-slate-50 hover:bg-teal-50/60 border border-slate-100 cursor-pointer transition text-xs"
                        >
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-semibold text-teal-800">{inv.id}</span>
                            <span className="text-[10px] text-slate-400">{inv.created_at}</span>
                          </div>
                          <p className="text-slate-600 text-[11px] line-clamp-1">{inv.summary}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-slate-400 text-sm bg-white rounded-xl border border-slate-200">
              Select a machine from the left pane to view detailed telemetry.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
