import { Link } from 'react-router-dom';
import { useAdminDashboard, useAdminSystemMonitor, useAdminLogs } from '../../hooks/useAdmin';
import { StatsCard } from '../../components/admin/StatsCard';
import { StatusPill, formatUptime } from '../../components/admin/status';
import {
  Users,
  Activity,
  AlertCircle,
  Film,
  Zap,
  Server,
  Database,
  UserPlus,
} from 'lucide-react';

function formatTime(timestamp?: string) {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleTimeString([], { hour12: false });
}

export function Dashboard() {
  const { data: stats, isLoading, isError } = useAdminDashboard();
  const { data: monitor } = useAdminSystemMonitor();
  const { data: logsData } = useAdminLogs(1, 4);

  const recentLogs = logsData?.items || [];

  if (isError) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Connection Failed</h2>
        <p className="text-gray-500 max-w-xs text-center mt-2">
          Unable to fetch analytics. Please check your connection or try again.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-6 px-6 py-2.5 bg-white border border-gray-200 rounded-xl font-medium hover:bg-gray-50 transition-all shadow-sm"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">System Overview</h1>
          <p className="text-gray-500 mt-1">
            Live metrics from the API. Figures with no data source are not shown.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white p-1.5 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-green-500/10 text-green-600">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider">Auto-refresh 30s</span>
          </div>
        </div>
      </div>

      {/* Main Stats Grid — every value comes from GET /admin/dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        <StatsCard
          title="Total Users"
          value={stats?.totalUsers ?? 0}
          icon={Users}
          color="pink"
          isLoading={isLoading}
        />
        <StatsCard
          title="New Users (24h)"
          value={stats?.newUsers24h ?? 0}
          icon={UserPlus}
          color="green"
          isLoading={isLoading}
        />
        <StatsCard
          title="Active (1h)"
          value={stats?.activeUsers1h ?? 0}
          icon={Activity}
          color="blue"
          isLoading={isLoading}
        />
        <StatsCard
          title="Total Content"
          value={stats?.totalContent ?? 0}
          icon={Film}
          color="purple"
          isLoading={isLoading}
        />
        <StatsCard
          title="Live Sockets"
          value={stats?.activeWebsockets ?? 0}
          icon={Zap}
          color="orange"
          isLive
          isLoading={isLoading}
        />
      </div>

      {/* Secondary Information Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Operational Health — measured per request by GET /admin/system */}
          <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8">
              <Activity className="w-24 h-24 text-gray-50/50" />
            </div>

            <h3 className="text-xl font-bold text-gray-900 mb-6">Operational Health</h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <div>
                <p className="text-sm text-gray-400 font-medium mb-1">Database</p>
                <div className="flex items-center gap-2 mb-1">
                  <Database className="w-4 h-4 text-gray-400" />
                  <StatusPill status={monitor?.dbStatus} />
                </div>
                <p className="text-xs text-gray-500">{monitor?.dbLatencyMs ?? '—'} ms</p>
              </div>

              <div>
                <p className="text-sm text-gray-400 font-medium mb-1">Redis</p>
                <div className="flex items-center gap-2 mb-1">
                  <Server className="w-4 h-4 text-gray-400" />
                  <StatusPill status={monitor?.redisStatus} />
                </div>
                <p className="text-xs text-gray-500">{monitor?.redisLatencyMs ?? '—'} ms</p>
              </div>

              <div>
                <p className="text-sm text-gray-400 font-medium mb-1">Memory</p>
                <p className="text-2xl font-bold text-gray-900">{monitor?.memoryAllocMB ?? '—'} MB</p>
                <p className="text-xs text-gray-500">{monitor?.goroutines ?? '—'} goroutines</p>
              </div>

              <div>
                <p className="text-sm text-gray-400 font-medium mb-1">Uptime</p>
                <p className="text-2xl font-bold text-gray-900">{formatUptime(monitor?.uptimeSeconds)}</p>
                <p className="text-xs text-gray-500">Process start</p>
              </div>
            </div>
          </div>

          {/* Quick links */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Link
              to="/admin/reports"
              className="bg-gradient-to-br from-[#1a0a2e] to-[#2d1b4e] rounded-3xl p-8 text-white relative overflow-hidden group"
            >
              <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-white/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700" />
              <h4 className="text-lg font-bold mb-2">Moderation Queue</h4>
              <p className="text-white/60 text-sm mb-6">Review flagged users and content.</p>
              <span className="inline-block px-6 py-2.5 bg-white text-[#1a0a2e] rounded-xl font-bold text-sm">
                Handle Reports
              </span>
            </Link>

            <Link
              to="/admin/users"
              className="bg-gradient-to-br from-[#FF006E] to-[#833AB4] rounded-3xl p-8 text-white relative overflow-hidden group"
            >
              <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-black/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700" />
              <h4 className="text-lg font-bold mb-2">User Accounts</h4>
              <p className="text-white/80 text-sm mb-6">Search accounts and manage access.</p>
              <span className="inline-block px-6 py-2.5 bg-white/20 backdrop-blur-md text-white border border-white/30 rounded-xl font-bold text-sm">
                Open Users
              </span>
            </Link>
          </div>
        </div>

        {/* Right Sidebar — real recent activity */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col h-full">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-gray-900">Recent Activity</h3>
              <Link to="/admin/logs" className="text-xs font-bold text-pink-500 hover:underline">
                View All
              </Link>
            </div>

            <div className="space-y-4 flex-1">
              {recentLogs.length === 0 ? (
                <p className="text-sm text-gray-400 p-3">No activity recorded yet.</p>
              ) : (
                recentLogs.map((log: any) => (
                  <div
                    key={log.id}
                    className="flex gap-4 p-3 rounded-2xl border border-transparent hover:border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-blue-50 text-blue-500">
                      <Activity className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-gray-400 font-medium mb-1">
                        {formatTime(log.created_at)} · @{log.username}
                      </p>
                      <p className="text-sm font-semibold text-gray-700 line-clamp-2">
                        {log.action_type}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
