import { ArrowUpRight, ArrowDownRight, MoreHorizontal } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: {
    value: number | string;
    isUp: boolean;
  };
  isLive?: boolean;
  color?: 'pink' | 'purple' | 'green' | 'orange' | 'blue' | 'red';
  isLoading?: boolean;
}

export function StatsCard({ title, value, icon: Icon, trend, isLive, isLoading }: StatsCardProps) {
  const formatValue = (val: string | number) => {
    if (typeof val === 'string') return val;
    if (val >= 1000000) return (val / 1000000).toFixed(1) + 'M';
    if (val >= 1000) return (val / 1000).toFixed(1) + 'K';
    return val.toLocaleString();
  };

  if (isLoading) {
    return (
      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5 animate-pulse">
        <div className="flex items-center justify-between mb-3">
          <div className="h-3.5 bg-[var(--admin-border)] rounded w-24" />
          <div className="h-3.5 bg-[var(--admin-border)] rounded w-4" />
        </div>
        <div className="h-7 bg-[var(--admin-border)] rounded w-20" />
      </div>
    );
  }

  return (
    <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] rounded-xl p-5 transition-colors duration-150">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-[var(--admin-muted)]">
          {Icon && <Icon className="w-3.5 h-3.5 text-[var(--admin-muted)]" />}
          <span className="text-xs font-medium tracking-wide">{title}</span>
        </div>
        <MoreHorizontal className="w-4 h-4 text-[var(--admin-muted)]" />
      </div>

      <div className="flex items-center gap-2.5">
        <h3 className="text-2xl font-bold text-[var(--admin-text)] tracking-tight leading-none">
          {formatValue(value)}
        </h3>

        {isLive && (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-[#14CA74]/15 text-[#14CA74] border border-[#14CA74]/25 leading-none">
            <span className="w-1.5 h-1.5 rounded-full bg-[#14CA74] animate-pulse" />
            Live
          </span>
        )}

        {trend && !isLive && (
          <span
            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-medium border leading-none ${
              trend.isUp
                ? 'bg-[#14CA74]/15 text-[#14CA74] border-[#14CA74]/25'
                : 'bg-[#FF5A65]/15 text-[#FF5A65] border-[#FF5A65]/25'
            }`}
          >
            <span>{trend.value}%</span>
            {trend.isUp ? (
              <ArrowUpRight className="w-3 h-3" />
            ) : (
              <ArrowDownRight className="w-3 h-3" />
            )}
          </span>
        )}
      </div>
    </div>
  );
}

export default StatsCard;
