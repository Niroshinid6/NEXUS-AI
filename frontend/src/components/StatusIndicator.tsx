import React from 'react';

type StatusType = 'online' | 'offline' | 'warning' | 'running' | 'idle' | 'error' | string;

interface StatusIndicatorProps {
  status: StatusType;
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

const statusConfig: Record<string, { dot: string; label: string }> = {
  online: { dot: 'bg-emerald-500', label: 'Online' },
  running: { dot: 'bg-teal-500 animate-pulse', label: 'Running' },
  idle: { dot: 'bg-gray-400', label: 'Idle' },
  offline: { dot: 'bg-gray-300', label: 'Offline' },
  warning: { dot: 'bg-yellow-500', label: 'Warning' },
  error: { dot: 'bg-red-500', label: 'Error' },
};

const sizeClasses = { sm: 'w-2 h-2', md: 'w-2.5 h-2.5' };

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status,
  label,
  size = 'sm',
  className = '',
}) => {
  const key = status?.toLowerCase() || 'idle';
  const cfg = statusConfig[key] || { dot: 'bg-gray-400', label: status };
  const displayLabel = label ?? cfg.label;

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className={`${sizeClasses[size]} rounded-full flex-shrink-0 ${cfg.dot}`} />
      {displayLabel && <span className="text-xs text-gray-600 font-medium">{displayLabel}</span>}
    </span>
  );
};
