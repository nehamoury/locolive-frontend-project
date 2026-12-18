import { useState } from 'react';
import {
  Search,
  Flag,
  Trash2,
  Play,
  Heart,
  MessageCircle,
  Bot,
  Film,
  Image as ImageIcon,
  Layers,
  X,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  useAdminContent,
  useAdminDeleteStory,
  useAdminDeletePost,
  useAdminDeleteReel,
  useAdminFlagContent,
} from '../../hooks/useAdmin';
import { nullString } from '../../utils/string';
import { getMediaUrl } from '../../utils/media';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';

function formatTime(timestamp: string) {
  const now = new Date();
  const time = new Date(timestamp);
  const diff = Math.floor((now.getTime() - time.getTime()) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function isVideoMedia(mediaUrl: string, mimeType?: string, contentType?: string) {
  if (contentType === 'reel') return true;
  if (mimeType && mimeType.startsWith('video/')) return true;
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(mediaUrl);
}

export function Reels() {
  const [page] = useState(1);
  const [pageSize] = useState(20);
  const [searchQuery, setSearchQuery] = useState('');
  const [contentType, setContentType] = useState<'story' | 'reel' | 'post'>('reel');
  const [filter, setFilter] = useState<'all' | 'flagged' | 'ai'>('all');
  const [flagTarget, setFlagTarget] = useState<{ id: string; flagged: boolean } | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<any | null>(null);

  const { data, isLoading, isError, refetch } = useAdminContent(page, pageSize, contentType);
  const deleteStoryMutation = useAdminDeleteStory();
  const deletePostMutation = useAdminDeletePost();
  const deleteReelMutation = useAdminDeleteReel();
  const flagMutation = useAdminFlagContent();

  const items = data?.items || [];
  const total = data?.total || 0;
  const flaggedCount = items.filter((item: any) => item.is_flagged).length;

  const filteredItems = items.filter((item: any) => {
    const username = nullString(item.username) || nullString(item.user?.username) || '';
    const caption = nullString(item.caption) || nullString(item.body_text) || '';
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      username.toLowerCase().includes(q) || caption.toLowerCase().includes(q);

    if (filter === 'flagged') return matchesSearch && item.is_flagged;
    if (filter === 'ai') return matchesSearch && item.is_ai_generated;
    return matchesSearch;
  });

  // Hiding requires a reason (also enforced by the API); restoring does not.
  const confirmFlag = async (reason: string) => {
    const target = flagTarget;
    if (!target) return;
    try {
      await flagMutation.mutateAsync({
        type: contentType,
        id: target.id,
        flagged: target.flagged,
        reason,
      });
      setFlagTarget(null);
      if (previewItem?.id === target.id) {
        setPreviewItem((prev: any) =>
          prev ? { ...prev, is_flagged: target.flagged } : null
        );
      }
    } catch (err: any) {
      const message = err?.response?.data?.error || err?.message || 'Flag update failed';
      alert(`Failed to update flag: ${message}`);
    }
  };

  const confirmDelete = async () => {
    const id = deleteTargetId;
    if (!id) return;
    try {
      if (contentType === 'story') await deleteStoryMutation.mutateAsync(id);
      else if (contentType === 'post') await deletePostMutation.mutateAsync(id);
      else if (contentType === 'reel') await deleteReelMutation.mutateAsync(id);
      setDeleteTargetId(null);
      if (previewItem?.id === id) setPreviewItem(null);
    } catch (err: any) {
      const message = err?.response?.data?.error || err?.message || 'Delete failed';
      alert(`Failed to delete ${contentType}: ${message}`);
    }
  };

  const isDeleting =
    deleteStoryMutation.isPending ||
    deletePostMutation.isPending ||
    deleteReelMutation.isPending;

  if (isError) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 rounded-xl bg-[#FF5A65]/15 border border-[#FF5A65]/25 flex items-center justify-center mb-4">
          <AlertCircle className="w-6 h-6 text-[#FF5A65]" />
        </div>
        <h2 className="text-lg font-semibold text-[var(--admin-text)]">Failed to load {contentType}s</h2>
        <p className="text-xs text-[var(--admin-muted)] mt-1">
          Unable to fetch moderation items from the server.
        </p>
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
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
            Content Moderation
          </h1>
          <p className="text-xs text-[var(--admin-muted)] mt-1">
            Review, flag, preview, and remove uploaded reels, posts, and stories.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-md text-xs font-medium text-[var(--admin-muted)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00C2FF]" />
            {total} Total {contentType.charAt(0).toUpperCase() + contentType.slice(1)}s
          </span>
          {flaggedCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FF5A65]/12 border border-[#FF5A65]/25 rounded-md text-xs font-medium text-[#FF5A65]">
              <Flag className="w-3 h-3" />
              {flaggedCount} Flagged
            </span>
          )}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        {/* Content Type Tabs */}
        <div className="inline-flex items-center p-1 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg gap-1">
          {[
            { key: 'reel' as const, label: 'Reels', icon: Film },
            { key: 'post' as const, label: 'Posts', icon: ImageIcon },
            { key: 'story' as const, label: 'Stories', icon: Layers },
          ].map((tab) => {
            const active = contentType === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setContentType(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                  active
                    ? 'bg-[#CB3CFF] text-[var(--admin-text)] shadow-[0_0_16px_rgba(203,60,255,0.28)]'
                    : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)]'
                }`}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="flex-1 min-w-[200px] max-w-sm">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--admin-muted)]" />
            <input
              type="text"
              placeholder="Search by @username or caption..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-xs text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF] transition-colors"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="inline-flex items-center p-1 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg gap-1">
          {[
            { key: 'all' as const, label: 'All Items' },
            { key: 'flagged' as const, label: 'Flagged' },
            { key: 'ai' as const, label: 'AI Generated' },
          ].map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[var(--admin-elevated)] text-[var(--admin-text)] border border-[var(--admin-border-strong)]'
                    : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)] border border-transparent'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array(8)
            .fill(0)
            .map((_, i) => (
              <div
                key={i}
                className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl overflow-hidden animate-pulse"
              >
                <div className="h-52 bg-[var(--admin-elevated)]" />
                <div className="p-4 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[var(--admin-border)]" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3 bg-[var(--admin-border)] rounded w-24" />
                      <div className="h-2.5 bg-[var(--admin-border)] rounded w-14" />
                    </div>
                  </div>
                  <div className="h-9 bg-[var(--admin-elevated)] rounded-lg" />
                  <div className="h-8 bg-[var(--admin-elevated)] rounded-md" />
                </div>
              </div>
            ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-12 text-center">
          <div className="w-11 h-11 rounded-xl bg-[var(--admin-elevated)] border border-[var(--admin-border)] flex items-center justify-center mx-auto mb-3">
            <Film className="w-5 h-5 text-[#CB3CFF]" />
          </div>
          <h3 className="text-sm font-semibold text-[var(--admin-text)]">No content found</h3>
          <p className="text-xs text-[var(--admin-muted)] mt-1">
            There are no matching {contentType}s to display.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map((item: any) => {
            const rawMediaUrl =
              item.video_url || item.media_url || item.videoUrl || item.mediaUrl || '';
            const rawThumbUrl = nullString(item.thumbnail_url) || item.thumbnail || '';
            const mediaUrl = getMediaUrl(rawMediaUrl);
            const thumbUrl = getMediaUrl(rawThumbUrl);
            const avatarUrl = getMediaUrl(
              nullString(item.avatar_url) || nullString(item.user?.avatar_url)
            );
            const username =
              nullString(item.username) || nullString(item.user?.username) || 'unknown';
            const likesCount = item.likes_count ?? item.likes ?? 0;
            const commentsCount = item.comments_count ?? item.comments ?? 0;
            const createdAt = item.created_at || item.createdAt || new Date().toISOString();
            const caption = nullString(item.caption) || nullString(item.body_text);
            const flagReason = nullString(item.flag_reason);
            const mimeType = nullString(item.mime_type);
            const isVideo = isVideoMedia(rawMediaUrl, mimeType, contentType);

            return (
              <div
                key={item.id}
                className={`bg-[var(--admin-card)] border rounded-xl overflow-hidden flex flex-col transition-colors duration-150 ${
                  item.is_flagged
                    ? 'border-[#FF5A65]/40 hover:border-[#FF5A65]/70'
                    : 'border-[var(--admin-border)] hover:border-[var(--admin-border-strong)]'
                }`}
              >
                {/* Media Thumbnail / Video Preview */}
                <button
                  type="button"
                  onClick={() =>
                    setPreviewItem({
                      ...item,
                      resolvedMediaUrl: mediaUrl,
                      resolvedThumbUrl: thumbUrl,
                      resolvedUsername: username,
                      resolvedCaption: caption,
                      isVideo,
                    })
                  }
                  className="relative h-52 w-full bg-[var(--admin-bg)] border-b border-[var(--admin-border)] flex-shrink-0 group overflow-hidden text-left"
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={caption || `@${username}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : isVideo && mediaUrl ? (
                    <video
                      src={mediaUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  ) : mediaUrl ? (
                    <img
                      src={mediaUrl}
                      alt={caption || `@${username}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-[var(--admin-muted)]">
                      <Film className="w-7 h-7 opacity-60" />
                      <span className="text-[11px]">No media preview</span>
                    </div>
                  )}

                  {/* Subtle gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--admin-bg)]/80 via-transparent to-[var(--admin-bg)]/30 pointer-events-none" />

                  {/* Play button for video / reels */}
                  {isVideo && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-[var(--admin-bg)]/80 border border-white/20 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 group-hover:border-[#CB3CFF] transition-all shadow-lg">
                        <Play className="w-4 h-4 text-[var(--admin-text)] fill-white ml-0.5" />
                      </div>
                    </div>
                  )}

                  {/* Top Badges */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-[var(--admin-bg)]/80 border border-[var(--admin-border)] text-[10px] font-medium text-[var(--admin-muted)] uppercase tracking-wider backdrop-blur-sm">
                        {contentType}
                      </span>
                      {item.is_ai_generated && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#CB3CFF]/90 text-[var(--admin-text)] text-[10px] font-semibold">
                          <Bot className="w-3 h-3" />
                          AI
                        </span>
                      )}
                    </div>

                    {item.is_flagged && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FF5A65]/90 text-[var(--admin-text)] text-[10px] font-semibold">
                        <Flag className="w-3 h-3" />
                        Flagged
                      </span>
                    )}
                  </div>
                </button>

                {/* Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#CB3CFF] to-[#00C2FF] flex items-center justify-center shrink-0 overflow-hidden">
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-semibold text-[var(--admin-text)]">
                            {username[0]?.toUpperCase() || 'U'}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[var(--admin-text)] truncate">@{username}</p>
                        <p className="text-[11px] text-[var(--admin-muted)]">{formatTime(createdAt)}</p>
                      </div>
                    </div>

                    {caption ? (
                      <p className="text-xs text-[var(--admin-muted)] line-clamp-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] px-2.5 py-2 rounded-lg leading-relaxed">
                        {caption}
                      </p>
                    ) : (
                      <p className="text-[11px] text-[var(--admin-muted)] bg-[var(--admin-bg)] border border-[var(--admin-border)] px-2.5 py-2 rounded-lg">
                        No caption provided
                      </p>
                    )}

                    {item.is_flagged && flagReason && (
                      <p className="text-[11px] text-[#FF5A65] bg-[#FF5A65]/10 border border-[#FF5A65]/20 px-2.5 py-1.5 rounded-md line-clamp-1">
                        Reason: {flagReason}
                      </p>
                    )}
                  </div>

                  {/* Engagement Metrics */}
                  <div className="flex items-center gap-4 text-xs text-[var(--admin-muted)] font-medium pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-[#CB3CFF]" />
                      {likesCount}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5 text-[#00C2FF]" />
                      {commentsCount}
                    </span>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="px-4 py-3 border-t border-[var(--admin-border)] bg-[var(--admin-bg)]/60 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFlagTarget({ id: item.id, flagged: !item.is_flagged })}
                    disabled={flagMutation.isPending}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors disabled:opacity-50 ${
                      item.is_flagged
                        ? 'bg-[#14CA74]/15 text-[#14CA74] border-[#14CA74]/25 hover:bg-[#14CA74]/25'
                        : 'bg-[var(--admin-elevated)] text-[var(--admin-muted)] border-[var(--admin-border)] hover:text-[var(--admin-text)] hover:border-[var(--admin-border-strong)]'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {item.is_flagged ? 'Restore' : 'Flag'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTargetId(item.id)}
                    disabled={isDeleting}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#FF5A65]/12 text-[#FF5A65] border border-[#FF5A65]/25 hover:bg-[#FF5A65] hover:text-[var(--admin-text)] transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Media Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setPreviewItem(null)}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-2xl bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--admin-text)]">
                  @{previewItem.resolvedUsername}
                </span>
                <span className="px-2 py-0.5 rounded bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[10px] text-[var(--admin-muted)] uppercase">
                  {contentType}
                </span>
                {previewItem.is_flagged && (
                  <span className="px-2 py-0.5 rounded bg-[#FF5A65]/15 border border-[#FF5A65]/25 text-[10px] text-[#FF5A65] font-medium">
                    Flagged
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {previewItem.resolvedMediaUrl && (
                  <a
                    href={previewItem.resolvedMediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)] transition-colors"
                    title="Open media in new tab"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="p-1.5 rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)] transition-colors"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-[var(--admin-bg)] flex items-center justify-center max-h-[65vh] overflow-hidden">
              {previewItem.isVideo && previewItem.resolvedMediaUrl ? (
                <video
                  src={previewItem.resolvedMediaUrl}
                  poster={previewItem.resolvedThumbUrl || undefined}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[65vh] w-full object-contain"
                />
              ) : previewItem.resolvedMediaUrl ? (
                <img
                  src={previewItem.resolvedMediaUrl}
                  alt={previewItem.resolvedCaption || 'Content preview'}
                  className="max-h-[65vh] w-full object-contain"
                />
              ) : (
                <div className="py-16 text-xs text-[var(--admin-muted)]">No media URL available</div>
              )}
            </div>

            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[var(--admin-border)]">
              <p className="text-xs text-[var(--admin-muted)] line-clamp-2 flex-1">
                {previewItem.resolvedCaption || 'No caption'}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setFlagTarget({ id: previewItem.id, flagged: !previewItem.is_flagged })
                  }
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                    previewItem.is_flagged
                      ? 'bg-[#14CA74]/15 text-[#14CA74] border-[#14CA74]/25'
                      : 'bg-[var(--admin-elevated)] text-[var(--admin-muted)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                  }`}
                >
                  {previewItem.is_flagged ? 'Restore' : 'Flag'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTargetId(previewItem.id)}
                  className="px-3 py-1.5 rounded-md text-xs font-medium bg-[#FF5A65]/15 text-[#FF5A65] border border-[#FF5A65]/25 hover:bg-[#FF5A65] hover:text-[var(--admin-text)] transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Flag / Restore Confirmation */}
      <ConfirmDialog
        open={flagTarget !== null}
        title={flagTarget?.flagged ? 'Hide this content?' : 'Restore this content?'}
        description={
          flagTarget?.flagged
            ? 'Hidden content disappears from feeds, search, hashtags and discovery. The owner and admins keep access for moderation.'
            : 'The content becomes publicly visible again.'
        }
        confirmLabel={flagTarget?.flagged ? 'Hide content' : 'Restore content'}
        danger={flagTarget?.flagged}
        requireReason={flagTarget?.flagged}
        reasonLabel="Moderation reason"
        reasonPlaceholder="e.g. Harassment in caption"
        busy={flagMutation.isPending}
        onCancel={() => setFlagTarget(null)}
        onConfirm={confirmFlag}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deleteTargetId !== null}
        title={`Delete this ${contentType}?`}
        description="This action permanently removes the item and cannot be undone."
        confirmLabel={`Delete ${contentType}`}
        danger
        busy={isDeleting}
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default Reels;
