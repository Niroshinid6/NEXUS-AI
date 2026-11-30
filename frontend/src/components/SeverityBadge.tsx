import React from 'react';

type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info' | string;

interface SeverityBadgeProps {
  severity: Severity;
  className?: string;
}

const severityConfig: Record<string, { bg: string; text: string; label: string }> = {
  critical: { bg: 'bg-red-100', text: 'text-red-700', label: 'Critical' },
  high: { bg: 'bg-orange-100', text: 'text-orange-700', label: 'High' },
  medium: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Medium' },
  low: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Low' },
  info: { bg: 'bg-gray-100', text: 'text-gray-600', label: 'Info' },
};

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({ severity, className = '' }) => {
  const key = severity?.toLowerCase() || 'info';
  const cfg = severityConfig[key] || { bg: 'bg-gray-100', text: 'text-gray-600', label: severity };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text} ${className}`}>
      {cfg.label}
    </span>
  );
};
