import React from 'react';
import { Cpu, AlertTriangle, TrendingDown, Zap, Activity } from 'lucide-react';
import { StatusIndicator } from './StatusIndicator';

interface MachineCardProps {
  id: string;
  name: string;
  type: string;
  status: string;
  health_score: number;
  anomaly_count: number;
  last_reading?: {
    temperature?: number;
    vibration?: number;
    power_kw?: number;
  };
  onClick?: () => void;
  className?: string;
}

function healthColor(score: number) {
  if (score >= 80) return { bar: 'bg-emerald-500', text: 'text-emerald-600' };
  if (score >= 60) return { bar: 'bg-yellow-400', text: 'text-yellow-600' };
  if (score >= 40) return { bar: 'bg-orange-400', text: 'text-orange-600' };
  return { bar: 'bg-red-500', text: 'text-red-600' };
}

export const MachineCard: React.FC<MachineCardProps> = ({
  name,
  type,
  status,
  health_score,
  anomaly_count,
  last_reading,
  onClick,
  className = '',
}) => {
  const hc = healthColor(health_score ?? 0);

  return (
    <div
      className={`bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="bg-teal-50 p-2 rounded-lg">
            <Cpu className="w-4 h-4 text-teal-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">{name}</p>
            <p className="text-xs text-gray-400">{type}</p>
          </div>
        </div>
        <StatusIndicator status={status?.toLowerCase() === 'operational' ? 'online' : status?.toLowerCase() === 'warning' ? 'warning' : 'error'} />
      </div>

      {/* Health Bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-500">Health Score</span>
          <span className={`text-xs font-bold ${hc.text}`}>{health_score?.toFixed(0) ?? '—'}%</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-1.5">
          <div
            className={`h-1.5 rounded-full transition-all ${hc.bar}`}
            style={{ width: `${Math.max(0, Math.min(100, health_score ?? 0))}%` }}
          />
        </div>
      </div>

      {/* Anomaly count */}
      {anomaly_count > 0 && (
        <div className="flex items-center gap-1 text-xs text-orange-600 font-medium mb-3">
          <AlertTriangle className="w-3 h-3" />
          {anomaly_count} anomal{anomaly_count === 1 ? 'y' : 'ies'} detected
        </div>
      )}

      {/* Reading chips */}
      {last_reading && (
        <div className="flex flex-wrap gap-1.5">
          {last_reading.temperature !== undefined && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-orange-50 text-orange-700 text-xs rounded-full border border-orange-100">
              <Activity className="w-3 h-3" />
              {last_reading.temperature.toFixed(1)}°C
            </span>
          )}
          {last_reading.vibration !== undefined && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-50 text-purple-700 text-xs rounded-full border border-purple-100">
              <TrendingDown className="w-3 h-3" />
              {last_reading.vibration.toFixed(2)} g
            </span>
          )}
          {last_reading.power_kw !== undefined && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-teal-50 text-teal-700 text-xs rounded-full border border-teal-100">
              <Zap className="w-3 h-3" />
              {last_reading.power_kw.toFixed(1)} kW
            </span>
          )}
        </div>
      )}
    </div>
  );
};
