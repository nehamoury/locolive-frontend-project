import { useEffect, useMemo, useState } from 'react';
import { KeyRound, Loader2, Lock, RotateCcw, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminPermission, useAdminRoles, useUpdateAdminRole } from '../../hooks/useAdmin';

const SUPER_ROLES = ['admin', 'super_admin'];

const ROLE_INFO: Record<string, { label: string; description: string }> = {
  admin: { label: 'Admin (legacy)', description: 'Full access to every section. Cannot be edited.' },
  super_admin: { label: 'Super Admin', description: 'Full access to every section. Cannot be edited.' },
  moderator: { label: 'Moderator', description: 'Reports, content moderation and user support.' },
  support_admin: { label: 'Support Admin', description: 'Looks up users and handles support notes.' },
  content_admin: { label: 'Content Admin', description: 'Manages posts, reels and categories.' },
  analytics_admin: { label: 'Analytics Admin', description: 'Reads analytics and exports reports.' },
  ads_manager: { label: 'Ads Manager', description: 'Runs sponsored campaigns and ad networks.' },
};

const GROUP_LABELS: Record<string, string> = {
  users: 'Users',
  content: 'Content',
  reports: 'Reports',
  notifications: 'Notifications',
  analytics: 'Analytics',
  admins: 'Admins',
  settings: 'Settings',
  logs: 'Logs',
  system: 'System',
  ads: 'Ads',
};

function roleLabel(role: string) {
  return ROLE_INFO[role]?.label ?? role.replace(/_/g, ' ');
}

function roleDescription(role: string) {
  return ROLE_INFO[role]?.description ?? 'Admin panel role.';
}

function sorted(permissions: string[]) {
  return [...permissions].sort().join(',');
}

export function Roles() {
  const { data, isLoading, isError } = useAdminRoles();
  const updateRole = useUpdateAdminRole();
  const canManage = useAdminPermission()('admins.manage');

  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!data) return;
    const next: Record<string, string[]> = {};
    data.roles.forEach((row) => {
      next[row.role] = [...row.permissions];
    });
    setDraft(next);
    setSelected((current) => {
      if (current && next[current]) return current;
      const editable = data.roles.find((row) => !SUPER_ROLES.includes(row.role));
      return editable?.role ?? data.roles[0]?.role ?? null;
    });
  }, [data]);

  const orderedRoles = useMemo(() => {
    if (!data) return [];
    return [...data.roles].sort((a, b) => {
      const superA = SUPER_ROLES.includes(a.role) ? 0 : 1;
      const superB = SUPER_ROLES.includes(b.role) ? 0 : 1;
      if (superA !== superB) return superA - superB;
      return a.role.localeCompare(b.role);
    });
  }, [data]);

  const groups = useMemo(() => {
    const catalogue = data?.catalogue ?? [];
    const map = new Map<string, string[]>();
    catalogue.forEach((permission) => {
      const group = permission.split('.')[0];
      const list = map.get(group) ?? [];
      list.push(permission);
      map.set(group, list);
    });
    return Array.from(map.entries());
  }, [data]);

  const saved = useMemo(() => {
    const map: Record<string, string[]> = {};
    data?.roles.forEach((row) => {
      map[row.role] = row.permissions;
    });
    return map;
  }, [data]);

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-[#CB3CFF]" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-6">
        <div className="max-w-md mx-auto bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-6 text-center">
          <KeyRound className="w-8 h-8 text-[#CB3CFF] mx-auto mb-3" />
          <h2 className="text-base font-semibold text-[var(--admin-text)]">Could not load roles</h2>
          <p className="mt-1 text-[13px] text-[var(--admin-muted)]">
            The role list did not load. Reload the page to try again.
          </p>
        </div>
      </div>
    );
  }

  const role = selected ?? orderedRoles[0]?.role ?? '';
  const current = draft[role] ?? [];
  const isSuper = SUPER_ROLES.includes(role);
  const readOnly = isSuper || !canManage;
  const isDirty = sorted(current) !== sorted(saved[role] ?? []);

  const toggle = (permission: string) => {
    if (readOnly) return;
    setDraft((prev) => {
      const list = prev[role] ?? [];
      const next = list.includes(permission)
        ? list.filter((item) => item !== permission)
        : [...list, permission];
      return { ...prev, [role]: next };
    });
  };

  const setGroup = (permissions: string[], checked: boolean) => {
    if (readOnly) return;
    setDraft((prev) => {
      const list = prev[role] ?? [];
      const next = checked
        ? Array.from(new Set([...list, ...permissions]))
        : list.filter((item) => !permissions.includes(item));
      return { ...prev, [role]: next };
    });
  };

  const reset = () => {
    setDraft((prev) => ({ ...prev, [role]: [...(saved[role] ?? [])] }));
  };

  const save = async () => {
    try {
      await updateRole.mutateAsync({ role, permissions: current });
      toast.success(`${roleLabel(role)} permissions saved`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save permissions';
      toast.error(message);
    }
  };

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
            Roles &amp; Permissions
          </h1>
          <p className="text-xs text-[var(--admin-muted)] mt-1">
            Choose what each admin role can do. The API checks the same permissions on every request.
          </p>
        </div>
        {!canManage && (
          <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-[11px] font-medium bg-[#FFB020]/15 border border-[#FFB020]/25 text-[#FFB020]">
            <Lock className="w-3.5 h-3.5" />
            Read-only: your role cannot change permissions
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
        {/* Role list */}
        <div className="lg:col-span-1 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-2">
          {orderedRoles.map((row) => {
            const active = row.role === role;
            const count = (draft[row.role] ?? []).length;
            return (
              <button
                key={row.role}
                type="button"
                onClick={() => setSelected(row.role)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                  active
                    ? 'bg-[var(--admin-elevated)] text-[var(--admin-text)] border-l-2 border-[#CB3CFF]'
                    : 'text-[var(--admin-muted)] hover:bg-[var(--admin-bg)] hover:text-[var(--admin-text)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{roleLabel(row.role)}</span>
                  {SUPER_ROLES.includes(row.role) && <Lock className="w-3 h-3 shrink-0" />}
                </div>
                <p className="text-[11px] mt-0.5 opacity-80">
                  {count} of {data.catalogue.length} permissions
                </p>
              </button>
            );
          })}
        </div>

        {/* Permission editor */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[var(--admin-text)] flex items-center gap-2">
                  {roleLabel(role)}
                  {isSuper && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-[#CB3CFF]/15 border border-[#CB3CFF]/25 text-[#CB3CFF]">
                      <Lock className="w-3 h-3" />
                      Locked
                    </span>
                  )}
                  {isDirty && !readOnly && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-[#FFB020]/15 border border-[#FFB020]/25 text-[#FFB020]">
                      Unsaved
                    </span>
                  )}
                </h2>
                <p className="text-[11px] text-[var(--admin-muted)] mt-0.5">{roleDescription(role)}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={reset}
                  disabled={readOnly || !isDirty}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] rounded-md text-xs font-medium text-[var(--admin-text)] transition-colors disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={save}
                  disabled={readOnly || !isDirty || updateRole.isPending}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#CB3CFF] hover:bg-[#B42CE8] text-[var(--admin-text)] rounded-md text-xs font-medium transition-colors shadow-[0_0_20px_rgba(203,60,255,0.28)] disabled:opacity-40"
                >
                  {updateRole.isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  Save changes
                </button>
              </div>
            </div>

            {isSuper && (
              <p className="mt-3 text-[11px] text-[var(--admin-muted)]">
                Super admin roles always receive every permission. Change permissions on another role.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groups.map(([group, permissions]) => {
              const allChecked = permissions.every((permission) => current.includes(permission));
              return (
                <div
                  key={group}
                  className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-semibold text-[var(--admin-text)]">
                      {GROUP_LABELS[group] ?? group}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setGroup(permissions, !allChecked)}
                      disabled={readOnly}
                      className="text-[11px] font-medium text-[#CB3CFF] hover:text-[#B42CE8] disabled:opacity-40"
                    >
                      {allChecked ? 'Clear all' : 'Select all'}
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {permissions.map((permission) => (
                      <label
                        key={permission}
                        className={`flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-md transition-colors ${
                          readOnly ? 'opacity-70' : 'cursor-pointer hover:bg-[var(--admin-bg)]'
                        }`}
                      >
                        <span className="text-[11px] text-[var(--admin-text)] font-mono">
                          {permission.split('.').slice(1).join('.')}
                        </span>
                        <input
                          type="checkbox"
                          checked={current.includes(permission)}
                          onChange={() => toggle(permission)}
                          disabled={readOnly}
                          className="w-4 h-4 accent-[#CB3CFF]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Roles;
