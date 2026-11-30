import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';
import { api } from '../services/api';

export const Layout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [activeAlertsCount, setActiveAlertsCount] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const location = useLocation();

  const loadAlertsCount = async () => {
    try {
      const alerts = await api.getAlerts('ACTIVE');
      setActiveAlertsCount(alerts.length);
    } catch (err) {
      // ignore in silent poll
    }
  };

  useEffect(() => {
    loadAlertsCount();
    const interval = setInterval(loadAlertsCount, 15000);
    return () => clearInterval(interval);
  }, [location.pathname]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadAlertsCount();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col text-slate-900">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        activeAlertsCount={activeAlertsCount}
      />
      <TopHeader
        collapsed={collapsed}
        activeAlertsCount={activeAlertsCount}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
      />
      
      <main
        className={`flex-1 pt-16 transition-all duration-300 ${
          collapsed ? 'pl-20' : 'pl-64'
        }`}
      >
        <div className="p-6 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
