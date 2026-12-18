import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAdminStore } from '../stores/adminStore';
import type { LiveActivity, AdminUser } from '../types/admin';
import type { MapActiveUsersResponse, MapUser } from '../services/adminApi';
import { WS_BASE_URL } from '../services/api';
import { useAdminMe } from './useAdmin';

const BACKOFF_DELAYS_MS = [1000, 2000, 5000, 10000, 15000];

export const useAdminWebSocket = () => {
  const addActivity = useAdminStore((s) => s.addActivity);
  const setWsStatus = useAdminStore((s) => s.setWsStatus);
  const queryClient = useQueryClient();
  const { data: identity } = useAdminMe();

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const attemptRef = useRef(0);
  const unmountedRef = useRef(false);
  const wasConnectedOnceRef = useRef(false);

  const canConnect =
    !identity ||
    identity.is_super_admin ||
    identity.permissions.includes('users.view') ||
    identity.permissions.includes('logs.view');

  useEffect(() => {
    if (!canConnect) {
      setWsStatus('disconnected');
      return;
    }

    unmountedRef.current = false;

    const clearReconnectTimer = () => {
      if (reconnectTimeoutRef.current !== null) {
        window.clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    const connect = () => {
      if (unmountedRef.current) return;
      if (
        socketRef.current &&
        (socketRef.current.readyState === WebSocket.OPEN ||
          socketRef.current.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }

      const token = localStorage.getItem('token');
      const query = token ? `?token=${encodeURIComponent(token)}` : '';
      const wsUrl = `${WS_BASE_URL}/api/admin/activity${query}`;

      setWsStatus('connecting');
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        if (unmountedRef.current) {
          socket.close();
          return;
        }
        clearReconnectTimer();
        attemptRef.current = 0;
        setWsStatus('connected');

        // Reconcile map state after a reconnect in case updates occurred while offline
        if (wasConnectedOnceRef.current) {
          void queryClient.invalidateQueries({ queryKey: ['admin', 'map', 'users'] });
        }
        wasConnectedOnceRef.current = true;
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type !== 'activity' || !data.payload) return;

          const activity = data.payload as LiveActivity;
          addActivity(activity);

          switch (activity.type) {
            case 'user_location_updated': {
              const incoming = activity.payload as unknown as Partial<MapUser> | undefined;
              if (
                !incoming?.id ||
                typeof incoming.lat !== 'number' ||
                typeof incoming.lng !== 'number'
              ) {
                break;
              }
              const resolvedUser: MapUser = {
                id: incoming.id,
                username: incoming.username ?? '',
                full_name: incoming.full_name ?? '',
                avatar_url: incoming.avatar_url ?? '',
                lat: incoming.lat,
                lng: incoming.lng,
                online: true,
                status: 'online',
                last_updated: incoming.last_updated || new Date().toISOString(),
              };
              queryClient.setQueryData<MapActiveUsersResponse>(
                ['admin', 'map', 'users'],
                (old) => {
                  const prevUsers = old?.users ?? [];
                  const idx = prevUsers.findIndex((u) => u.id === resolvedUser.id);
                  const nextUsers =
                    idx >= 0
                      ? prevUsers.map((u, i) => (i === idx ? resolvedUser : u))
                      : [resolvedUser, ...prevUsers];
                  return {
                    ...(old ?? { total: nextUsers.length }),
                    users: nextUsers,
                    total: nextUsers.length,
                  };
                }
              );
              break;
            }

            case 'user_location_removed': {
              const removedId = (activity.payload as { user_id?: string } | undefined)?.user_id;
              if (removedId) {
                queryClient.setQueryData<MapActiveUsersResponse>(
                  ['admin', 'map', 'users'],
                  (old) => {
                    if (!old?.users) return old;
                    const nextUsers = old.users.filter((u) => u.id !== removedId);
                    return {
                      ...old,
                      users: nextUsers,
                      total: nextUsers.length,
                    };
                  }
                );
              }
              void queryClient.invalidateQueries({ queryKey: ['admin', 'map', 'users'] });
              break;
            }

            case 'user_location_expired':
              void queryClient.invalidateQueries({ queryKey: ['admin', 'map', 'users'] });
              break;

            case 'user_created':
              void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
              queryClient.setQueryData(['admin', 'stats'], (old: unknown) => {
                if (!old) return old;
                const stats = old as Record<string, number>;
                return {
                  ...stats,
                  totalUsers: (stats.totalUsers || 0) + 1,
                  newUsers24h: (stats.newUsers24h || 0) + 1,
                };
              });
              break;

            case 'comment_created':
              void queryClient.invalidateQueries({ queryKey: ['admin', 'comments'] });
              break;

            case 'report_created':
              void queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] });
              break;

            case 'user_online': {
              const onlineId = (activity.payload as { user_id?: string } | undefined)?.user_id;
              queryClient.setQueriesData({ queryKey: ['admin', 'users'] }, (old: unknown) => {
                const usersData = old as
                  | ({ items?: AdminUser[] } & Record<string, unknown>)
                  | undefined;
                if (!usersData || !Array.isArray(usersData.items)) return old;
                return {
                  ...usersData,
                  items: usersData.items.map((user: AdminUser) =>
                    user.id === onlineId ? { ...user, status: 'online' } : user
                  ),
                };
              });
              if (onlineId) {
                queryClient.setQueryData<MapActiveUsersResponse>(
                  ['admin', 'map', 'users'],
                  (old) => {
                    if (!old?.users) return old;
                    return {
                      ...old,
                      users: old.users.map((u) =>
                        u.id === onlineId ? { ...u, online: true, status: 'online' } : u
                      ),
                    };
                  }
                );
              }
              break;
            }

            case 'crossing_detected':
              void queryClient.invalidateQueries({ queryKey: ['admin', 'crossings'] });
              queryClient.setQueryData(['admin', 'stats'], (old: unknown) => {
                if (!old) return old;
                const stats = old as Record<string, number>;
                return { ...stats, crossingsToday: (stats.crossingsToday || 0) + 1 };
              });
              break;

            case 'reel_uploaded':
              queryClient.setQueryData(['admin', 'stats'], (old: unknown) => {
                if (!old) return old;
                const stats = old as Record<string, number>;
                return { ...stats, reelsToday: (stats.reelsToday || 0) + 1 };
              });
              break;
          }
        } catch (err) {
          console.error('Failed to parse admin activity:', err);
        }
      };

      socket.onclose = () => {
        if (socketRef.current === socket) {
          socketRef.current = null;
        }
        if (unmountedRef.current) return;
        setWsStatus('disconnected');

        const delay =
          BACKOFF_DELAYS_MS[Math.min(attemptRef.current, BACKOFF_DELAYS_MS.length - 1)];
        attemptRef.current += 1;
        clearReconnectTimer();
        reconnectTimeoutRef.current = window.setTimeout(connect, delay);
      };

      socket.onerror = () => {
        socket.close();
      };
    };

    connect();

    return () => {
      unmountedRef.current = true;
      clearReconnectTimer();
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      setWsStatus('disconnected');
    };
  }, [canConnect, addActivity, queryClient, setWsStatus]);
};
