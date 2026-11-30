import React from 'react';
import { Bot, CheckCircle, Loader, AlertTriangle, Clock } from 'lucide-react';

export type AgentStatus = 'pending' | 'running' | 'completed' | 'error' | 'skipped';

interface AgentStatusCardProps {
  name: string;
  description?: string;
  status: AgentStatus;
  output?: string;
  durationMs?: number;
  className?: string;
}

const statusConfig: Record<AgentStatus, { icon: React.ReactNode; color: string; bg: string; label: string }> = {
  pending: {
    icon: <Clock className="w-4 h-4" />,
    color: 'text-gray-400',
    bg: 'bg-gray-50',
    label: 'Pending',
  },
  running: {
    icon: <Loader className="w-4 h-4 animate-spin" />,
    color: 'text-teal-600',
    bg: 'bg-teal-50',
    label: 'Running',
  },
  completed: {
    icon: <CheckCircle className="w-4 h-4" />,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    label: 'Completed',
  },
  error: {
    icon: <AlertTriangle className="w-4 h-4" />,
    color: 'text-red-500',
    bg: 'bg-red-50',
    label: 'Error',
  },
  skipped: {
    icon: <Clock className="w-4 h-4" />,
    color: 'text-gray-300',
    bg: 'bg-gray-50',
    label: 'Skipped',
  },
};

export const AgentStatusCard: React.FC<AgentStatusCardProps> = ({
  name,
  description,
  status,
  output,
  durationMs,
  className = '',
}) => {
  const cfg = statusConfig[status];
  return (
    <div className={`bg-white border border-gray-200 rounded-xl p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <div className={`${cfg.bg} p-2 rounded-lg flex-shrink-0`}>
          <Bot className={`w-4 h-4 ${cfg.color}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-gray-900 truncate">{name}</p>
            <span className={`flex items-center gap-1 text-xs font-medium ${cfg.color}`}>
              {cfg.icon}
              {cfg.label}
              {durationMs !== undefined && status === 'completed' && (
                <span className="text-gray-400 ml-1">({(durationMs / 1000).toFixed(1)}s)</span>
              )}
            </span>
          </div>
          {description && <p className="text-xs text-gray-400 mt-0.5">{description}</p>}
          {output && (
            <p className="text-xs text-gray-600 mt-2 bg-gray-50 rounded-lg p-2 border border-gray-100 leading-relaxed">
              {output}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
