import React from 'react';

type RiskLevel = 'critical' | 'high' | 'medium' | 'low' | string;

interface RiskBadgeProps {
  risk: RiskLevel;
  score?: number;
  className?: string;
}

const riskConfig: Record<string, { bg: string; text: string; border: string }> = {
  critical: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
  high: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  medium: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
  low: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
};

export const RiskBadge: React.FC<RiskBadgeProps> = ({ risk, score, className = '' }) => {
  const key = risk?.toLowerCase() || 'low';
  const cfg = riskConfig[key] || { bg: 'bg-gray-50', text: 'text-gray-600', border: 'border-gray-200' };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.bg} ${cfg.text} ${cfg.border} ${className}`}>
      <span className="capitalize">{risk}</span>
      {score !== undefined && <span className="opacity-70">({score}%)</span>}
    </span>
  );
};
