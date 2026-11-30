import React from 'react';
import { AlertTriangle, Bell, Info, CheckCircle, X } from 'lucide-react';
import { SeverityBadge } from './SeverityBadge';

interface AlertCardProps {
  id: string | number;
  title: string;
  message: string;
  severity: string;
  machine_name?: string;
  timestamp?: string;
  acknowledged: boolean;
  onAcknowledge?: (id: string | number) => void;
  onClick?: () => void;
  className?: string;
}

const severityIcon: Record<string, React.ReactNode> = {
  critical: <AlertTriangle className="w-4 h-4 text-red-500" />,
  high: <AlertTriangle className="w-4 h-4 text-orange-500" />,
  medium: <Bell className="w-4 h-4 text-yellow-500" />,
  low: <Info className="w-4 h-4 text-blue-500" />,
};

export const AlertCard: React.FC<AlertCardProps> = ({
  id,
  title,
  message,
  severity,
  machine_name,
  timestamp,
  acknowledged,
  onAcknowledge,
  onClick,
  className = '',
}) => {
  const icon = severityIcon[severity?.toLowerCase()] ?? <Info className="w-4 h-4 text-gray-400" />;

  return (
    <div
      className={`bg-white border rounded-xl p-4 transition-shadow hover:shadow-sm ${acknowledged ? 'border-gray-100 opacity-60' : 'border-gray-200'} ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">{icon}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className={`text-sm font-semibold text-gray-900 ${acknowledged ? 'line-through text-gray-400' : ''}`}>{title}</p>
            <SeverityBadge severity={severity} />
          </div>
          <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{message}</p>
          <div className="flex items-center gap-3 mt-2">
            {machine_name && <span className="text-xs text-teal-600 font-medium">{machine_name}</span>}
            {timestamp && <span className="text-xs text-gray-400">{new Date(timestamp).toLocaleString()}</span>}
            {acknowledged && (
              <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                <CheckCircle className="w-3 h-3" /> Acknowledged
              </span>
            )}
          </div>
        </div>
        {!acknowledged && onAcknowledge && (
          <button
            onClick={(e) => { e.stopPropagation(); onAcknowledge(id); }}
            className="flex-shrink-0 p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            title="Acknowledge"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
