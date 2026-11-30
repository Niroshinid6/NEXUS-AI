import React from 'react';
import { Bell, Activity, Database, CheckCircle2, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';

interface TopHeaderProps {
  collapsed: boolean;
  activeAlertsCount?: number;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  collapsed,
  activeAlertsCount = 0,
  onRefresh,
  isRefreshing = false
}) => {
  return (
    <header
      className={`fixed top-0 right-0 h-16 bg-white border-b border-slate-200 z-20 flex items-center justify-between px-6 transition-all duration-300 ${
        collapsed ? 'left-20' : 'left-64'
      }`}
    >
      {/* Left: Operational Mode and Tagline */}
      <div className="flex items-center gap-4">
        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
          <Activity className="w-3.5 h-3.5 text-teal-600 animate-pulse" />
          <span>Operational Mode: Multi-Agent Coordinated Intelligence</span>
        </div>
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-500">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
          <span>Decision Support System</span>
        </div>
      </div>

      {/* Right: Telemetry status, alerts, health status */}
      <div className="flex items-center gap-3">
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
            title="Refresh telemetry and metrics"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-teal-600' : ''}`} />
          </button>
        )}

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-100 border border-slate-200 text-xs text-slate-700">
          <Database className="w-3.5 h-3.5 text-slate-500" />
          <span className="font-medium">Active Telemetry: Live Synthetic Stream</span>
        </div>

        <Link
          to="/alerts"
          className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
          title="Alerts"
        >
          <Bell className="w-4 h-4" />
          {activeAlertsCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-rose-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center">
              {activeAlertsCount}
            </span>
          )}
        </Link>

        <div className="flex items-center gap-2 pl-3 border-l border-slate-200">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Core Healthy</span>
          </div>
        </div>
      </div>
    </header>
  );
};
