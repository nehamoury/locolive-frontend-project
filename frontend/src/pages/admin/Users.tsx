import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight, UserPlus, Download, AlertCircle } from 'lucide-react';
import { UserTable } from '../../components/admin/UserTable';
import { useAdminUsers, useAdminUserAction } from '../../hooks/useAdmin';
import { useDebounce } from '../../hooks/useDebounce';
import { UserDetailsModal } from '../../components/admin/UserDetailsModal';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';

const STATUS_FILTERS = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'banned', label: 'Banned' },
  { value: 'staff', label: 'Staff / Admins' },
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number]['value'];

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function Users() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [pendingAction, setPendingAction] = useState<{ userId: string; action: string } | null>(null);

  const { data, isLoading, isError, refetch } = useAdminUsers(
    page,
    pageSize,
    debouncedSearch.trim() || undefined
  );
  const actionMutation = useAdminUserAction();

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    setSearchQuery(searchParams.get('q') ?? '');
  }, [searchParams]);

  const handleAction = (userId: string, action: string) => {
    setPendingAction({ userId, action });
  };

  const confirmPendingAction = async () => {
    if (!pendingAction) return;
    try {
      await actionMutation.mutateAsync(pendingAction);
      setPendingAction(null);
    } catch (err: any) {
      const message = err?.response?.data?.error || err?.message || 'Action failed';
      alert(`Failed to ${pendingAction.action}: ${message}`);
    }
  };

  const users = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const displayUsers = useMemo(() => {
    switch (statusFilter) {
      case 'active':
        return users.filter((u) => !u.is_banned);
      case 'banned':
        return users.filter((u) => u.is_banned);
      case 'staff':
        return users.filter((u) => u.role === 'admin' || u.role === 'super_admin' || u.role === 'moderator');
      default:
        return users;
    }
  }, [users, statusFilter]);

  const handleExportCsv = () => {
    const header = ['id', 'username', 'full_name', 'email', 'role', 'status', 'is_banned', 'created_at'];
    const rows = displayUsers.map((u) =>
      [
        csvCell(u.id),
        csvCell(u.username),
        csvCell(u.full_name),
        csvCell(u.email),
        csvCell(u.role),
        csvCell(u.status),
        csvCell(u.is_banned),
        csvCell(u.created_at),
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `locolive-users-page-${page}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (isError) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 rounded-xl bg-[#FF5A65]/15 border border-[#FF5A65]/25 flex items-center justify-center mb-4">
          <AlertCircle className="w-6 h-6 text-[#FF5A65]" />
        </div>
        <h2 className="text-lg font-semibold text-[var(--admin-text)]">Failed to connect to User Service</h2>
        <button
          onClick={() => refetch()}
          className="mt-4 px-4 py-2 bg-[var(--admin-card)] border border-[var(--admin-border)] hover:border-[#CB3CFF] rounded-md text-xs font-medium text-[var(--admin-text)] transition-colors"
        >
          Reconnect
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
            User Management
          </h1>
          <p className="text-xs text-[var(--admin-muted)] mt-1">
            Monitor, moderate and manage all platform participants.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={displayUsers.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--admin-card)] hover:bg-[#101E45] border border-[var(--admin-border-strong)] rounded-md text-xs font-medium text-[var(--admin-text)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5 text-[var(--admin-muted)]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/admins')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#CB3CFF] hover:bg-[#B42CE8] rounded-md text-xs font-medium text-[var(--admin-text)] transition-colors shadow-[0_0_20px_rgba(203,60,255,0.28)]"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Internal Admin</span>
          </button>
        </div>
      </div>

      {/* Control Bar */}
      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--admin-muted)]" />
          <input
            type="text"
            placeholder="Search by username, email or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-xs text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg gap-1">
            {STATUS_FILTERS.map((option) => {
              const active = statusFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStatusFilter(option.value)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[var(--admin-elevated)] text-[var(--admin-text)] border border-[var(--admin-border-strong)]'
                      : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)] border border-transparent'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <span className="text-[11px] font-medium text-[var(--admin-muted)] px-2">
            {displayUsers.length} on this page
          </span>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl overflow-hidden">
        <UserTable
          users={displayUsers}
          isLoading={isLoading}
          onAction={handleAction}
          onView={(user) => setSelectedUser(user)}
        />

        {/* Empty State */}
        {!isLoading && displayUsers.length === 0 && (
          <div className="p-14 text-center">
            <div className="w-11 h-11 bg-[var(--admin-elevated)] border border-[var(--admin-border)] rounded-xl flex items-center justify-center mx-auto mb-3">
              <Search className="w-5 h-5 text-[#CB3CFF]" />
            </div>
            <h3 className="text-sm font-semibold text-[var(--admin-text)]">No matches found</h3>
            <p className="text-xs text-[var(--admin-muted)] max-w-xs mx-auto mt-1">
              {searchQuery
                ? `We couldn't find any users matching "${searchQuery}".`
                : 'No users match the selected status filter.'}
            </p>
          </div>
        )}
      </div>

      {/* Pagination Container */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4">
        <p className="text-xs text-[var(--admin-muted)]">
          Showing{' '}
          <span className="text-[var(--admin-text)] font-semibold">
            {total === 0 ? 0 : (page - 1) * pageSize + 1}
          </span>{' '}
          -{' '}
          <span className="text-[var(--admin-text)] font-semibold">{Math.min(page * pageSize, total)}</span> of{' '}
          <span className="text-[var(--admin-text)] font-semibold">{total}</span> users
        </p>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1 || isLoading}
            className="w-8 h-8 flex items-center justify-center bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:border-[var(--admin-border-strong)] disabled:opacity-30 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1">
            {[...Array(Math.min(totalPages, 5))].map((_, i) => {
              const pageNum =
                page <= 3
                  ? i + 1
                  : page >= totalPages - 2
                  ? totalPages - 4 + i
                  : page - 2 + i;
              if (pageNum <= 0 || pageNum > totalPages) return null;

              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setPage(pageNum)}
                  className={`w-8 h-8 rounded-md text-xs font-medium transition-colors ${
                    page === pageNum
                      ? 'bg-[#CB3CFF] text-[var(--admin-text)]'
                      : 'bg-[var(--admin-card)] border border-[var(--admin-border)] text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:border-[var(--admin-border-strong)]'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages || isLoading}
            className="w-8 h-8 flex items-center justify-center bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:border-[var(--admin-border-strong)] disabled:opacity-30 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedUser && (
        <UserDetailsModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onAction={handleAction}
        />
      )}

      {/* Action Confirmation */}
      <ConfirmDialog
        open={pendingAction !== null}
        title={`Confirm ${pendingAction?.action.replace(/_/g, ' ') || 'action'}`}
        description="Are you sure you want to apply this action to the selected user?"
        confirmLabel="Confirm"
        danger={
          pendingAction?.action === 'ban' ||
          pendingAction?.action === 'soft_delete' ||
          pendingAction?.action === 'demote_user'
        }
        busy={actionMutation.isPending}
        onCancel={() => setPendingAction(null)}
        onConfirm={confirmPendingAction}
      />
    </div>
  );
}

export default Users;
