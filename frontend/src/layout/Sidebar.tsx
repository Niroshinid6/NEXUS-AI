import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Cpu,
  ShieldAlert,
  Bot,
  ClipboardCheck,
  BarChart3,
  Bell,
  FileText,
  Database,
  Sliders,
  ChevronLeft,
  ChevronRight,
  Zap
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (val: boolean) => void;
  activeAlertsCount?: number;
}

const NAV_ITEMS = [
  { name: 'Overview', path: '/', icon: LayoutDashboard },
  { name: 'Machine Monitor', path: '/machines', icon: Cpu },
  { name: 'Anomaly Detection', path: '/anomalies', icon: ShieldAlert },
  { name: 'AI Investigation', path: '/investigations', icon: Bot },
  { name: 'Recommendations', path: '/recommendations', icon: ClipboardCheck },
  { name: 'Analytics & Benchmark', path: '/analytics', icon: BarChart3 },
  { name: 'Alerts', path: '/alerts', icon: Bell, badge: true },
  { name: 'Reports', path: '/reports', icon: FileText },
  { name: 'Dataset & Simulation', path: '/simulation', icon: Database },
  { name: 'Settings', path: '/settings', icon: Sliders },
];

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, setCollapsed, activeAlertsCount = 0 }) => {
  return (
    <aside
      className={`fixed top-0 left-0 h-screen bg-slate-50 border-r border-slate-200 flex flex-col z-30 transition-all duration-300 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center px-4 border-b border-slate-200 bg-white">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-lg bg-teal-600 flex items-center justify-center text-white font-bold shrink-0 shadow-sm">
            <Zap className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-slate-900 tracking-tight text-lg">NEXUS AI</span>
              <span className="text-[10px] text-teal-700 font-medium uppercase tracking-wider">Industrial Operations</span>
            </div>
          )}
        </div>
      </div>

      {/* Nav List */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors duration-150 relative ${
                  isActive
                    ? 'bg-teal-50 text-teal-800 font-semibold border-l-4 border-teal-600 shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                }`
              }
              title={collapsed ? item.name : undefined}
            >
              <Icon className="w-5 h-5 shrink-0" />
              {!collapsed && (
                <span className="truncate flex-1">{item.name}</span>
              )}
              {!collapsed && item.badge && activeAlertsCount > 0 && (
                <span className="px-1.5 py-0.5 text-xs font-semibold bg-rose-100 text-rose-700 rounded-full">
                  {activeAlertsCount}
                </span>
              )}
              {collapsed && item.badge && activeAlertsCount > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500" />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Footer / Collapse toggle */}
      <div className="p-3 border-t border-slate-200 bg-white flex items-center justify-between">
        {!collapsed && (
          <div className="text-xs text-slate-500 truncate">
            <span>BUILD 2036 Prototype</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition"
          title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </button>
      </div>
    </aside>
  );
};
