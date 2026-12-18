import { useState, useEffect, useRef, type FC } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Send, Bookmark, MapPin, MoreHorizontal, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../../services/api';

import { nullString } from '../../utils/string';
import { isTextOnlyPost } from '../../utils/post';
import { useFollowingIds, usePendingFollowingIds } from '../../hooks/useUserData';
import { CommentsModal, ReportModal } from '../ui';
import { MediaRenderer } from '../ui/MediaRenderer';
import ShareModal from '../share/ShareModal';
import ConfirmationModal from '../ui/ConfirmationModal';

interface PostCardProps {
  post: any;
  currentUserID?: string;
  onDelete?: (postId: string) => void;
  onImageClick?: (post: any) => void;
  isFeed?: boolean;
}

const timeAgo = (date: string) => {
  const diff = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (diff < 1) return 'just now';
  if (diff < 60) return `${diff}m`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h`;
  if (diff < 10080) return `${Math.floor(diff / 1440)}d`;
  return new Date(date).toLocaleDateString('en', { month: 'short', day: 'numeric' });
};

import { getMediaUrl, FALLBACKS } from '../../utils/media';

const PostCard: FC<PostCardProps> = ({ post, currentUserID, onDelete, onImageClick }) => {
  const queryClient = useQueryClient();
  const [liked, setLiked] = useState<boolean>(post.liked_by_viewer ?? false);
  const [likeCount, setLikeCount] = useState<number>(post.likes_count ?? 0);
  const [commentsCount, setCommentsCount] = useState<number>(post.comments_count ?? 0);
  const [saved, setSaved] = useState<boolean>(post.is_saved ?? false);
  const [showMenu, setShowMenu] = useState(false);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const isTextOnly = isTextOnlyPost(post);
  const isOwner = currentUserID && post.user_id === currentUserID;
  const navigate = useNavigate();

  // Normalize NullString objects from Go backend
  const bodyTextRaw = nullString(post.body_text);
  const caption = nullString(post.caption);
  const contentRaw = nullString(post.content);
  const locationName = nullString(post.location_name);
  const avatarUrl = nullString(post.avatar_url);

  // Smart text display logic: keep hashtags inside the text so they stay clickable inline
  const hasBody = !!bodyTextRaw.trim();
  const hasCaption = !!caption.trim();

  // Prefer body_text, then caption, then legacy content
  const mainDisplayContent = hasBody ? bodyTextRaw : (hasCaption ? caption : contentRaw);

  // Secondary caption only if it is different from the main display content
  const secondaryCaption = (hasBody && hasCaption && caption.trim() !== bodyTextRaw.trim()) ? caption : '';
  const shouldShowSecondary = !!secondaryCaption;

  const openHashtag = (tag: string) => {
    const name = tag.replace(/^#/, '').toLowerCase();
    if (name) navigate(`/dashboard/hashtags/${encodeURIComponent(name)}`);
  };

  // Extra hashtags from backend not already written inline
  const inlineTags = new Set(
    (`${mainDisplayContent} ${secondaryCaption}`.match(/#[a-zA-Z0-9_]+/g) || []).map((t) =>
      t.slice(1).toLowerCase()
    )
  );
  const extraHashtags: string[] = Array.isArray(post.hashtags)
    ? Array.from(
        new Set(
          post.hashtags
            .map((t: unknown) => String(t ?? '').replace(/^#/, '').trim().toLowerCase())
            .filter((t: string) => t.length > 0 && !inlineTags.has(t))
        )
      )
    : [];

  const renderRichText = (text: string) =>
    text.split(/(#[a-zA-Z0-9_]+)/g).map((part, index) => {
      if (/^#[a-zA-Z0-9_]+$/.test(part)) {
        return (
          <button
            key={`tag-${index}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openHashtag(part);
            }}
            className="inline m-0 border-0 bg-transparent p-0 align-baseline font-semibold text-primary hover:underline cursor-pointer"
          >
            {part}
          </button>
        );
      }
      return <span key={`text-${index}`}>{part}</span>;
    });

  // ─── Follow state (Instagram style: Follow / Following) ──────────────
  const authorId = post.user_id || post.user?.id;
  const isOwnPost = !!authorId && authorId === currentUserID;
  const [followStatus, setFollowStatus] = useState<'none' | 'following' | 'requested'>(
    post.you_follow || post.is_following || post.connection_status === 'following' ||
    post.connection_status === 'accepted' || post.connection_status === 'active' ||
    post.connection_status === 'mutual'
      ? 'following'
      : (post.connection_status === 'pending' || post.connection_status === 'requested')
        ? 'requested'
        : 'none'
  );
  const [followLoading, setFollowLoading] = useState(false);
  const { data: followingIds, isLoading: followingLoading } = useFollowingIds(currentUserID);
  const { data: pendingFollowingIds, isLoading: pendingLoading } = usePendingFollowingIds(currentUserID);
  const isFollowing = followStatus === 'following' || (!!authorId && (followingIds || []).includes(authorId));
  const isRequested = !isFollowing && (followStatus === 'requested' || (!!authorId && (pendingFollowingIds || []).includes(authorId)));
  const showFollowButton = !!authorId && !!currentUserID && !isOwnPost && (isFollowing || isRequested || (!followingLoading && !pendingLoading));

  // Keep every card for the same author in sync after a follow action on any card.
  useEffect(() => {
    if (!followingIds && !pendingFollowingIds) return;
    const inFollowing = !!authorId && (followingIds || []).includes(authorId);
    const inPending = !!authorId && (pendingFollowingIds || []).includes(authorId);
    setFollowStatus(inFollowing ? 'following' : inPending ? 'requested' : 'none');
  }, [followingIds, pendingFollowingIds, authorId]);

  const handleFollowToggle = async () => {
    if (!authorId || followLoading) return;
    const wasFollowing = isFollowing;
    const wasRequested = isRequested;
    const previousStatus = followStatus;
    setFollowLoading(true);
    try {
      if (wasFollowing || wasRequested) {
        setFollowStatus('none');
        await api.post(`/users/${authorId}/unfollow`);
      } else {
        setFollowStatus('following');
        const res = await api.post(`/users/${authorId}/follow`);
        const resultStatus = res?.data?.status ?? res?.data?.data?.status ?? res?.status;
        setFollowStatus(resultStatus === 'pending' ? 'requested' : 'following');
      }
      queryClient.invalidateQueries({ queryKey: ['following-ids'] });
      queryClient.invalidateQueries({ queryKey: ['pending-following-ids'] });
      queryClient.invalidateQueries({ queryKey: ['users', 'profile', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['users', 'profile', authorId] });
    } catch (err) {
      console.error('Follow action failed', err);
      setFollowStatus(previousStatus);
    } finally {
      setFollowLoading(false);
    }
  };

  const isLiking = useRef(false);
  const handleLike = async () => {
    if (isLiking.current) return;
    isLiking.current = true;

    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikeCount((c: number) => wasLiked ? c - 1 : c + 1);
    
    // Premium Haptic Feedback
    if (!wasLiked && 'vibrate' in navigator) {
      navigator.vibrate(50);
    }
    try {
      if (wasLiked) {
        await api.delete(`/posts/${post.id}/like`);
      } else {
        await api.post(`/posts/${post.id}/like`);
      }
    } catch {
      // Revert on failure
      setLiked(wasLiked);
      setLikeCount((c: number) => wasLiked ? c + 1 : c - 1);
    } finally {
      isLiking.current = false;
    }
  };

  const handleDelete = () => {
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/posts/${post.id}`);
      onDelete?.(post.id);
    } catch (err) {
      console.error('Failed to delete post', err);
    } finally {
      setShowDeleteConfirm(false);
    }
  };

  const handleShare = () => {
    setIsShareModalOpen(true);
  };

  const handleSave = async () => {
    const wasSaved = saved;
    setSaved(!wasSaved);
    
    // Premium Haptic Feedback
    if (!wasSaved && 'vibrate' in navigator) {
      navigator.vibrate(30);
    }

    try {
      if (wasSaved) {
        await api.delete(`/posts/${post.id}/save`);
      } else {
        await api.post(`/posts/${post.id}/save`);
      }
      if (!wasSaved) {
        queryClient.invalidateQueries({ queryKey: ['users', 'profile', 'me'] });
      } else {
        queryClient.invalidateQueries({ queryKey: ['users', 'profile', 'me'] });
      }
    } catch (err) {
      // Revert on failure
      setSaved(wasSaved);
      console.error('Failed to save/unsave post:', err);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col w-full max-w-full min-w-0 bg-bg-base border-b border-border-base/20 transition-colors duration-200 overflow-hidden"
    >
      {/* Header - Horizontal Alignment */}
      <div className="flex items-start justify-between px-4 sm:px-5 pt-4 pb-2">
        <div
          className="flex gap-3 cursor-pointer group/header min-w-0 flex-1"
          onClick={() => navigate(`/dashboard/user/${post.user_id}`)}
        >
          {/* Avatar */}
          <div className="w-11 h-11 rounded-full overflow-hidden bg-bg-base ring-1 ring-border-base/50 group-hover/header:ring-primary/50 transition-all duration-300 shrink-0">
            <img
              src={getMediaUrl(avatarUrl, FALLBACKS.AVATAR(post.username))}
              className="w-full h-full object-cover"
              alt={post.username}
              loading="lazy"
              decoding="async"
            />
          </div>

          {/* Name & Username Row */}
          <div className="flex flex-col pt-0.5 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h4 className="font-bold text-text-base text-[15.5px] leading-tight hover:underline truncate">
                {post.username}
              </h4>
              {/* Verified Badge Placeholder (can be conditional) */}
              <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] text-primary fill-current">
                <path d="M22.5 12.5c0-1.58-.8-2.47-1.24-3.23-.44-.76-.76-1.31-.76-2.27 0-1.51-1.22-2.73-2.73-2.73-.96 0-1.51-.32-2.27-.76C14.74 3.07 13.85 2.27 12.27 2.27c-1.58 0-2.47.8-3.23 1.24-.76.44-1.31.76-2.27.76-1.51 0-2.73 1.22-2.73 2.73 0 .96-.32 1.51-.76 2.27C3.07 10.03 2.27 10.92 2.27 12.5c0 1.58.8 2.47 1.24 3.23.44.76.76 1.31.76 2.27 0 1.51 1.22 2.73 2.73 2.73.96 0 1.51.32 2.27.76.76.44 1.65 1.24 3.23 1.24 1.58 0 2.47-.8 3.23-1.24.76-.44 1.31-.76 2.27-.76 1.51 0 2.73-1.22 2.73-2.73 0-.96.32-1.51.76-2.27.44-.76 1.24-1.65 1.24-3.23zM10.42 16.4L7.1 13.08l1.41-1.41 1.91 1.91 5.34-5.34 1.41 1.41-6.75 6.75z" />
              </svg>
              <span className="text-[14px] text-text-muted">·</span>
              <span className="text-[14px] text-text-muted">{timeAgo(post.created_at)}</span>
            </div>
            {locationName && (
              <div className="flex items-center gap-1 text-[12px] text-primary font-medium mt-0.5">
                <MapPin className="w-3 h-3" />
                <span>{locationName}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {showFollowButton && (
            <button
              onClick={handleFollowToggle}
              disabled={followLoading}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold transition-all cursor-pointer disabled:opacity-60 ${
                isFollowing
                  ? 'border border-border-base bg-transparent text-text-base hover:border-red-400 hover:text-red-500'
                  : isRequested
                    ? 'border border-border-base bg-transparent text-text-muted hover:border-red-400 hover:text-red-500'
                    : 'bg-primary text-white hover:opacity-90'
              }`}
            >
              {isFollowing ? 'Following' : isRequested ? 'Requested' : 'Follow'}
            </button>
          )}
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 text-text-muted/50 hover:text-primary hover:bg-primary/5 transition-all rounded-full cursor-pointer relative"
          >
            <MoreHorizontal className="w-6 h-6" />
            {showMenu && (
              <div className="absolute right-0 top-10 bg-bg-card border border-border-base rounded-[12px] shadow-xl z-50 py-1 min-w-[180px] overflow-hidden">
                {isOwner && (
                  <button
                    onClick={() => { setShowMenu(false); handleDelete(); }}
                    className="flex items-center gap-3 w-full px-4 py-3 text-red-500 hover:bg-red-500/5 text-[14px] font-bold transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Post
                  </button>
                )}
                <button
                  onClick={() => { setShowMenu(false); handleShare(); }}
                  className="flex items-center gap-3 w-full px-4 py-3 text-text-base hover:bg-bg-base text-[14px] font-bold transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Share Post
                </button>
                <button
                  onClick={() => { setShowMenu(false); setIsReportOpen(true); }}
                  className="flex items-center gap-3 w-full px-4 py-3 text-text-muted hover:bg-accent/5 text-[14px] font-bold transition-colors cursor-pointer border-t border-border-base/10"
                >
                  <MoreHorizontal className="w-4 h-4" />
                  Report Post
                </button>
              </div>
            )}
          </button>
        </div>
      </div>

      {/* Media Block (above actions, same as mobile app) */}
      {!isTextOnly && (post.media_url || post.video_url || (post.media && post.media.length > 0)) && (
        <div
          className="w-full max-w-full min-w-0 bg-bg-base overflow-hidden cursor-pointer relative group/media flex items-center justify-center"
          onClick={() => onImageClick?.(post)}
        >
          <MediaRenderer post={post} mode="feed" />
        </div>
      )}

      {/* Text-only post content stays above actions (Twitter/Threads style) */}
      {isTextOnly && (mainDisplayContent || shouldShowSecondary || extraHashtags.length > 0) && (
        <div className="px-4 sm:px-5 pt-2 pb-1 min-w-0 max-w-full">
          {mainDisplayContent && (
            <p className="text-text-base text-[17px] leading-snug font-bold tracking-tight whitespace-pre-wrap break-words [overflow-wrap:anywhere] select-text">
              {renderRichText(mainDisplayContent)}
            </p>
          )}
          {shouldShowSecondary && (
            <p className="text-text-base/85 text-[15px] leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] select-text mt-2">
              {renderRichText(secondaryCaption)}
            </p>
          )}
          {extraHashtags.length > 0 && (
            <div className="flex flex-wrap gap-x-2 gap-y-1 mt-2">
              {extraHashtags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openHashtag(tag);
                  }}
                  className="text-primary hover:underline cursor-pointer font-semibold text-[14px] bg-transparent border-0 p-0"
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Footer - Actions (matches Instagram layout for media posts) */}
      <div className="px-4 sm:px-5 pt-2 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-6">
          {/* Like */}
          <button
            onClick={handleLike}
            className={`flex items-center gap-2 group cursor-pointer transition-colors ${liked ? 'text-red-500' : 'text-text-muted hover:text-red-500'}`}
          >
            <div className="p-2 rounded-full transition-colors">
              <Heart className={`w-6 h-6 sm:w-5 sm:h-5 ${liked ? 'fill-red-500 stroke-red-500' : 'stroke-current'}`} />
            </div>
          </button>

          {/* Comment */}
          <button
            onClick={() => setIsCommentsOpen(true)}
            className="flex items-center gap-2 group cursor-pointer text-text-muted hover:text-primary transition-colors"
          >
            <div className="p-2 rounded-full transition-colors">
              <MessageCircle className="w-6 h-6 sm:w-5 sm:h-5" />
            </div>
          </button>

          {/* Share */}
          <button
            onClick={handleShare}
            className="flex items-center gap-2 group cursor-pointer text-text-muted hover:text-primary transition-colors"
          >
            <div className="p-2 rounded-full transition-colors">
              <Send className="w-6 h-6 sm:w-5 sm:h-5" />
            </div>
          </button>
        </div>

        {/* Save (Bookmark) */}
        <motion.button
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.9 }}
          onClick={handleSave}
          className={`p-2.5 rounded-full transition-all cursor-pointer relative group
            ${saved ? 'text-primary' : 'text-text-muted'}
            hover:bg-primary/5
          `}
        >
          <div className="absolute inset-0 rounded-full bg-primary/0 group-hover:bg-primary/10 transition-colors" />
          <Bookmark
            className={`w-6 h-6 sm:w-5 sm:h-5 transition-all duration-300 ${saved ? 'fill-current' : 'stroke-current'}`}
          />
        </motion.button>
      </div>

      {/* Likes Count */}
      {likeCount > 0 && (
        <div className="px-4 sm:px-5 mb-1">
          <span className="text-[13.5px] font-semibold text-text-base">
            {likeCount.toLocaleString()} {likeCount === 1 ? 'like' : 'likes'}
          </span>
        </div>
      )}

      {/* Media post caption below actions & likes (Instagram style) */}
      {!isTextOnly && (mainDisplayContent || shouldShowSecondary || extraHashtags.length > 0) && (
        <div className="px-4 sm:px-5 pb-1 min-w-0 max-w-full">
          {(mainDisplayContent || shouldShowSecondary) && (
            <p className="text-text-base text-[14.5px] leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] select-text">
              <span
                className="font-bold cursor-pointer hover:underline mr-1.5"
                onClick={() => navigate(`/dashboard/user/${post.user_id}`)}
              >
                {post.username}
              </span>
              {mainDisplayContent && renderRichText(mainDisplayContent)}
              {shouldShowSecondary && (
                <span className="block text-text-base/80 text-[14px] mt-1">
                  {renderRichText(secondaryCaption)}
                </span>
              )}
            </p>
          )}
          {extraHashtags.length > 0 && (
            <div className="flex flex-wrap gap-x-2 gap-y-1 mt-1.5">
              {extraHashtags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openHashtag(tag);
                  }}
                  className="text-primary hover:underline cursor-pointer font-semibold text-[14px] bg-transparent border-0 p-0"
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Comments Link */}
      {commentsCount > 0 && (
        <div className="px-4 sm:px-5 pb-3">
          <button
            onClick={() => setIsCommentsOpen(true)}
            className="text-[13.5px] text-text-muted hover:text-text-base cursor-pointer"
          >
            View {commentsCount === 1 ? '1 comment' : `all ${commentsCount} comments`}
          </button>
        </div>
      )}

      {/* Modals */}
      <CommentsModal
        isOpen={isCommentsOpen}
        onClose={() => setIsCommentsOpen(false)}
        targetId={post.id}
        targetType="post"
        onCommentSuccess={() => setCommentsCount(prev => prev + 1)}
      />
      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        targetId={post.id}
        targetType="post"
      />
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        shareUrl={`${window.location.origin}/dashboard/home?post=${post.id}`}
        title={`post by @${post.username}`}
        contentId={post.id}
        contentType="post"
      />

      <ConfirmationModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={confirmDelete}
        title="Delete Post"
        message="Are you sure you want to permanently delete this post? This action cannot be undone."
        confirmText="Delete"
        type="danger"
      />
    </motion.div>
  );
};

export default PostCard;
