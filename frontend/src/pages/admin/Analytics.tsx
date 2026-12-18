import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Film,
  Flag,
  Footprints,
  Heart,
  Image,
  Loader2,
  MessageSquare,
  PlaySquare,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  useAdminAnalyticsContent,
  useAdminAnalyticsEngagement,
  useAdminAnalyticsGrowth,
  useAdminAnalyticsOverview,
} from '../../hooks/useAdmin';
import { StatsCard } from '../../components/admin/StatsCard';

const RANGES = [7, 30, 90];

const tooltipStyle = {
  backgroundColor: 'var(--admin-elevated)',
  border: '1px solid var(--admin-border-strong)',
  borderRadius: '8px',
  color: '#FFFFFF',
  fontSize: '12px',
  boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
};

function formatNumber(value?: number) {
  return (value ?? 0).toLocaleString();
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString();
}

function ChartCard({
  title,
  subtitle,
  loading,
  children,
}: {
  title: string;
  subtitle: string;
  loading?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5">
      <div className="mb-5">
        <h3 className="text-sm font-semibold text-[var(--admin-text)]">{title}</h3>
        <p className="text-[11px] text-[var(--admin-muted)] mt-0.5">{subtitle}</p>
      </div>
      <div className="h-[280px] w-full">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#CB3CFF]" />
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

function TopContentList({
  title,
  icon: Icon,
  items,
  emptyLabel,
}: {
  title: string;
  icon: React.ElementType;
  items: { id: string; caption: string; likes_count: number; comments_count: number; created_at: string }[];
  emptyLabel: string;
}) {
  return (
    <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5">
      <h3 className="text-sm font-semibold text-[var(--admin-text)] flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-[#CB3CFF]" />
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="text-xs text-[var(--admin-muted)] py-6 text-center">{emptyLabel}</p>
      ) : (
        <ul className="divide-y divide-[var(--admin-border)]">
          {items.map((item, index) => (
            <li key={item.id} className="flex items-start gap-3 py-2.5">
              <span className="w-5 shrink-0 text-[11px] font-semibold text-[var(--admin-muted)] mt-0.5">
                {index + 1}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-[var(--admin-text)] truncate">
                  {item.caption.trim() || '(no caption)'}
                </p>
                <p className="text-[11px] text-[var(--admin-muted)] mt-0.5">{formatDate(item.created_at)}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0 text-[11px] text-[var(--admin-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Heart className="w-3 h-3" />
                  {formatNumber(item.likes_count)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="w-3 h-3" />
                  {formatNumber(item.comments_count)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Analytics() {
  const [days, setDays] = useState(30);

  const { data: overview, isLoading: overviewLoading, isError } = useAdminAnalyticsOverview();
  const { data: growth, isLoading: growthLoading } = useAdminAnalyticsGrowth(days);
  const { data: engagement, isLoading: engagementLoading } = useAdminAnalyticsEngagement(days);
  const { data: content, isLoading: contentLoading } = useAdminAnalyticsContent();

  const growthSeries = (growth?.series ?? []).map((point) => ({
    day: point.day.slice(5),
    users: point.users,
    content: point.posts + point.reels + point.stories,
  }));

  const engagementSeries = (engagement?.series ?? []).map((point) => ({
    day: point.day.slice(5),
    likes: point.likes,
    comments: point.comments,
    crossings: point.crossings,
  }));

  const totals = content?.totals ?? { posts: 0, reels: 0, stories: 0 };

  if (isError) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 rounded-xl bg-[#FF5A65]/15 border border-[#FF5A65]/25 flex items-center justify-center mb-4">
          <Activity className="w-6 h-6 text-[#FF5A65]" />
        </div>
        <h2 className="text-lg font-semibold text-[var(--admin-text)]">Could not load analytics</h2>
        <p className="text-xs text-[var(--admin-muted)] max-w-sm text-center mt-1.5">
          The API did not return the overview. Check that the backend is running, then reload.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
            Analytics
          </h1>
          <p className="text-xs text-[var(--admin-muted)] mt-1">
            Growth, engagement and top content from the live platform tables.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-md p-1">
          {RANGES.map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setDays(range)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                days === range
                  ? 'bg-[#CB3CFF] text-[var(--admin-text)] shadow-[0_0_16px_rgba(203,60,255,0.28)]'
                  : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              {range} days
            </button>
          ))}
        </div>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard title="Total Users" value={overview?.total_users ?? 0} icon={Users} isLoading={overviewLoading} />
        <StatsCard
          title="New Users (24h)"
          value={overview?.new_users_24h ?? 0}
          icon={UserPlus}
          isLoading={overviewLoading}
        />
        <StatsCard
          title="Active (1h)"
          value={overview?.active_users_1h ?? 0}
          icon={Activity}
          isLoading={overviewLoading}
        />
        <StatsCard
          title="Open Reports"
          value={overview?.open_reports ?? 0}
          icon={Flag}
          isLoading={overviewLoading}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard title="Posts" value={totals.posts} icon={Image} isLoading={contentLoading} />
        <StatsCard title="Reels" value={totals.reels} icon={PlaySquare} isLoading={contentLoading} />
        <StatsCard title="Stories" value={totals.stories} icon={Film} isLoading={contentLoading} />
        <StatsCard
          title="Crossings (24h)"
          value={overview?.crossings_24h ?? 0}
          icon={Footprints}
          isLoading={overviewLoading}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <ChartCard
          title="Growth"
          subtitle={`New users and content per day, last ${days} days`}
          loading={growthLoading}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={growthSeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="growthUsers" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#CB3CFF" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#CB3CFF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="growthContent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00C2FF" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#00C2FF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--admin-border)" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: 'var(--admin-muted)' }}
                tickLine={false}
                axisLine={false}
                dy={8}
                minTickGap={24}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: 'var(--admin-muted)' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#FFFFFF', fontSize: '12px' }} />
              <Area
                type="monotone"
                dataKey="users"
                name="Users"
                stroke="#CB3CFF"
                strokeWidth={2}
                fill="url(#growthUsers)"
              />
              <Area
                type="monotone"
                dataKey="content"
                name="Content"
                stroke="#00C2FF"
                strokeWidth={2}
                fill="url(#growthContent)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Engagement"
          subtitle={`Likes, comments and crossings per day, last ${days} days`}
          loading={engagementLoading}
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={engagementSeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="var(--admin-border)" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: 'var(--admin-muted)' }}
                tickLine={false}
                axisLine={false}
                dy={8}
                minTickGap={24}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: 'var(--admin-muted)' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#FFFFFF', fontSize: '12px' }} />
              <Bar dataKey="likes" name="Likes" fill="#CB3CFF" radius={[3, 3, 0, 0]} maxBarSize={18} />
              <Bar dataKey="comments" name="Comments" fill="#00C2FF" radius={[3, 3, 0, 0]} maxBarSize={18} />
              <Line
                type="monotone"
                dataKey="crossings"
                name="Crossings"
                stroke="#14CA74"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Top content */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <TopContentList
          title="Top posts (30 days)"
          icon={Image}
          items={content?.top_posts ?? []}
          emptyLabel="No posts in the last 30 days."
        />
        <TopContentList
          title="Top reels (30 days)"
          icon={PlaySquare}
          items={content?.top_reels ?? []}
          emptyLabel="No reels in the last 30 days."
        />
      </div>

      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5 flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--admin-text)]">
          <TrendingUp className="w-4 h-4 text-[#CB3CFF]" />
          Engagement events (24h)
        </div>
        <p className="text-2xl font-bold text-[var(--admin-text)] tracking-tight">
          {formatNumber(overview?.engagement_events_24h)}
        </p>
        <p className="text-[11px] text-[var(--admin-muted)]">
          Source: engagement_events table. {overview?.total_stories ?? 0} stories exist in total.
        </p>
      </div>
    </div>
  );
}

export default Analytics;
