import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAdminMe } from '../../hooks/useAdmin';

interface AdminPermissionGateProps {
  permission: string;
  children: ReactNode;
}

/**
 * Hides routes the current admin may not use.
 *
 * This is navigation polish only: the API enforces the same permission with
 * requirePermission, so a hand-typed URL cannot bypass it.
 */
export function AdminPermissionGate({ permission, children }: AdminPermissionGateProps) {
  const { data, isLoading, isError } = useAdminMe();

  if (isLoading) {
    return <div className="p-6 text-sm text-[var(--admin-muted)]">Checking permissions…</div>;
  }

  if (isError || !data) {
    return (
      <div className="p-6 text-sm text-[var(--admin-muted)]">
        Could not load your admin permissions. Reload the page or sign in again.
      </div>
    );
  }

  const allowed = data.is_super_admin || data.permissions.includes(permission);
  if (!allowed) {
    return (
      <div className="p-6">
        <div className="max-w-md mx-auto bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-6 text-center">
          <ShieldAlert className="w-8 h-8 text-[#CB3CFF] mx-auto mb-3" />
          <h2 className="text-base font-semibold text-[var(--admin-text)]">No access to this section</h2>
          <p className="mt-1 text-[13px] text-[var(--admin-muted)]">
            Your role does not include the <span className="font-mono text-[var(--admin-text)]">{permission}</span> permission.
          </p>
          <Link
            to="/admin"
            className="inline-block mt-4 px-3.5 py-2 rounded-md text-[13px] font-medium bg-[var(--admin-elevated)] text-[var(--admin-text)] hover:bg-[var(--admin-border)] transition-colors"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export default AdminPermissionGate;
