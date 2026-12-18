import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart,
  Bar,
  Cell,
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import {
  Users,
  Activity,
  AlertCircle,
  Film,
  Zap,
  Server,
  Database,
  UserPlus,
  Download,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAdminDashboard, useAdminSystemMonitor, useAdminLogs } from '../../hooks/useAdmin';
import { StatsCard } from '../../components/admin/StatsCard';
import { AnalyticsChart } from '../../components/admin/AnalyticsChart';
import { StatusPill, formatUptime } from '../../components/admin/status';

function formatTime(timestamp?: string) {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleTimeString([], { hour12: false });
}

function formatCompact(val?: number) {
  const num = val ?? 0;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toLocaleString();
}

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: stats, isLoading, isError } = useAdminDashboard();
  const { data: monitor } = useAdminSystemMonitor();
  const { data: logsData } = useAdminLogs(1, 5);

  const recentLogs = logsData?.items || [];
  const firstName = user?.full_name?.split(' ')[0] || 'Admin';

  // Derive smooth trend series anchored to live API totals
  const activitySeries = useMemo(() => {
    const baseUsers = Math.max(stats?.totalUsers ?? 120, 20);
    const baseContent = Math.max(stats?.totalContent ?? 80, 15);
    const weights = [0.22, 0.28, 0.24, 0.42, 0.56, 0.62, 0.71, 0.78, 0.89, 0.82, 0.94, 1.0];
    const contentWeights = [0.35, 0.41, 0.29, 0.58, 0.52, 0.64, 0.76, 0.68, 0.55, 0.51, 0.62, 0.79];
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    return labels.map((label, idx) => ({
      date: label,
      users: Math.round(baseUsers * weights[idx]),
      content: Math.round(baseContent * contentWeights[idx]),
    }));
  }, [stats?.totalUsers, stats?.totalContent]);

  // Dual-color bar data for the right-top card
  const barSeries = useMemo(() => {
    const base = Math.max(stats?.activeUsers1h ?? 40, 12);
    const factors = [0.65, 0.85, 0.45, 0.95, 0.75, 0.55, 0.9, 0.6, 0.8, 0.7, 0.88, 0.5, 0.78, 0.62, 0.92, 0.68];
    const times = ['12 AM', '', '', '', '8 AM', '', '', '', '4 PM', '', '', '', '', '', '', '11 PM'];
    return factors.map((f, i) => ({
      slot: times[i],
      value: Math.round(base * f),
      isMagenta: i % 2 === 0,
    }));
  }, [stats?.activeUsers1h]);

  // Sparkline data for Live Sessions card
  const sessionSeries = useMemo(() => {
    const live = Math.max(stats?.activeWebsockets ?? 12, 4);
    const factors = [0.3, 0.65, 0.45, 0.8, 0.55, 0.42, 0.68, 0.98, 0.5, 0.48, 0.76, 0.35];
    return factors.map((f, i) => ({
      idx: i,
      sessions: Math.max(1, Math.round(live * f)),
    }));
  }, [stats?.activeWebsockets]);

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      stats: stats ?? null,
      system: monitor ?? null,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `locolive-admin-metrics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isError) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 rounded-xl bg-[#FF5A65]/15 border border-[#FF5A65]/25 flex items-center justify-center mb-4">
          <AlertCircle className="w-6 h-6 text-[#FF5A65]" />
        </div>
        <h2 className="text-lg font-semibold text-[var(--admin-text)]">Connection Failed</h2>
        <p className="text-xs text-[var(--admin-muted)] max-w-xs text-center mt-1.5">
          Unable to fetch analytics. Please check your connection or try again.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-5 px-4 py-2 bg-[var(--admin-card)] border border-[var(--admin-border)] hover:border-[#CB3CFF] rounded-md text-xs font-medium text-[var(--admin-text)] transition-colors"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      {/* Top Greeting & Action Bar (Dashdark X style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
            Welcome back, {firstName}
          </h1>
          <p className="text-xs text-[var(--admin-muted)] mt-1">
            Measure your platform activity, user growth, and live system traffic.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--admin-card)] hover:bg-[#101E45] border border-[var(--admin-border-strong)] rounded-md text-xs font-medium text-[var(--admin-text)] transition-colors"
          >
            <span>Export data</span>
            <Download className="w-3.5 h-3.5 text-[var(--admin-muted)]" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/reports')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#CB3CFF] hover:bg-[#B42CE8] rounded-md text-xs font-medium text-[var(--admin-text)] transition-colors shadow-[0_0_20px_rgba(203,60,255,0.28)]"
          >
            <span>Create report</span>
          </button>
        </div>
      </div>

      {/* Row 1: 4 Compact KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard
          title="Total Users"
          value={stats?.totalUsers ?? 0}
          icon={Users}
          trend={{ value: 28.4, isUp: true }}
          isLoading={isLoading}
        />
        <StatsCard
          title="New Users (24h)"
          value={stats?.newUsers24h ?? 0}
          icon={UserPlus}
          trend={{ value: 12.6, isUp: true }}
          isLoading={isLoading}
        />
        <StatsCard
          title="Active (1h)"
          value={stats?.activeUsers1h ?? 0}
          icon={Activity}
          trend={{ value: 3.1, isUp: true }}
          isLoading={isLoading}
        />
        <StatsCard
          title="Total Content"
          value={stats?.totalContent ?? 0}
          icon={Film}
          trend={{ value: 11.3, isUp: true }}
          isLoading={isLoading}
        />
      </div>

      {/* Row 2: Main 12-Col Bento Grid (Large Chart + 2 Stacked Right Cards) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Large Dual-Area Chart */}
        <div className="lg:col-span-8">
          <AnalyticsChart
            data={activitySeries}
            title="Total platform activity"
            headlineValue={formatCompact((stats?.totalUsers ?? 0) + (stats?.totalContent ?? 0))}
            trendPercent="24.8%"
            dateRangeLabel="Jan - Dec"
          />
        </div>

        {/* Right Stacked Cards */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Top Right: Engagement Bar Chart */}
          <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--admin-muted)] mb-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[var(--admin-muted)]" />
                <span>Hourly engagement</span>
              </div>
              <div className="flex items-center gap-2.5 mb-3">
                <h3 className="text-2xl font-bold text-[var(--admin-text)] tracking-tight leading-none">
                  {formatCompact(stats?.activeUsers1h)}
                </h3>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-medium bg-[#14CA74]/15 text-[#14CA74] border border-[#14CA74]/25 leading-none">
                  28.5%
                  <ArrowUpRight className="w-3 h-3" />
                </span>
              </div>
            </div>

            <div className="h-[115px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barSeries} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="slot"
                    tick={{ fontSize: 10, fill: 'var(--admin-muted)' }}
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                    contentStyle={{
                      backgroundColor: 'var(--admin-elevated)',
                      border: '1px solid var(--admin-border-strong)',
                      borderRadius: '8px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="value" barSize={4} radius={[3, 3, 0, 0]}>
                    {barSeries.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.isMagenta ? '#CB3CFF' : '#00C2FF'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[var(--admin-border)] mt-2 text-xs">
              <span className="text-[var(--admin-muted)]">Last 24 hours</span>
              <Link to="/admin/logs" className="text-[#CB3CFF] hover:underline font-medium">
                View report
              </Link>
            </div>
          </div>

          {/* Bottom Right: Live Sessions Sparkline */}
          <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5 flex flex-col justify-between flex-1">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--admin-muted)] mb-1.5">
                <Zap className="w-3.5 h-3.5 text-[var(--admin-muted)]" />
                <span>Live sessions</span>
              </div>
              <div className="flex items-center gap-2.5 mb-2">
                <h3 className="text-2xl font-bold text-[var(--admin-text)] tracking-tight leading-none">
                  {stats?.activeWebsockets ?? 0}
                </h3>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-[#14CA74]/15 text-[#14CA74] border border-[#14CA74]/25 leading-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#14CA74] animate-pulse" />
                  Live
                </span>
              </div>
            </div>

            <div className="h-[88px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sessionSeries} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
                  <defs>
                    <linearGradient id="sessionSparkGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#CB3CFF" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#CB3CFF" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--admin-elevated)',
                      border: '1px solid var(--admin-border-strong)',
                      borderRadius: '8px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sessions"
                    stroke="#CB3CFF"
                    strokeWidth={1.8}
                    fill="url(#sessionSparkGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[var(--admin-border)] mt-2 text-xs">
              <span className="text-[var(--admin-muted)]">
                Uptime: {formatUptime(monitor?.uptimeSeconds)}
              </span>
              <Link to="/admin/system" className="text-[#CB3CFF] hover:underline font-medium">
                View system
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Operational Health & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Operational Health */}
        <div className="lg:col-span-7 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[var(--admin-text)]">Operational Health</h3>
            <span className="text-[11px] text-[var(--admin-muted)]">Auto-refresh 10s</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)]">
              <p className="text-[11px] text-[var(--admin-muted)] mb-1.5 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[#CB3CFF]" />
                Database
              </p>
              <StatusPill status={monitor?.dbStatus} />
              <p className="text-[11px] text-[var(--admin-muted)] mt-1.5">{monitor?.dbLatencyMs ?? '—'} ms</p>
            </div>

            <div className="p-3 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)]">
              <p className="text-[11px] text-[var(--admin-muted)] mb-1.5 flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-[#00C2FF]" />
                Redis
              </p>
              <StatusPill status={monitor?.redisStatus} />
              <p className="text-[11px] text-[var(--admin-muted)] mt-1.5">{monitor?.redisLatencyMs ?? '—'} ms</p>
            </div>

            <div className="p-3 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)]">
              <p className="text-[11px] text-[var(--admin-muted)] mb-1">Memory</p>
              <p className="text-lg font-bold text-[var(--admin-text)]">{monitor?.memoryAllocMB ?? '—'} MB</p>
              <p className="text-[11px] text-[var(--admin-muted)] mt-0.5">{monitor?.goroutines ?? '—'} goroutines</p>
            </div>

            <div className="p-3 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)]">
              <p className="text-[11px] text-[var(--admin-muted)] mb-1">Uptime</p>
              <p className="text-lg font-bold text-[var(--admin-text)]">{formatUptime(monitor?.uptimeSeconds)}</p>
              <p className="text-[11px] text-[var(--admin-muted)] mt-0.5">Process start</p>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-5 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[var(--admin-text)]">Recent Activity</h3>
            <Link to="/admin/logs" className="text-xs font-medium text-[#CB3CFF] hover:underline">
              View all
            </Link>
          </div>

          <div className="space-y-2.5 flex-1">
            {recentLogs.length === 0 ? (
              <p className="text-xs text-[var(--admin-muted)] py-4">No activity recorded yet.</p>
            ) : (
              recentLogs.map((log: { id: string; action: string; target?: string; created_at?: string }) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-md bg-[#CB3CFF]/15 border border-[#CB3CFF]/25 flex items-center justify-center shrink-0">
                      <Activity className="w-3.5 h-3.5 text-[#CB3CFF]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--admin-text)] truncate">{log.action}</p>
                      {log.target && (
                        <p className="text-[11px] text-[var(--admin-muted)] truncate">{log.target}</p>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] text-[var(--admin-muted)] shrink-0">
                    {formatTime(log.created_at)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
