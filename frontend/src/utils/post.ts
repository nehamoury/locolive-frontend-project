import { nullString } from './string';

export function isValidMediaUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return lower !== 'null' && lower !== 'undefined' && lower !== 'text';
}

export function filterValidMedia<T extends { url?: unknown; type?: unknown }>(media: unknown): T[] {
  if (!Array.isArray(media)) return [];
  return media.filter((item): item is T => {
    if (!item || typeof item !== 'object') return false;
    const type = String((item as { type?: unknown }).type ?? '').trim().toLowerCase();
    if (type === 'text') return false;
    return isValidMediaUrl((item as { url?: unknown }).url);
  });
}

export interface PostLike {
  media_type?: unknown;
  media_url?: unknown;
  image_url?: unknown;
  video_url?: unknown;
  media?: unknown;
  body_text?: unknown;
  caption?: unknown;
  content?: unknown;
}

export function isTextOnlyPost(post: PostLike | null | undefined): boolean {
  if (!post) return true;
  const mediaType = String(post.media_type ?? '').trim().toLowerCase();
  if (mediaType === 'text') return true;
  if (filterValidMedia(post.media).length > 0) return false;
  if (isValidMediaUrl(post.image_url)) return false;
  if (isValidMediaUrl(post.video_url)) return false;
  if (isValidMediaUrl(post.media_url)) return false;
  return true;
}

export function getPostTextParts(post: PostLike | null | undefined): {
  primary: string;
  secondary: string;
} {
  const bodyText = nullString(post?.body_text).trim();
  const caption = nullString(post?.caption).trim();
  const content = nullString(post?.content).trim();

  if (bodyText) {
    const secondary = caption && caption !== bodyText ? caption : '';
    return { primary: bodyText, secondary };
  }
  if (caption) {
    return { primary: caption, secondary: '' };
  }
  if (content) {
    return { primary: content, secondary: '' };
  }
  return { primary: '', secondary: '' };
}

export function getPostText(post: PostLike | null | undefined): string {
  return getPostTextParts(post).primary;
}
