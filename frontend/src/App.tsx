import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './layout/Layout';
import { Overview } from './pages/Overview';
import { MachineMonitor } from './pages/MachineMonitor';
import { AnomalyDetection } from './pages/AnomalyDetection';
import { AIInvestigation } from './pages/AIInvestigation';
import { Recommendations } from './pages/Recommendations';
import { AnalyticsBenchmark } from './pages/AnalyticsBenchmark';
import { Alerts } from './pages/Alerts';
import { Reports } from './pages/Reports';
import { DatasetSimulation } from './pages/DatasetSimulation';
import { Settings } from './pages/Settings';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Overview />} />
          <Route path="machines" element={<MachineMonitor />} />
          <Route path="machines/:id" element={<MachineMonitor />} />
          <Route path="anomalies" element={<AnomalyDetection />} />
          <Route path="investigations" element={<AIInvestigation />} />
          <Route path="recommendations" element={<Recommendations />} />
          <Route path="analytics" element={<AnalyticsBenchmark />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="reports" element={<Reports />} />
          <Route path="simulation" element={<DatasetSimulation />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
