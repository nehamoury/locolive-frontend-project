import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import adminApi from '../services/adminApi';
import { useAdminStore } from '../stores/adminStore';


export const useAdminMe = () => {
  return useQuery({
    queryKey: ['admin', 'me'],
    queryFn: () => adminApi.getMe(),
    staleTime: 60000,
  });
};

// Returns a predicate for hiding actions the current admin may not perform.
// While the identity loads, or if it failed, actions stay visible: the API is
// the actual gate, this only avoids offering buttons that would 403.
export const useAdminPermission = () => {
  const { data } = useAdminMe();
  return (permission: string) => !data || data.is_super_admin || data.permissions.includes(permission);
};

export const useAdminDashboard = () => {
  return useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => adminApi.getDashboard(),
    refetchInterval: 30000,
  });
};

export const useAdminUsers = (page: number = 1, pageSize: number = 20, search?: string) => {
  return useQuery({
    queryKey: ['admin', 'users', page, pageSize, search ?? ''],
    queryFn: () => adminApi.getUsers(page, pageSize, search),
  });
};

export const useAdminUserDetail = (userId: string) => {
  return useQuery({
    queryKey: ['admin', 'users', userId],
    queryFn: () => adminApi.getUserDetail(userId),
    enabled: !!userId,
  });
};

export const useAdminStories = (page: number = 1, pageSize: number = 20) => {
  return useQuery({
    queryKey: ['admin', 'stories', page, pageSize],
    queryFn: () => adminApi.getContent(page, pageSize, 'story'),
  });
};

export const useAdminUserAction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, action }: { userId: string; action: string }) => 
      adminApi.handleUserAction(userId, action),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'users', userId] });
    },
  });
};

export const useAdminContent = (page: number = 1, pageSize: number = 20, type: string = 'all') => {
  return useQuery({
    queryKey: ['admin', 'content', page, pageSize, type],
    queryFn: () => adminApi.getContent(page, pageSize, type),
  });
};

export const useAdminReports = (resolved?: boolean, page: number = 1, pageSize: number = 20) => {
  return useQuery({
    queryKey: ['admin', 'reports', resolved, page, pageSize],
    queryFn: () => adminApi.getReports(resolved, page, pageSize),
  });
};

export const useAdminLogs = (page: number = 1, pageSize: number = 50) => {
  return useQuery({
    queryKey: ['admin', 'logs', page, pageSize],
    queryFn: () => adminApi.getLogs(page, pageSize),
  });
};

export const useAdminSystemMonitor = () => {
  return useQuery({
    queryKey: ['admin', 'system'],
    queryFn: () => adminApi.getSystemMonitor(),
    refetchInterval: 10000,
  });
};

export const useAdminDeletePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteContent('post', id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'content'] });
    },
  });
};

export const useAdminDeleteReel = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteContent('reel', id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'content'] });
    },
  });
};

export const useAdminFlagContent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ type, id, flagged, reason }: { type: 'post' | 'reel' | 'story'; id: string; flagged: boolean; reason?: string }) =>
      adminApi.flagContent(type, id, flagged, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'content'] });
    },
  });
};

export const useAdminDeleteStory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteContent('story', id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'content'] });
    },
  });
};

export const useAdminAdmins = () => {
  return useQuery({
    queryKey: ['admin', 'admins'],
    queryFn: () => adminApi.getAdmins(),
  });
};

export const useAdminNotifications = (page: number = 1, pageSize: number = 20) => {
  return useQuery({
    queryKey: ['admin', 'notifications', page, pageSize],
    queryFn: () => adminApi.getNotifications(page, pageSize),
  });
};

export const useAdminCrossings = (page: number = 1, pageSize: number = 20) => {
  return useQuery({
    queryKey: ['admin', 'crossings', page, pageSize],
    queryFn: () => adminApi.getCrossings(page, pageSize),
  });
};

export const useAdminMapUsers = () => {
  const wsStatus = useAdminStore((s) => s.wsStatus);
  return useQuery({
    queryKey: ['admin', 'map', 'users'],
    queryFn: () => adminApi.getMapActiveUsers(),
    // Fast 5s fallback polling when WS is offline; 30s reconciliation poll when WS is connected
    // so 5m online -> recent -> offline transitions and TTL expiries stay accurate.
    refetchInterval: wsStatus === 'connected' ? 30000 : 5000,
  });
};

export const useAdminSettings = () => {
  return useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: () => adminApi.getSettings(),
  });
};

export const useUpdateAdminSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: Parameters<typeof adminApi.updateSettings>[0]) => adminApi.updateSettings(patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
    },
  });
};

// --- Analytics ---------------------------------------------------------------

export const useAdminAnalyticsOverview = () => {
  return useQuery({
    queryKey: ['admin', 'analytics', 'overview'],
    queryFn: () => adminApi.getAnalyticsOverview(),
    refetchInterval: 60000,
  });
};

export const useAdminAnalyticsGrowth = (days: number) => {
  return useQuery({
    queryKey: ['admin', 'analytics', 'growth', days],
    queryFn: () => adminApi.getAnalyticsGrowth(days),
  });
};

export const useAdminAnalyticsEngagement = (days: number) => {
  return useQuery({
    queryKey: ['admin', 'analytics', 'engagement', days],
    queryFn: () => adminApi.getAnalyticsEngagement(days),
  });
};

export const useAdminAnalyticsContent = () => {
  return useQuery({
    queryKey: ['admin', 'analytics', 'content'],
    queryFn: () => adminApi.getAnalyticsContent(),
  });
};

// --- Roles & permissions -----------------------------------------------------

export const useAdminRoles = () => {
  return useQuery({
    queryKey: ['admin', 'roles'],
    queryFn: () => adminApi.getRoles(),
  });
};

export const useUpdateAdminRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ role, permissions }: { role: string; permissions: string[] }) =>
      adminApi.updateRole(role, permissions),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'roles'] });
      // The caller's own permission list may have changed.
      queryClient.invalidateQueries({ queryKey: ['admin', 'me'] });
    },
  });
};
// --- Sponsored ads -----------------------------------------------------------

export const useAdsOverview = () => {
  return useQuery({
    queryKey: ['admin', 'ads', 'overview'],
    queryFn: () => adminApi.getAdsOverview(),
  });
};

export const useAdCampaigns = (
  status: string = '',
  search: string = '',
  page: number = 1,
  pageSize: number = 20,
) => {
  return useQuery({
    queryKey: ['admin', 'ads', 'campaigns', status, search, page, pageSize],
    queryFn: () => adminApi.getAdCampaigns({ status: status || undefined, q: search || undefined, page, page_size: pageSize }),
  });
};

export const useAdCampaign = (id: string) => {
  return useQuery({
    queryKey: ['admin', 'ads', 'campaign', id],
    queryFn: () => adminApi.getAdCampaign(id),
    enabled: !!id,
  });
};

export const useCreateAdCampaign = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<typeof adminApi.createAdCampaign>[0]) => adminApi.createAdCampaign(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'ads'] });
    },
  });
};

export const useUpdateAdCampaign = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof adminApi.updateAdCampaign>[1] }) =>
      adminApi.updateAdCampaign(id, input),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'ads'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'ads', 'campaign', id] });
    },
  });
};

export const useAdCampaignAction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action, reason }: {
      id: string;
      action: 'submit' | 'approve' | 'reject' | 'pause' | 'resume' | 'archive';
      reason?: string;
    }) => adminApi.adCampaignAction(id, action, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'ads'] });
    },
  });
};
