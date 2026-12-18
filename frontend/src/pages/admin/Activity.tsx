import { useState, useMemo } from 'react';
import { Activity, Terminal, Download, Search, ArrowUpRight } from 'lucide-react';
import { useAdminLogs } from '../../hooks/useAdmin';
import { useAdminStore } from '../../stores/adminStore';

interface AdminLogRow {
  created_at: string;
  username?: string;
  action_type?: string;
  details?: unknown;
}

export function ActivityPage() {
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading } = useAdminLogs(page, pageSize);
  const activities = useAdminStore((state) => state.activities);

  const filteredLogs = useMemo(() => {
    const logs = (data?.items ?? []) as AdminLogRow[];
    const query = searchQuery.trim().toLowerCase();
    if (!query) return logs;
    return logs.filter((log) => {
      const details =
        typeof log.details === 'string' ? log.details : JSON.stringify(log.details ?? '');
      return `${log.action_type ?? ''} ${log.username ?? ''} ${details}`
        .toLowerCase()
        .includes(query);
    });
  }, [data?.items, searchQuery]);

  const handleExport = () => {
    const header = ['created_at', 'username', 'action_type', 'details'];
    const escape = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = filteredLogs.map((log) =>
      [
        escape(log.created_at),
        escape(log.username),
        escape(log.action_type),
        escape(
          typeof log.details === 'string' ? log.details : JSON.stringify(log.details ?? '')
        ),
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `locolive-activity-page-${page}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
            System Logs
          </h1>
          <p className="text-xs text-[var(--admin-muted)] mt-1">
            Audit trail and operational event history.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--admin-card)] hover:bg-[#101E45] border border-[var(--admin-border-strong)] rounded-md text-xs font-medium text-[var(--admin-text)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5 text-[var(--admin-muted)]" />
            <span>Export Archive</span>
          </button>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#14CA74]/15 border border-[#14CA74]/25 text-[#14CA74] rounded-md">
            <span className="w-1.5 h-1.5 rounded-full bg-[#14CA74] animate-pulse" />
            <span className="text-[11px] font-medium uppercase tracking-wider">Streaming</span>
          </div>
        </div>
      </div>

      {/* Control Bar */}
      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--admin-muted)]" />
          <input
            type="text"
            placeholder="Search events, users, or endpoints..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-xs text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF]"
          />
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md">
          <span className="w-1.5 h-1.5 rounded-full bg-[#14CA74] animate-pulse" />
          <span className="text-[11px] font-medium text-[var(--admin-muted)]">
            {activities.length} live events this session
          </span>
        </div>
      </div>

      {/* Log Terminal UI */}
      <div className="bg-[var(--admin-card)] rounded-xl border border-[var(--admin-border)] overflow-hidden flex flex-col min-h-[58vh]">
        <div className="flex items-center gap-2 px-5 py-3.5 bg-[var(--admin-bg)] border-b border-[var(--admin-border)]">
          <Terminal className="w-4 h-4 text-[#CB3CFF]" />
          <span className="text-xs font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
            Live Kernel Output
          </span>
          <div className="flex gap-1.5 ml-auto">
            <div className="w-2.5 h-2.5 rounded-full bg-[#FF5A65]/40" />
            <div className="w-2.5 h-2.5 rounded-full bg-amber-400/40" />
            <div className="w-2.5 h-2.5 rounded-full bg-[#14CA74]/40" />
          </div>
        </div>

        <div className="flex-1 p-5 font-mono text-xs overflow-y-auto space-y-2 no-scrollbar bg-[var(--admin-bg)]/60">
          {isLoading ? (
            <div className="flex items-center gap-2 text-[var(--admin-muted)] animate-pulse">
              <span className="text-[#CB3CFF]">$</span>
              <span>Fetching historical event sequence...</span>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-16 text-center text-[var(--admin-muted)]">
              <Activity className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No log entries found for the selected criteria.</p>
            </div>
          ) : (
            filteredLogs.map((log, i: number) => {
              const action = String(log.action_type || '');
              const isError =
                action.includes('ban') || action.includes('delete') || action.includes('revoke');
              const isWarn = action.includes('flag') || action.includes('report');

              return (
                <div
                  key={i}
                  className="group flex items-center gap-3 p-2 hover:bg-[var(--admin-elevated)] rounded-md transition-colors border-l-2 border-transparent hover:border-[#CB3CFF]"
                >
                  <span className="text-[var(--admin-muted)] shrink-0 select-none">
                    [{new Date(log.created_at).toLocaleTimeString([], { hour12: false })}]
                  </span>
                  <span
                    className={`shrink-0 font-semibold uppercase text-[10px] tracking-wider px-2 py-0.5 rounded border ${
                      isError
                        ? 'bg-[#FF5A65]/15 text-[#FF5A65] border-[#FF5A65]/25'
                        : isWarn
                        ? 'bg-amber-500/15 text-amber-400 border-amber-500/25'
                        : 'bg-[#00C2FF]/15 text-[#00C2FF] border-[#00C2FF]/25'
                    }`}
                  >
                    {log.action_type?.includes('admin') ? 'ADMIN' : 'INFO'}
                  </span>
                  <div className="flex-1 min-w-0 truncate">
                    <span className="text-[var(--admin-text)] font-semibold mr-2">{log.action_type}:</span>
                    <span className="text-[var(--admin-muted)]">
                      {typeof log.details === 'string' ? log.details : JSON.stringify(log.details)}
                    </span>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--admin-muted)] opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              );
            })
          )}
          <div className="flex items-center gap-2 text-[#CB3CFF] animate-pulse pt-1">
            <span>_</span>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[var(--admin-bg)] border-t border-[var(--admin-border)] flex items-center justify-between">
          <p className="text-[11px] font-medium text-[var(--admin-muted)]">
            SYSTEM: ONLINE · AUDIT STREAM ACTIVE
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="text-xs font-medium text-[var(--admin-text)] hover:text-[#CB3CFF] transition-colors disabled:opacity-30"
            >
              Previous
            </button>
            <span className="text-[11px] font-medium text-[var(--admin-muted)]">PAGE {page}</span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              className="text-xs font-medium text-[var(--admin-text)] hover:text-[#CB3CFF] transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ActivityPage;
