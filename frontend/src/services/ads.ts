import api from './api';

const sent = new Set<string>();

export function sendAdEvent(token: string, eventType: 'impression' | 'click'): void {
  if (!token) return;
  const key = `${token}:${eventType}`;
  if (sent.has(key)) return;
  sent.add(key);
  api.post('/ads/events', { token, event_type: eventType }).catch(() => {
    sent.delete(key);
  });
}

export function sendAdImpression(token: string, expiresAt?: string): void {
  if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) return;
  sendAdEvent(token, 'impression');
}

export function sendAdClick(token: string): void {
  sendAdEvent(token, 'click');
}

export function openAdDestination(token: string, url?: string): void {
  sendAdClick(token);
  if (url) window.open(url, '_blank', 'noopener,noreferrer');
}
