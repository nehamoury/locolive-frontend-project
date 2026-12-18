import { X, Ban, Activity, Film, Flag, Calendar, Mail, Phone, LogOut, Trash2 } from 'lucide-react';
import { useAdminUserDetail, useAdminPermission } from '../../hooks/useAdmin';
import { nullString } from '../../utils/string';
import { getMediaUrl } from '../../utils/media';

interface UserDetailsModalProps {
  user: any;
  onClose: () => void;
  onAction: (userId: string, action: string) => void;
}

export function UserDetailsModal({ user: basicInfo, onClose, onAction }: UserDetailsModalProps) {
  const { data: detail } = useAdminUserDetail(basicInfo.id);
  const can = useAdminPermission();
  const canToggleBan = basicInfo.is_banned ? can('users.restore') : can('users.suspend');
  const avatarUrl = getMediaUrl(nullString(basicInfo.avatar_url));
  const fullName = nullString(basicInfo.full_name);
  const username = nullString(basicInfo.username);

  const stats = [
    { label: 'Total Posts', value: detail?.postCount || 0, icon: Activity, accent: 'text-[#CB3CFF]' },
    { label: 'Total Reels', value: detail?.reelCount || 0, icon: Film, accent: 'text-[#00C2FF]' },
    { label: 'Reports', value: detail?.reportCount || 0, icon: Flag, accent: 'text-[#FF5A65]' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden relative">
        {/* Banner */}
        <div className="h-28 bg-gradient-to-r from-[#140B33] via-[#26124A] to-[#0D214F] border-b border-[var(--admin-border)] relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 bg-[var(--admin-bg)]/70 border border-[var(--admin-border)] hover:border-[#CB3CFF] rounded-md flex items-center justify-center text-[var(--admin-muted)] hover:text-[var(--admin-text)] transition-colors"
            aria-label="Close details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 pb-6 relative">
          {/* Avatar */}
          <div className="absolute -top-10 left-6">
            <div className="w-20 h-20 rounded-xl border-2 border-[var(--admin-card)] overflow-hidden shadow-xl bg-gradient-to-br from-[#CB3CFF] to-[#00C2FF] flex items-center justify-center">
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl font-bold text-[var(--admin-text)]">
                  {(fullName || username || '?')[0]?.toUpperCase()}
                </span>
              )}
            </div>
          </div>

          <div className="pt-12 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[var(--admin-text)]">{fullName || username}</h2>
              <p className="text-xs text-[var(--admin-muted)]">@{username}</p>

              <div className="mt-3 flex flex-wrap gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-medium border ${
                    basicInfo.is_banned
                      ? 'bg-[#FF5A65]/15 text-[#FF5A65] border-[#FF5A65]/25'
                      : 'bg-[#14CA74]/15 text-[#14CA74] border-[#14CA74]/25'
                  }`}
                >
                  {basicInfo.is_banned ? 'Account Banned' : 'Account Active'}
                </span>
                <span className="px-2.5 py-0.5 bg-[#CB3CFF]/15 text-[#CB3CFF] border border-[#CB3CFF]/25 rounded-md text-[11px] font-medium">
                  {basicInfo.role}
                </span>
              </div>
            </div>

            {canToggleBan && (
              <button
                type="button"
                onClick={() => onAction(basicInfo.id, basicInfo.is_banned ? 'unban' : 'ban')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium transition-colors ${
                  basicInfo.is_banned
                    ? 'bg-[#14CA74] hover:bg-[#11b567] text-[var(--admin-text)]'
                    : 'bg-[#FF5A65] hover:bg-[#e04b56] text-[var(--admin-text)]'
                }`}
              >
                <Ban className="w-3.5 h-3.5" />
                {basicInfo.is_banned ? 'Unban User' : 'Ban User'}
              </button>
            )}
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-3 mt-6">
            {stats.map((stat, i) => (
              <div
                key={i}
                className="bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg p-3.5"
              >
                <stat.icon className={`w-4 h-4 ${stat.accent} mb-1.5`} />
                <p className="text-xl font-bold text-[var(--admin-text)]">{stat.value}</p>
                <p className="text-[11px] text-[var(--admin-muted)]">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
            <div className="space-y-3">
              <h3 className="text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                Contact Information
              </h3>
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md flex items-center justify-center text-[var(--admin-muted)]">
                    <Mail className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-medium text-[var(--admin-muted)]">
                    {nullString(basicInfo.email) || 'No email provided'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md flex items-center justify-center text-[var(--admin-muted)]">
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-medium text-[var(--admin-muted)]">
                    {basicInfo.phone || 'No phone linked'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                Session Details
              </h3>
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md flex items-center justify-center text-[var(--admin-muted)]">
                    <Calendar className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-medium text-[var(--admin-muted)]">
                    Joined {new Date(basicInfo.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md flex items-center justify-center text-[var(--admin-muted)]">
                    <Calendar className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-medium text-[var(--admin-muted)]">
                    Last active{' '}
                    {detail?.user?.last_active_at
                      ? new Date(detail.user.last_active_at).toLocaleString()
                      : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Actions Footer */}
          <div className="mt-6 pt-4 border-t border-[var(--admin-border)] flex flex-wrap gap-2.5">
            {can('users.manage') && (
              <button
                type="button"
                onClick={() => onAction(basicInfo.id, 'revoke_sessions')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--admin-bg)] border border-amber-500/30 text-amber-400 rounded-md text-xs font-medium hover:bg-amber-500/10 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Revoke All Sessions
              </button>
            )}

            {can('users.manage') && (
              <button
                type="button"
                onClick={() => onAction(basicInfo.id, 'soft_delete')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FF5A65]/12 border border-[#FF5A65]/25 text-[#FF5A65] rounded-md text-xs font-medium hover:bg-[#FF5A65] hover:text-[var(--admin-text)] transition-colors ml-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Soft Delete Account
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
