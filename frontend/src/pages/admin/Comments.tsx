import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MessageSquare,
  Trash2,
  CheckCircle,
  AlertTriangle,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import adminApi from '../../services/adminApi';
import { toast } from 'react-hot-toast';
import { nullString } from '../../utils/string';

const Comments: React.FC = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);
  const pageSize = 20;

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'comments', page],
    queryFn: () => adminApi.getComments(page, pageSize),
  });

  const moderateMutation = useMutation({
    mutationFn: ({
      commentId,
      source,
      action,
    }: {
      commentId: string;
      source: 'post' | 'reel';
      action: 'approve' | 'delete';
    }) => adminApi.moderateComment(commentId, source, action),
    onSuccess: (_, variables) => {
      toast.success(`Comment ${variables.action === 'delete' ? 'deleted' : 'approved'}`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'comments'] });
    },
    onError: () => {
      toast.error('Failed to moderate comment');
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-7 h-7 text-[#CB3CFF] animate-spin" />
      </div>
    );
  }

  const comments = data?.items || [];

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
          Comment Moderation
        </h1>
        <p className="text-xs text-[var(--admin-muted)] mt-1">
          Review and moderate user comments across posts and reels.
        </p>
      </div>

      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--admin-bg)] border-b border-[var(--admin-border)]">
                <th className="px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  User
                </th>
                <th className="px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  Comment
                </th>
                <th className="px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  Source
                </th>
                <th className="px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  Flags
                </th>
                <th className="px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  Date
                </th>
                <th className="px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {comments.map((comment: any) => {
                const username = nullString(comment.username) || '?';
                return (
                  <tr
                    key={`${comment.source}-${comment.id}`}
                    className="hover:bg-[var(--admin-elevated)]/70 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#CB3CFF] to-[#00C2FF] flex items-center justify-center text-[var(--admin-text)] font-semibold text-xs">
                          {username[0]?.toUpperCase()}
                        </div>
                        <span className="text-xs font-semibold text-[var(--admin-text)]">@{username}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs text-[var(--admin-muted)] max-w-md truncate">
                        {nullString(comment.content)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                          comment.source === 'post'
                            ? 'bg-[#00C2FF]/15 text-[#00C2FF] border-[#00C2FF]/25'
                            : 'bg-[#CB3CFF]/15 text-[#CB3CFF] border-[#CB3CFF]/25'
                        }`}
                      >
                        {String(comment.source || '').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {comment.is_flagged ? (
                        <span className="inline-flex items-center gap-1 text-[#FF5A65] text-[11px] font-medium bg-[#FF5A65]/15 border border-[#FF5A65]/25 px-2 py-0.5 rounded-md">
                          <AlertTriangle className="w-3 h-3" />
                          FLAGGED
                        </span>
                      ) : (
                        <span className="text-[var(--admin-muted)] text-xs">None</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--admin-muted)] whitespace-nowrap">
                      {new Intl.DateTimeFormat('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      }).format(new Date(comment.created_at))}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {comment.is_flagged && (
                          <button
                            type="button"
                            onClick={() =>
                              moderateMutation.mutate({
                                commentId: comment.id,
                                source: comment.source,
                                action: 'approve',
                              })
                            }
                            className="p-2 text-[#14CA74] bg-[#14CA74]/10 border border-[#14CA74]/25 hover:bg-[#14CA74] hover:text-[var(--admin-text)] rounded-md transition-colors"
                            title="Approve"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            moderateMutation.mutate({
                              commentId: comment.id,
                              source: comment.source,
                              action: 'delete',
                            })
                          }
                          className="p-2 text-[#FF5A65] bg-[#FF5A65]/10 border border-[#FF5A65]/25 hover:bg-[#FF5A65] hover:text-[var(--admin-text)] rounded-md transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {comments.length === 0 && (
          <div className="p-14 text-center">
            <div className="w-11 h-11 bg-[var(--admin-elevated)] border border-[var(--admin-border)] rounded-xl flex items-center justify-center mx-auto mb-3">
              <MessageSquare className="w-5 h-5 text-[#CB3CFF]" />
            </div>
            <p className="text-xs text-[var(--admin-muted)]">No comments found to moderate.</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--admin-muted)]">
          Page <span className="text-[var(--admin-text)] font-semibold">{page}</span> · {comments.length}{' '}
          comments on this page
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="w-8 h-8 flex items-center justify-center bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] disabled:opacity-30 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setPage((p) => p + 1)}
            disabled={comments.length < pageSize}
            className="w-8 h-8 flex items-center justify-center bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] disabled:opacity-30 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Comments;
