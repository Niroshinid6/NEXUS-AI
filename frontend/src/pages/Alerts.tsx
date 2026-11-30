import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Clock,
  Filter,
  Search,
  RotateCw,
  Bot,
  AlertTriangle,
  ShieldCheck
} from 'lucide-react';
import { api } from '../services/api';
import { Alert } from '../types';

export const Alerts: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const data = await api.getAlerts(statusFilter);
      setAlerts(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [statusFilter]);

  const handleUpdateStatus = async (alertId: string, newStatus: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED') => {
    try {
      await api.updateAlert(alertId, newStatus);
      await loadAlerts();
    } catch (err: any) {
      alert(`Failed to update alert: ${err.message}`);
    }
  };

  const filteredAlerts = alerts.filter((a) => {
    const matchesSearch =
      a.machine_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.alert_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Alert Operations Center</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Operational warning events triggered by anomaly threshold violations and multi-factor risk escalation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search alert, machine..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="text-xs bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-slate-700 w-56 focus:outline-none focus:ring-1 focus:ring-teal-600 shadow-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-600 shadow-sm"
          >
            <option value="ALL">All Alert Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="ACKNOWLEDGED">Acknowledged</option>
            <option value="RESOLVED">Resolved</option>
          </select>

          <button
            onClick={loadAlerts}
            className="p-2 text-slate-500 hover:text-slate-800 bg-white border border-slate-200 rounded-lg transition shadow-sm"
            title="Refresh alerts"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Alerts Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Operational Alerts ({filteredAlerts.length})
          </span>
          <span className="text-xs text-slate-400">Database persistence active</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
              <tr>
                <th className="py-3 px-4">Alert ID</th>
                <th className="py-3 px-4">Asset</th>
                <th className="py-3 px-4">Type / Description</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Risk Score</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && alerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Loading alerts...
                  </td>
                </tr>
              ) : filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No alerts found.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((a) => {
                  const isCritical = a.severity === 'Critical';
                  const isHigh = a.severity === 'High';
                  const isActive = a.status === 'ACTIVE';
                  const isAck = a.status === 'ACKNOWLEDGED';

                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4 font-mono font-medium text-slate-600">{a.id}</td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900 block">{a.machine_name || a.machine_id}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{a.machine_id}</span>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <span className="font-semibold text-slate-800 block">{a.alert_type}</span>
                        <span className="text-[11px] text-slate-500 line-clamp-1">{a.description}</span>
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
                      <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                        {a.risk_score ? a.risk_score.toFixed(1) : 'N/A'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            isActive
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : isAck
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(a.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {isActive && (
                            <button
                              onClick={() => handleUpdateStatus(a.id, 'ACKNOWLEDGED')}
                              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded text-[11px] font-semibold transition"
                            >
                              Acknowledge
                            </button>
                          )}

                          {isAck && (
                            <button
                              onClick={() => handleUpdateStatus(a.id, 'RESOLVED')}
                              className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded text-[11px] font-semibold transition"
                            >
                              Resolve
                            </button>
                          )}

                          <button
                            onClick={() => navigate(`/investigations?machine=${a.machine_id}`)}
                            className="p-1 text-slate-400 hover:text-teal-700 transition"
                            title="Investigate Asset"
                          >
                            <Bot className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
