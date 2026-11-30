import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Bot,
  Filter,
  CheckCircle,
  Clock,
  ArrowRight,
  TrendingUp,
  Cpu,
  RotateCw
} from 'lucide-react';
import { api } from '../services/api';
import { AnomalyEvent, Machine } from '../types';

export const AnomalyDetection: React.FC = () => {
  const [anomalies, setAnomalies] = useState<AnomalyEvent[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSeverity, setSelectedSeverity] = useState('ALL');
  const [selectedMachine, setSelectedMachine] = useState('ALL');
  const [selectedAnomaly, setSelectedAnomaly] = useState<AnomalyEvent | null>(null);
  const [isInvestigating, setIsInvestigating] = useState(false);
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      const [anoData, mchData] = await Promise.all([
        api.getAnomalies({ severity: selectedSeverity, machine_id: selectedMachine }),
        api.getMachines()
      ]);
      setAnomalies(anoData);
      setMachines(mchData);
      if (anoData.length > 0 && !selectedAnomaly) {
        setSelectedAnomaly(anoData[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedSeverity, selectedMachine]);

  const handleLaunchInvestigation = async (anomaly: AnomalyEvent) => {
    try {
      setIsInvestigating(true);
      const res = await api.triggerInvestigation({
        machine_id: anomaly.machine_id,
        trigger_mode: 'ANOMALY_TRIGGER'
      });
      navigate(`/investigations?id=${res.investigation_id}`);
    } catch (err: any) {
      alert(`Investigation failed: ${err.message}`);
    } finally {
      setIsInvestigating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Machine Learning Anomaly Detection</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Isolation Forest pipeline identifying abnormal operational patterns, sensor drift, and electrical anomalies.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg shadow-sm text-xs text-slate-600">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-medium">Filter:</span>
          </div>

          <select
            value={selectedMachine}
            onChange={(e) => setSelectedMachine(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-600"
          >
            <option value="ALL">All Machines</option>
            {machines.map((m) => (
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

          <button
            onClick={loadData}
            className="p-2 text-slate-500 hover:text-slate-800 bg-white border border-slate-200 rounded-lg transition"
            title="Refresh anomalies"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Anomaly Event List */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Detected Events ({anomalies.length})
            </span>
            <span className="text-xs text-slate-400">Model: Scikit-learn Isolation Forest</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-3 px-4">Asset</th>
                  <th className="py-3 px-4">Pattern / Classification</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {anomalies.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No anomaly events match the selected filters.
                    </td>
                  </tr>
                ) : (
                  anomalies.map((a) => {
                    const isSelected = selectedAnomaly?.id === a.id;
                    const isCritical = a.severity === 'Critical';
                    const isHigh = a.severity === 'High';

                    return (
                      <tr
                        key={a.id}
                        onClick={() => setSelectedAnomaly(a)}
                        className={`cursor-pointer transition ${
                          isSelected ? 'bg-teal-50/70 font-medium' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-900 block">{a.machine_name || a.machine_id}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{a.machine_id}</span>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-800">
                          {a.anomaly_type}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isCritical
                                ? 'bg-rose-100 text-rose-700'
                                : isHigh
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {a.severity}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold text-teal-800">
                          {a.anomaly_score.toFixed(3)}
                        </td>
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                          {new Date(a.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLaunchInvestigation(a);
                            }}
                            className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded text-[11px] font-semibold transition inline-flex items-center gap-1 shadow-sm"
                          >
                            <Bot className="w-3 h-3" />
                            <span>Investigate</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Anomaly Evidence Drawer */}
        <div className="lg:col-span-1">
          {selectedAnomaly ? (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <div className="pb-3 border-b border-slate-200">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Event Diagnostics</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">{selectedAnomaly.anomaly_type}</h3>
                <span className="text-xs text-slate-500">{selectedAnomaly.machine_name} ({selectedAnomaly.machine_id})</span>
              </div>

              {/* Anomaly Metrics */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block text-[10px]">Anomaly Score</span>
                  <span className="text-base font-bold text-teal-800 font-mono">{selectedAnomaly.anomaly_score}</span>
                  <span className="text-[10px] text-slate-500 block">Calibrated [0.0 - 1.0]</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block text-[10px]">Severity Level</span>
                  <span className={`text-base font-bold ${
                    selectedAnomaly.severity === 'Critical' ? 'text-rose-600' : 'text-amber-600'
                  }`}>
                    {selectedAnomaly.severity}
                  </span>
                  <span className="text-[10px] text-slate-500 block">Decision support</span>
                </div>
              </div>

              {/* Observed Readings */}
              {selectedAnomaly.observed_readings && (
                <div className="pt-2">
                  <span className="text-xs font-semibold text-slate-700 block mb-2">Observed Sensor Readings</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {Object.entries(selectedAnomaly.observed_readings).map(([k, v]) => (
                      <div key={k} className="p-2 bg-slate-50 rounded border border-slate-100">
                        <span className="text-[10px] text-slate-400 block capitalize">{k.replace('_', ' ')}</span>
                        <span className="font-semibold text-slate-800">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Supporting Evidence Breakdown */}
              {selectedAnomaly.supporting_evidence && (
                <div className="pt-2">
                  <span className="text-xs font-semibold text-slate-700 block mb-2">Deviation Evidence</span>
                  <div className="space-y-1.5 text-xs">
                    {Object.entries(selectedAnomaly.supporting_evidence).map(([k, v]) => (
                      <div key={k} className="flex justify-between items-center py-1 border-b border-slate-100">
                        <span className="text-slate-500 capitalize">{k.replace('_', ' ')}:</span>
                        <span className="font-mono font-medium text-slate-800">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Launch Investigation Action */}
              <div className="pt-4 border-t border-slate-200">
                <button
                  onClick={() => handleLaunchInvestigation(selectedAnomaly)}
                  disabled={isInvestigating}
                  className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition"
                >
                  <Bot className="w-4 h-4" />
                  <span>{isInvestigating ? 'Coordinating Agents...' : 'Run Full Multi-Agent Investigation'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm text-center text-xs text-slate-400">
              Select an anomaly event to inspect diagnostic telemetry.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
