import { useState } from 'react';
import { Send, Users, MapPin, Bell, Loader2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import adminApi from '../../services/adminApi';
import { toast } from 'react-hot-toast';

export function Notifications() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetType, setTargetType] = useState<'all' | 'online'>('all');

  const { data: notificationsData, isLoading } = useQuery({
    queryKey: ['admin', 'notifications'],
    queryFn: () => adminApi.getNotifications(1, 20),
  });

  const sendMutation = useMutation({
    mutationFn: () =>
      adminApi.sendNotification({
        title,
        message,
        target: targetType,
      }),
    onSuccess: (data) => {
      toast.success(`Notification sent to ${data.recipients} users!`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'notifications'] });
      setTitle('');
      setMessage('');
    },
    onError: () => {
      toast.error('Failed to send notification');
    },
  });

  const handleSend = () => {
    if (!title || !message) return;
    sendMutation.mutate();
  };

  const notifications = notificationsData?.items || [];

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
          Notifications
        </h1>
        <p className="text-xs text-[var(--admin-muted)] mt-1">
          Broadcast announcements to all users or active online sessions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Send Notification */}
        <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[var(--admin-text)] mb-4">Send Notification</h2>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[var(--admin-muted)] mb-1.5 block">
                Notification Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., New Features Available!"
                className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-xs text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--admin-muted)] mb-1.5 block">
                Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Enter your notification message..."
                rows={4}
                className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-xs text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF] resize-none"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--admin-muted)] mb-1.5 block">
                Target
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTargetType('all')}
                  className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium border transition-colors ${
                    targetType === 'all'
                      ? 'bg-[#CB3CFF] border-[#CB3CFF] text-[var(--admin-text)]'
                      : 'bg-[var(--admin-bg)] border-[var(--admin-border)] text-[var(--admin-muted)] hover:text-[var(--admin-text)]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  All Users
                </button>
                <button
                  type="button"
                  onClick={() => setTargetType('online')}
                  className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium border transition-colors ${
                    targetType === 'online'
                      ? 'bg-[#CB3CFF] border-[#CB3CFF] text-[var(--admin-text)]'
                      : 'bg-[var(--admin-bg)] border-[var(--admin-border)] text-[var(--admin-muted)] hover:text-[var(--admin-text)]'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Online
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSend}
              disabled={!title || !message || sendMutation.isPending}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#CB3CFF] hover:bg-[#B42CE8] text-[var(--admin-text)] rounded-md text-xs font-medium transition-colors shadow-[0_0_20px_rgba(203,60,255,0.28)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sendMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Send Notification
                </>
              )}
            </button>
          </div>
        </div>

        {/* Recent Notifications */}
        <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[var(--admin-text)] mb-4">Recent Notifications</h2>

          <div className="space-y-2.5 max-h-[460px] overflow-y-auto no-scrollbar">
            {isLoading ? (
              Array(3)
                .fill(0)
                .map((_, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 p-3 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg animate-pulse"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[var(--admin-border)]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 bg-[var(--admin-border)] rounded w-3/4" />
                      <div className="h-3 bg-[var(--admin-elevated)] rounded w-1/2" />
                    </div>
                  </div>
                ))
            ) : notifications.length === 0 ? (
              <div className="text-center py-10">
                <div className="w-11 h-11 bg-[var(--admin-elevated)] border border-[var(--admin-border)] rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Bell className="w-5 h-5 text-[#CB3CFF]" />
                </div>
                <p className="text-xs text-[var(--admin-muted)]">No notifications sent yet</p>
              </div>
            ) : (
              notifications.map((notif: any) => (
                <div
                  key={notif.id}
                  className="flex items-start gap-3 p-3 bg-[var(--admin-bg)] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] rounded-lg transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#CB3CFF]/15 border border-[#CB3CFF]/25 flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4 text-[#CB3CFF]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[var(--admin-text)] truncate">{notif.title}</p>
                    <p className="text-xs text-[var(--admin-muted)] truncate mt-0.5">{notif.message}</p>
                    <p className="text-[11px] text-[var(--admin-muted)] mt-1">
                      {new Date(notif.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Notifications;
