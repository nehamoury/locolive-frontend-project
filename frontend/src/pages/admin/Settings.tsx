import { Activity, Clock, Cpu, Database, Server, Zap } from 'lucide-react';
import { useAdminSystemMonitor } from '../../hooks/useAdmin';
import { StatusPill, formatUptime } from '../../components/admin/status';

export function Settings() {
  const { data: monitor, isError } = useAdminSystemMonitor();

  const healthy = monitor?.dbStatus === 'ok' && monitor?.redisStatus === 'ok';
  const notMeasured = !monitor;

  const metrics = [
    { label: 'DB Ping', value: monitor ? `${monitor.dbLatencyMs} ms` : '—', icon: Database },
    { label: 'Redis Ping', value: monitor ? `${monitor.redisLatencyMs} ms` : '—', icon: Zap },
    { label: 'Memory Allocated', value: monitor ? `${monitor.memoryAllocMB} MB` : '—', icon: Cpu },
    { label: 'Goroutines', value: monitor ? monitor.goroutines : '—', icon: Activity },
  ];

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">System Monitor</h1>
          <p className="text-gray-500 mt-1">
            Measured on each request from GET /admin/system. Refreshes every 10 seconds.
          </p>
        </div>

        <div className="bg-white px-6 py-3 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
              Process Uptime
            </span>
            <span className="text-sm font-black text-gray-900 font-mono">
              {formatUptime(monitor?.uptimeSeconds)}
            </span>
          </div>
          <div className="h-8 w-px bg-gray-100" />
          {healthy ? (
            <div className="flex items-center gap-2 px-3 py-1 bg-green-50 text-green-600 rounded-lg text-[10px] font-black uppercase tracking-widest">
              <Zap className="w-3 h-3" />
              Healthy
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1 bg-red-50 text-red-600 rounded-lg text-[10px] font-black uppercase tracking-widest">
              <Activity className="w-3 h-3" />
              {notMeasured ? 'No data' : 'Degraded'}
            </div>
          )}
        </div>
      </div>

      {isError && (
        <div className="flex items-center gap-3 px-5 py-4 bg-red-50 border border-red-100 rounded-2xl text-sm font-semibold text-red-600">
          <Activity className="w-4 h-4 shrink-0" />
          Could not reach /admin/system. Values below are unavailable.
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm transition-all hover:shadow-xl hover:-translate-y-1"
          >
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 bg-gray-50 text-gray-500">
              <m.icon className="w-6 h-6" />
            </div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
              {m.label}
            </p>
            <h3 className="text-3xl font-black text-gray-900">{m.value}</h3>
          </div>
        ))}
      </div>

      {/* Service status */}
      <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm">
        <h3 className="text-xl font-black text-gray-900 mb-2 flex items-center gap-3">
          <Server className="w-6 h-6 text-pink-500" />
          Core Services
        </h3>
        <p className="text-sm text-gray-500 mb-8">
          Round-trip time of the liveness ping for each dependency.
        </p>

        <div className="space-y-4">
          <div className="flex items-center gap-6 p-4 rounded-2xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400">
              <Database className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-gray-900 uppercase tracking-tight">PostgreSQL</p>
              <p className="text-xs font-bold text-gray-400">
                {monitor ? `${monitor.dbLatencyMs} ms` : '—'}
              </p>
            </div>
            <StatusPill status={monitor?.dbStatus} />
          </div>

          <div className="flex items-center gap-6 p-4 rounded-2xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400">
              <Zap className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-gray-900 uppercase tracking-tight">Redis</p>
              <p className="text-xs font-bold text-gray-400">
                {monitor ? `${monitor.redisLatencyMs} ms` : '—'}
              </p>
            </div>
            <StatusPill status={monitor?.redisStatus} />
          </div>

          <div className="flex items-center gap-6 p-4 rounded-2xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400">
              <Activity className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-gray-900 uppercase tracking-tight">
                WebSocket Hub
              </p>
              <p className="text-xs font-bold text-gray-400">
                {monitor ? `${monitor.websockets} live connections` : '—'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 p-4 rounded-2xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400">
              <Clock className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-gray-900 uppercase tracking-tight">API Process</p>
              <p className="text-xs font-bold text-gray-400">
                Running for {formatUptime(monitor?.uptimeSeconds)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Settings;
