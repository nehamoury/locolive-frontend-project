import { useState } from 'react';
import { Check, Ban, User, ShieldAlert, Eye, X, AlertCircle } from 'lucide-react';
import { useAdminReports, useAdminUserAction } from '../../hooks/useAdmin';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import adminApi from '../../services/adminApi';
import toast from 'react-hot-toast';
import { nullString } from '../../utils/string';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';

export function Reports() {
  const [page] = useState(1);
  const [pageSize] = useState(15);
  const [filter, setFilter] = useState<'all' | 'pending' | 'resolved'>('pending');
  const [detailReport, setDetailReport] = useState<any | null>(null);
  const [banTarget, setBanTarget] = useState<{ reportId: string; userId: string } | null>(null);
  const queryClient = useQueryClient();

  const resolvedParam = filter === 'all' ? undefined : filter === 'resolved';
  const { data, isLoading, isError, refetch } = useAdminReports(resolvedParam, page, pageSize);

  const resolveMutation = useMutation({
    mutationFn: (id: string) => adminApi.resolveReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] });
      toast.success('Report resolved successfully');
    },
  });

  const ignoreMutation = useMutation({
    mutationFn: (id: string) => adminApi.ignoreReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] });
      toast.success('Report dismissed');
    },
  });

  const userActionMutation = useAdminUserAction();

  const handleResolve = (id: string) => {
    resolveMutation.mutate(id);
  };

  const confirmBanAndResolve = async () => {
    if (!banTarget) return;
    try {
      await userActionMutation.mutateAsync({ userId: banTarget.userId, action: 'ban' });
      resolveMutation.mutate(banTarget.reportId);
      setBanTarget(null);
    } catch {
      toast.error('Failed to ban user');
    }
  };

  const reports = data?.items || [];
  const total = data?.total || 0;

  if (isError) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 rounded-xl bg-[#FF5A65]/15 border border-[#FF5A65]/25 flex items-center justify-center mb-4">
          <AlertCircle className="w-6 h-6 text-[#FF5A65]" />
        </div>
        <h2 className="text-lg font-semibold text-[var(--admin-text)]">Failed to load reports</h2>
        <button
          onClick={() => refetch()}
          className="mt-4 px-4 py-2 bg-[var(--admin-card)] border border-[var(--admin-border)] hover:border-[#CB3CFF] rounded-md text-xs font-medium text-[var(--admin-text)] transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
            Moderation Desk
          </h1>
          <p className="text-xs text-[var(--admin-muted)] mt-1">
            Review flagged content and maintain community safety.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-lg gap-1">
          {[
            { key: 'pending' as const, label: 'Queue' },
            { key: 'resolved' as const, label: 'Resolved' },
            { key: 'all' as const, label: 'All' },
          ].map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#CB3CFF] text-[var(--admin-text)] shadow-[0_0_16px_rgba(203,60,255,0.28)]'
                    : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary Card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5">
          <p className="text-xs font-medium text-[var(--admin-muted)] mb-2">Reports in this view</p>
          <h3 className="text-2xl font-bold text-[var(--admin-text)] tracking-tight">{total}</h3>
        </div>
      </div>

      {/* Reports Table */}
      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-2 border-[#CB3CFF]/25 border-t-[#CB3CFF] rounded-full animate-spin" />
            <p className="text-xs font-medium text-[var(--admin-muted)]">Scanning database...</p>
          </div>
        ) : reports.length === 0 ? (
          <div className="p-14 text-center">
            <div className="w-11 h-11 bg-[#14CA74]/15 border border-[#14CA74]/25 rounded-xl flex items-center justify-center mx-auto mb-3">
              <Check className="w-5 h-5 text-[#14CA74]" />
            </div>
            <h3 className="text-sm font-semibold text-[var(--admin-text)]">Queue is Clear</h3>
            <p className="text-xs text-[var(--admin-muted)] max-w-xs mx-auto mt-1">
              All reported items have been handled. Great job keeping the community safe.
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[var(--admin-bg)] border-b border-[var(--admin-border)]">
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                    Reporter
                  </th>
                  <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                    Flagged Entity
                  </th>
                  <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                    Reason
                  </th>
                  <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                    Risk
                  </th>
                  <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                    Incident Date
                  </th>
                  <th className="text-right px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {reports.map((report) => {
                  const reporterUsername =
                    nullString(report.reporter_username) ||
                    nullString(report.reporter?.username) ||
                    'Unknown';
                  const targetUsername =
                    nullString(report.target_username) ||
                    nullString(report.reported?.username) ||
                    'Unknown';
                  const targetId = String(report.target_id || report.reported?.id || '');
                  const riskLevel =
                    Number(report.priority_score) > 5
                      ? 'critical'
                      : Number(report.priority_score) > 2
                      ? 'high'
                      : 'low';

                  return (
                    <tr key={report.id} className="group hover:bg-[var(--admin-elevated)]/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[var(--admin-elevated)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-muted)]">
                            <User className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-semibold text-[var(--admin-text)]">
                            @{reporterUsername}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#FF5A65]/15 border border-[#FF5A65]/25 flex items-center justify-center text-[#FF5A65]">
                            <ShieldAlert className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="text-xs font-semibold text-[var(--admin-text)]">
                              @{targetUsername}
                            </span>
                            <p className="text-[10px] font-medium text-[#CB3CFF] uppercase tracking-wide">
                              {String(nullString(report.target_type) || 'user_profile')}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <p
                          className="text-xs text-[var(--admin-muted)] line-clamp-1 max-w-[220px]"
                          title={nullString(report.reason)}
                        >
                          {nullString(report.reason)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium border uppercase ${
                            riskLevel === 'critical'
                              ? 'bg-[#FF5A65]/20 text-[#FF5A65] border-[#FF5A65]/30'
                              : riskLevel === 'high'
                              ? 'bg-amber-500/15 text-amber-400 border-amber-500/25'
                              : 'bg-[var(--admin-elevated)] text-[var(--admin-muted)] border-[var(--admin-border)]'
                          }`}
                        >
                          {riskLevel}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="text-xs text-[var(--admin-muted)]">
                          {report.created_at
                            ? new Date(String(nullString(report.created_at))).toLocaleDateString()
                            : 'N/A'}
                        </p>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailReport(report)}
                            className="w-8 h-8 flex items-center justify-center bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:border-[#CB3CFF] transition-colors"
                            title="View report details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolve(report.id)}
                            className="w-8 h-8 flex items-center justify-center bg-[#14CA74]/15 border border-[#14CA74]/25 text-[#14CA74] rounded-md hover:bg-[#14CA74] hover:text-[var(--admin-text)] transition-colors"
                            title="Resolve report"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => ignoreMutation.mutate(report.id)}
                            disabled={ignoreMutation.isPending}
                            className="w-8 h-8 flex items-center justify-center bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-muted)] rounded-md hover:text-[var(--admin-text)] hover:border-[var(--admin-border-strong)] transition-colors disabled:opacity-40"
                            title="Dismiss report"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setBanTarget({ reportId: report.id, userId: targetId })}
                            className="w-8 h-8 flex items-center justify-center bg-[#FF5A65]/15 border border-[#FF5A65]/25 text-[#FF5A65] rounded-md hover:bg-[#FF5A65] hover:text-[var(--admin-text)] transition-colors"
                            title="Ban user and resolve"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Report Details Modal */}
      {detailReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] w-full max-w-lg rounded-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--admin-border)]">
              <h3 className="text-base font-semibold text-[var(--admin-text)]">Report Details</h3>
              <button
                type="button"
                onClick={() => setDetailReport(null)}
                className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] font-medium text-[var(--admin-muted)] mb-1">Reporter</p>
                  <p className="font-semibold text-[var(--admin-text)]">
                    @
                    {nullString(detailReport.reporter_username) ||
                      nullString(detailReport.reporter?.username) ||
                      'Unknown'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--admin-muted)] mb-1">Reported Entity</p>
                  <p className="font-semibold text-[var(--admin-text)]">
                    @
                    {nullString(detailReport.target_username) ||
                      nullString(detailReport.reported?.username) ||
                      'Unknown'}
                    <span className="ml-2 text-[10px] text-[#CB3CFF] uppercase">
                      {nullString(detailReport.target_type) || 'unknown'}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--admin-muted)] mb-1">Reason</p>
                  <p className="font-semibold text-[var(--admin-text)]">
                    {nullString(detailReport.reason) || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--admin-muted)] mb-1">Priority Score</p>
                  <p className="font-semibold text-[var(--admin-text)]">
                    {Number(detailReport.priority_score) || 0}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--admin-muted)] mb-1">Status</p>
                  <p className="font-semibold text-[var(--admin-text)]">
                    {detailReport.is_resolved ? 'Resolved' : 'Pending'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[var(--admin-muted)] mb-1">Created</p>
                  <p className="font-semibold text-[var(--admin-text)]">
                    {detailReport.created_at
                      ? new Date(String(detailReport.created_at)).toLocaleString()
                      : '—'}
                  </p>
                </div>
              </div>

              <div className="bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg p-3">
                <p className="text-[11px] font-medium text-[var(--admin-muted)] mb-1">Description</p>
                <p className="text-[var(--admin-muted)] whitespace-pre-wrap">
                  {nullString(detailReport.description) || 'No description provided.'}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium text-[var(--admin-muted)] mb-1">Report ID</p>
                <p className="text-[11px] font-mono text-[var(--admin-muted)] break-all">{detailReport.id}</p>
              </div>
            </div>

            {!detailReport.is_resolved && (
              <div className="px-5 pb-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    handleResolve(detailReport.id);
                    setDetailReport(null);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#14CA74] hover:bg-[#11b567] text-[var(--admin-text)] rounded-md text-xs font-medium transition-colors"
                >
                  <Check className="w-3.5 h-3.5" /> Mark Resolved
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBanTarget({
                      reportId: detailReport.id,
                      userId: String(detailReport.target_id || detailReport.reported?.id || ''),
                    });
                    setDetailReport(null);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FF5A65] hover:bg-[#e04b56] text-[var(--admin-text)] rounded-md text-xs font-medium transition-colors"
                >
                  <Ban className="w-3.5 h-3.5" /> Ban & Resolve
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={banTarget !== null}
        title="Ban user and resolve report?"
        description="This will ban the reported user account and mark the report as resolved."
        confirmLabel="Ban & Resolve"
        danger
        busy={userActionMutation.isPending}
        onCancel={() => setBanTarget(null)}
        onConfirm={confirmBanAndResolve}
      />
    </div>
  );
}

export default Reports;
