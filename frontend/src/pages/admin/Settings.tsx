import { Activity, Clock, Cpu, Database, Server, Zap, Save, Loader2, Settings2 } from 'lucide-react';
import { useAdminSystemMonitor, useAdminSettings, useUpdateAdminSettings } from '../../hooks/useAdmin';
import { StatusPill, formatUptime } from '../../components/admin/status';
import toast from 'react-hot-toast';
import type { FormEvent } from 'react';

export function Settings() {
  const { data: monitor, isError } = useAdminSystemMonitor();
  const { data: settings, isLoading: settingsLoading } = useAdminSettings();
  const updateSettings = useUpdateAdminSettings();

  const healthy = monitor?.dbStatus === 'ok' && monitor?.redisStatus === 'ok';
  const notMeasured = !monitor;

  const metrics = [
    { label: 'DB Ping', value: monitor ? `${monitor.dbLatencyMs} ms` : '—', icon: Database },
    { label: 'Redis Ping', value: monitor ? `${monitor.redisLatencyMs} ms` : '—', icon: Zap },
    { label: 'Memory Allocated', value: monitor ? `${monitor.memoryAllocMB} MB` : '—', icon: Cpu },
    { label: 'Goroutines', value: monitor ? monitor.goroutines : '—', icon: Activity },
  ];

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);

    try {
      await updateSettings.mutateAsync({
        discovery_radius: Number(data.get('discovery_radius')),
        crossing_distance: Number(data.get('crossing_distance')),
        location_update_seconds: Number(data.get('location_update_seconds')),
        reels_enabled: data.get('reels_enabled') === 'on',
        crossings_enabled: data.get('crossings_enabled') === 'on',
        ads_enabled: data.get('ads_enabled') === 'on',
        ads_feed_slot_every: Number(data.get('ads_feed_slot_every')),
        ads_reels_slot_every: Number(data.get('ads_reels_slot_every')),
        ads_max_per_session: Number(data.get('ads_max_per_session')),
        ads_ad_free_for_premium: data.get('ads_ad_free_for_premium') === 'on',
      });
      toast.success('App settings saved');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save settings';
      toast.error(message);
    }
  };

  const numberFields = [
    {
      key: 'discovery_radius',
      label: 'Discovery Radius (km)',
      hint: 'How far nearby users are searched',
      min: 1,
      max: 500,
      value: settings?.discovery_radius ?? 5,
    },
    {
      key: 'crossing_distance',
      label: 'Crossing Distance (m)',
      hint: 'Distance that counts as a crossing',
      min: 1,
      max: 1000,
      value: settings?.crossing_distance ?? 50,
    },
    {
      key: 'location_update_seconds',
      label: 'Location Update (s)',
      hint: 'Interval between location pings',
      min: 5,
      max: 3600,
      value: settings?.location_update_seconds ?? 30,
    },
  ];

  const adsNumberFields = [
    {
      key: 'ads_feed_slot_every',
      label: 'Ads: feed slot every',
      hint: 'Show one sponsored slot after this many feed items (2-6)',
      min: 2,
      max: 6,
      value: settings?.ads_feed_slot_every ?? 3,
    },
    {
      key: 'ads_reels_slot_every',
      label: 'Ads: reels slot every',
      hint: 'Show one sponsored slot after this many reels (2-6)',
      min: 2,
      max: 6,
      value: settings?.ads_reels_slot_every ?? 3,
    },
    {
      key: 'ads_max_per_session',
      label: 'Ads: max per session',
      hint: 'Maximum ads one user sees in a session (1-50)',
      min: 1,
      max: 50,
      value: settings?.ads_max_per_session ?? 8,
    },
  ];

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
            System Monitor
          </h1>
          <p className="text-xs text-[var(--admin-muted)] mt-1">
            Measured on each request from GET /admin/system. Refreshes every 10 seconds.
          </p>
        </div>

        <div className="bg-[var(--admin-card)] px-4 py-2.5 rounded-xl border border-[var(--admin-border)] flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-[10px] font-medium text-[var(--admin-muted)] uppercase tracking-wider">
              Process Uptime
            </span>
            <span className="text-xs font-semibold text-[var(--admin-text)] font-mono">
              {formatUptime(monitor?.uptimeSeconds)}
            </span>
          </div>
          <div className="h-7 w-px bg-[var(--admin-border)]" />
          {healthy ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#14CA74]/15 border border-[#14CA74]/25 text-[#14CA74] rounded-md text-[11px] font-medium">
              <Zap className="w-3 h-3" />
              Healthy
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FF5A65]/15 border border-[#FF5A65]/25 text-[#FF5A65] rounded-md text-[11px] font-medium">
              <Activity className="w-3 h-3" />
              {notMeasured ? 'No data' : 'Degraded'}
            </div>
          )}
        </div>
      </div>

      {isError && (
        <div className="flex items-center gap-2.5 px-4 py-3 bg-[#FF5A65]/15 border border-[#FF5A65]/25 rounded-xl text-xs font-medium text-[#FF5A65]">
          <Activity className="w-4 h-4 shrink-0" />
          Could not reach /admin/system. Values below are unavailable.
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="bg-[var(--admin-card)] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] rounded-xl p-5 transition-colors"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--admin-muted)] mb-2.5">
              <m.icon className="w-3.5 h-3.5 text-[#CB3CFF]" />
              <span>{m.label}</span>
            </div>
            <h3 className="text-2xl font-bold text-[var(--admin-text)] tracking-tight">{m.value}</h3>
          </div>
        ))}
      </div>

      {/* App settings */}
      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-1">
          <h3 className="text-sm font-semibold text-[var(--admin-text)] flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-[#CB3CFF]" />
            App Settings
          </h3>
          <button
            type="submit"
            form="app-settings-form"
            disabled={updateSettings.isPending || settingsLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#CB3CFF] hover:bg-[#B42CE8] text-[var(--admin-text)] rounded-md text-xs font-medium transition-colors shadow-[0_0_20px_rgba(203,60,255,0.28)] disabled:opacity-40"
          >
            {updateSettings.isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            Save Changes
          </button>
        </div>
        <p className="text-xs text-[var(--admin-muted)] mb-5">
          Stored server-side and applied to the API immediately. Version {settings?.version ?? '—'} ·
          Build {settings?.build_date ?? '—'} · {settings?.environment ?? '—'}
        </p>

        <form
          id="app-settings-form"
          onSubmit={handleSave}
          key={settings ? JSON.stringify(settings) : 'pending'}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {numberFields.map((field) => (
              <div key={field.key}>
                <label className="text-xs font-medium text-[var(--admin-muted)] mb-1.5 block">
                  {field.label}
                </label>
                <input
                  type="number"
                  name={field.key}
                  min={field.min}
                  max={field.max}
                  defaultValue={field.value}
                  className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-xs font-semibold text-[var(--admin-text)] focus:outline-none focus:border-[#CB3CFF]"
                />
                <p className="text-[11px] text-[var(--admin-muted)] mt-1">{field.hint}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
            <label className="flex items-center justify-between gap-4 px-4 py-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-bg)] cursor-pointer hover:border-[var(--admin-border-strong)] transition-colors">
              <div>
                <p className="text-xs font-semibold text-[var(--admin-text)]">Reels</p>
                <p className="text-[11px] text-[var(--admin-muted)]">
                  Allow users to upload and watch reels
                </p>
              </div>
              <input
                type="checkbox"
                name="reels_enabled"
                defaultChecked={settings?.reels_enabled ?? true}
                className="w-4 h-4 accent-[#CB3CFF]"
              />
            </label>

            <label className="flex items-center justify-between gap-4 px-4 py-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-bg)] cursor-pointer hover:border-[var(--admin-border-strong)] transition-colors">
              <div>
                <p className="text-xs font-semibold text-[var(--admin-text)]">Crossings</p>
                <p className="text-[11px] text-[var(--admin-muted)]">Detect and show user crossings</p>
              </div>
              <input
                type="checkbox"
                name="crossings_enabled"
                defaultChecked={settings?.crossings_enabled ?? true}
                className="w-4 h-4 accent-[#CB3CFF]"
              />
            </label>
          </div>

          <div className="mt-6 pt-5 border-t border-[var(--admin-border)]">
            <h4 className="text-xs font-semibold text-[var(--admin-text)]">Ads &amp; Monetization</h4>
            <p className="text-[11px] text-[var(--admin-muted)] mt-1 mb-4">
              Sponsored slot spacing and caps. The mobile app does not show sponsored ads yet.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {adsNumberFields.map((field) => (
                <div key={field.key}>
                  <label className="text-xs font-medium text-[var(--admin-muted)] mb-1.5 block">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    name={field.key}
                    min={field.min}
                    max={field.max}
                    defaultValue={field.value}
                    className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-xs font-semibold text-[var(--admin-text)] focus:outline-none focus:border-[#CB3CFF]"
                  />
                  <p className="text-[11px] text-[var(--admin-muted)] mt-1">{field.hint}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <label className="flex items-center justify-between gap-4 px-4 py-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-bg)] cursor-pointer hover:border-[var(--admin-border-strong)] transition-colors">
                <div>
                  <p className="text-xs font-semibold text-[var(--admin-text)]">Ads enabled</p>
                  <p className="text-[11px] text-[var(--admin-muted)]">
                    Master switch for sponsored campaigns
                  </p>
                </div>
                <input
                  type="checkbox"
                  name="ads_enabled"
                  defaultChecked={settings?.ads_enabled ?? true}
                  className="w-4 h-4 accent-[#CB3CFF]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 px-4 py-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-bg)] cursor-pointer hover:border-[var(--admin-border-strong)] transition-colors">
                <div>
                  <p className="text-xs font-semibold text-[var(--admin-text)]">Ad-free for premium</p>
                  <p className="text-[11px] text-[var(--admin-muted)]">
                    Do not show ads to premium users
                  </p>
                </div>
                <input
                  type="checkbox"
                  name="ads_ad_free_for_premium"
                  defaultChecked={settings?.ads_ad_free_for_premium ?? false}
                  className="w-4 h-4 accent-[#CB3CFF]"
                />
              </label>
            </div>
          </div>
        </form>
      </div>

      {/* Service status */}
      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5">
        <h3 className="text-sm font-semibold text-[var(--admin-text)] mb-1 flex items-center gap-2">
          <Server className="w-4 h-4 text-[#00C2FF]" />
          Core Services
        </h3>
        <p className="text-xs text-[var(--admin-muted)] mb-4">
          Round-trip time of the liveness ping for each dependency.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex items-center gap-3.5 p-3.5 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)]">
            <div className="w-9 h-9 rounded-lg bg-[#CB3CFF]/15 border border-[#CB3CFF]/25 flex items-center justify-center text-[#CB3CFF]">
              <Database className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[var(--admin-text)]">PostgreSQL</p>
              <p className="text-[11px] text-[var(--admin-muted)]">
                {monitor ? `${monitor.dbLatencyMs} ms` : '—'}
              </p>
            </div>
            <StatusPill status={monitor?.dbStatus} />
          </div>

          <div className="flex items-center gap-3.5 p-3.5 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)]">
            <div className="w-9 h-9 rounded-lg bg-[#00C2FF]/15 border border-[#00C2FF]/25 flex items-center justify-center text-[#00C2FF]">
              <Zap className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[var(--admin-text)]">Redis</p>
              <p className="text-[11px] text-[var(--admin-muted)]">
                {monitor ? `${monitor.redisLatencyMs} ms` : '—'}
              </p>
            </div>
            <StatusPill status={monitor?.redisStatus} />
          </div>

          <div className="flex items-center gap-3.5 p-3.5 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)]">
            <div className="w-9 h-9 rounded-lg bg-[#14CA74]/15 border border-[#14CA74]/25 flex items-center justify-center text-[#14CA74]">
              <Activity className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[var(--admin-text)]">WebSocket Hub</p>
              <p className="text-[11px] text-[var(--admin-muted)]">
                {monitor ? `${monitor.websockets} live connections` : '—'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 p-3.5 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)]">
            <div className="w-9 h-9 rounded-lg bg-[var(--admin-elevated)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-muted)]">
              <Clock className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[var(--admin-text)]">API Process</p>
              <p className="text-[11px] text-[var(--admin-muted)]">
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
