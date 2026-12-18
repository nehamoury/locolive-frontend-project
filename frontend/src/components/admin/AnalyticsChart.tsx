import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Calendar, ChevronDown, ArrowUpRight } from 'lucide-react';
import type { DailyStats } from '../../types/admin';

export interface DualChartPoint {
  date: string;
  users: number;
  content?: number;
}

interface AnalyticsChartProps {
  data: (DailyStats & { content?: number })[];
  title?: string;
  headlineValue?: string | number;
  trendPercent?: string;
  dateRangeLabel?: string;
}

export function AnalyticsChart({
  data,
  title = 'Total platform activity',
  headlineValue = '0',
  trendPercent = '24.8%',
  dateRangeLabel = 'Last 12 periods',
}: AnalyticsChartProps) {
  return (
    <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5 flex flex-col justify-between h-full">
      {/* Card Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div>
          <p className="text-xs font-medium text-[var(--admin-muted)] mb-1.5">{title}</p>
          <div className="flex items-center gap-2.5">
            <h3 className="text-2xl font-bold text-[var(--admin-text)] tracking-tight leading-none">
              {typeof headlineValue === 'number' ? headlineValue.toLocaleString() : headlineValue}
            </h3>
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-medium bg-[#14CA74]/15 text-[#14CA74] border border-[#14CA74]/25 leading-none">
              {trendPercent}
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-4 text-xs text-[var(--admin-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#CB3CFF]" />
              Users
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#00C2FF]" />
              Content
            </span>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[var(--admin-bg)] border border-[var(--admin-border-strong)] rounded-md text-xs text-[var(--admin-muted)]">
            <Calendar className="w-3.5 h-3.5 text-[var(--admin-muted)]" />
            <span>{dateRangeLabel}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--admin-muted)]" />
          </div>
        </div>
      </div>

      {/* Chart Area */}
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="dashdarkPurpleGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#CB3CFF" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#CB3CFF" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="dashdarkCyanGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00C2FF" stopOpacity={0.2} />
                <stop offset="100%" stopColor="#00C2FF" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--admin-border)" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: 'var(--admin-muted)' }}
              tickLine={false}
              axisLine={false}
              dy={8}
            />
            <YAxis
              tick={{ fontSize: 11, fill: 'var(--admin-muted)' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--admin-elevated)',
                border: '1px solid var(--admin-border-strong)',
                borderRadius: '8px',
                color: '#FFFFFF',
                fontSize: '12px',
                boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
              }}
              itemStyle={{ color: '#FFFFFF', fontSize: '12px' }}
              labelStyle={{ color: 'var(--admin-muted)', fontSize: '11px', marginBottom: '4px' }}
            />
            <Area
              type="monotone"
              dataKey="users"
              name="Users"
              stroke="#CB3CFF"
              strokeWidth={2}
              fill="url(#dashdarkPurpleGrad)"
              activeDot={{ r: 5, fill: '#CB3CFF', stroke: 'var(--admin-bg)', strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="content"
              name="Content"
              stroke="#00C2FF"
              strokeWidth={2}
              fill="url(#dashdarkCyanGrad)"
              activeDot={{ r: 5, fill: '#00C2FF', stroke: 'var(--admin-bg)', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default AnalyticsChart;
