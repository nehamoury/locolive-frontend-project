import { Eye, Ban, Trash2, Shield, MoreHorizontal, UserCheck, ShieldAlert, ShieldCheck, ShieldOff } from 'lucide-react';
import type { AdminUser } from '../../types/admin';
import { nullString } from '../../utils/string';
import { getMediaUrl } from '../../utils/media';

interface UserTableProps {
  users: AdminUser[];
  isLoading?: boolean;
  onView?: (user: AdminUser) => void;
  onAction?: (userId: string, action: string) => void;
}

export function UserTable({ users, isLoading, onView, onAction }: UserTableProps) {
  if (isLoading) {
    return (
      <div className="w-full">
        <div className="bg-[var(--admin-bg)] border-b border-[var(--admin-border)] px-6 py-3.5 grid grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-3 bg-[var(--admin-border)] rounded w-20 animate-pulse" />
          ))}
        </div>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="px-6 py-4 border-b border-[var(--admin-border)] grid grid-cols-6 gap-4 items-center">
            <div className="flex items-center gap-3 col-span-1">
              <div className="w-9 h-9 bg-[var(--admin-border)] rounded-full animate-pulse" />
              <div className="space-y-2">
                <div className="h-3 bg-[var(--admin-border)] rounded w-24 animate-pulse" />
                <div className="h-2.5 bg-[var(--admin-elevated)] rounded w-16 animate-pulse" />
              </div>
            </div>
            <div className="h-5 bg-[var(--admin-border)] rounded w-16 animate-pulse" />
            <div className="h-3.5 bg-[var(--admin-border)] rounded w-28 animate-pulse" />
            <div className="h-5 bg-[var(--admin-border)] rounded w-14 animate-pulse" />
            <div className="h-3.5 bg-[var(--admin-border)] rounded w-20 animate-pulse" />
            <div className="h-8 bg-[var(--admin-border)] rounded-md w-16 animate-pulse justify-self-end" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-[var(--admin-bg)] border-b border-[var(--admin-border)]">
            <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
              Subscriber
            </th>
            <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
              Status
            </th>
            <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
              Communication
            </th>
            <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
              Authority
            </th>
            <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
              Enrolled
            </th>
            <th className="text-right px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--admin-border)]">
          {users.map((user) => {
            const fullName = nullString(user.full_name);
            const username = nullString(user.username);
            const email = nullString(user.email);
            const avatar = getMediaUrl(nullString(user.avatar_url));
            const initial = (fullName || username || '?')[0]?.toUpperCase();
            const isStaff = user.role === 'admin' || user.role === 'super_admin';

            return (
              <tr
                key={user.id}
                className="group hover:bg-[var(--admin-elevated)]/70 transition-colors"
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      <div className="w-9 h-9 rounded-full overflow-hidden bg-gradient-to-br from-[#CB3CFF] to-[#00C2FF] flex items-center justify-center">
                        {avatar ? (
                          <img src={avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs font-semibold text-[var(--admin-text)]">{initial}</span>
                        )}
                      </div>
                      {user.status === 'online' && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-[#14CA74] border-2 border-[var(--admin-card)] rounded-full" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[var(--admin-text)] leading-tight truncate">
                        {fullName || username}
                      </p>
                      <p className="text-[11px] text-[var(--admin-muted)] mt-0.5 truncate">@{username}</p>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-3.5">
                  {user.is_banned ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FF5A65]/15 text-[#FF5A65] border border-[#FF5A65]/25 rounded-md text-[11px] font-medium">
                      <Ban className="w-3 h-3" />
                      Banned
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#14CA74]/15 text-[#14CA74] border border-[#14CA74]/25 rounded-md text-[11px] font-medium">
                      <UserCheck className="w-3 h-3" />
                      Active
                    </span>
                  )}
                </td>

                <td className="px-4 py-3.5">
                  <p className="text-xs font-medium text-[var(--admin-muted)] truncate max-w-[180px]">
                    {email || '—'}
                  </p>
                  <p className="text-[10px] text-[var(--admin-muted)] mt-0.5">Verified Device</p>
                </td>

                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border ${
                      isStaff
                        ? 'bg-[#CB3CFF]/15 text-[#CB3CFF] border-[#CB3CFF]/25'
                        : user.role === 'moderator' || user.role.includes('admin')
                        ? 'bg-[#00C2FF]/15 text-[#00C2FF] border-[#00C2FF]/25'
                        : 'bg-[var(--admin-elevated)] text-[var(--admin-muted)] border-[var(--admin-border)]'
                    }`}
                  >
                    {isStaff ? <Shield className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                    {user.role}
                  </span>
                </td>

                <td className="px-4 py-3.5">
                  <p className="text-xs font-medium text-[var(--admin-muted)]">
                    {new Date(user.created_at).toLocaleDateString()}
                  </p>
                  <p className="text-[10px] text-[var(--admin-muted)] mt-0.5">
                    {new Date(user.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </td>

                <td className="px-5 py-3.5">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onView?.(user)}
                      className="w-8 h-8 flex items-center justify-center bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:border-[#CB3CFF] transition-colors"
                      title="View user details"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>

                    <div className="relative group/menu">
                      <button
                        type="button"
                        className="w-8 h-8 flex items-center justify-center bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:border-[var(--admin-border-strong)] transition-colors"
                        title="More actions"
                      >
                        <MoreHorizontal className="w-3.5 h-3.5" />
                      </button>

                      <div className="absolute right-0 mt-1.5 w-48 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-lg shadow-2xl opacity-0 invisible group-hover/menu:opacity-100 group-hover/menu:visible transition-all z-30 p-1">
                        <button
                          type="button"
                          onClick={() => onAction?.(user.id, user.is_banned ? 'unban' : 'ban')}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)] rounded-md transition-colors"
                        >
                          <Ban
                            className={`w-3.5 h-3.5 ${
                              user.is_banned ? 'text-[#14CA74]' : 'text-[#FF5A65]'
                            }`}
                          />
                          {user.is_banned ? 'Unban Subscriber' : 'Ban Subscriber'}
                        </button>

                        <button
                          type="button"
                          onClick={() => onAction?.(user.id, 'revoke_sessions')}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)] rounded-md transition-colors"
                        >
                          <Shield className="w-3.5 h-3.5 text-amber-400" />
                          Revoke All Sessions
                        </button>

                        {user.role !== 'admin' ? (
                          <button
                            type="button"
                            onClick={() => onAction?.(user.id, 'promote_admin')}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)] rounded-md transition-colors"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-[#14CA74]" />
                            Promote to Admin
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onAction?.(user.id, 'demote_user')}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)] rounded-md transition-colors"
                          >
                            <ShieldOff className="w-3.5 h-3.5 text-[#FF5A65]" />
                            Demote to User
                          </button>
                        )}

                        <div className="h-px bg-[var(--admin-border)] my-1 mx-1" />

                        <button
                          type="button"
                          onClick={() => onAction?.(user.id, 'soft_delete')}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#FF5A65] hover:bg-[#FF5A65]/10 rounded-md transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Soft Delete Account
                        </button>
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default UserTable;
