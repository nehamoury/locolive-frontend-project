import api from './api';
import type {
  AdminStats,
  AdminUser,
  AdminReport,
  AdminSystemMonitor,
  AdminIdentity,
} from '../types/admin';

export type MapUserStatus = 'online' | 'recent' | 'offline';

export interface MapUser {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string;
  lat: number;
  lng: number;
  online: boolean;
  status?: MapUserStatus;
  last_updated?: string | null;
}

export interface MapActiveUsersResponse {
  users: MapUser[];
  total: number;
  counts?: {
    online: number;
    recent: number;
    offline: number;
  };
}

export type AdCampaignStatus =
  | 'draft'
  | 'pending'
  | 'active'
  | 'paused'
  | 'rejected'
  | 'completed'
  | 'archived';

export type AdPlacementName = 'feed' | 'reels' | 'stories' | 'profile_banner';

export interface AdPlacement {
  id: string;
  campaign_id: string;
  creative_id: string;
  placement: AdPlacementName;
  weight: number;
  enabled: boolean;
}

export interface AdCreative {
  id: string;
  campaign_id: string;
  kind: 'post' | 'reel' | 'image' | 'video';
  post_id: string | null;
  reel_id: string | null;
  headline: string;
  caption: string;
  cta_label: string;
  destination_url: string;
  media_url: string;
  status: string;
  placements: AdPlacement[];
}

export interface AdCampaign {
  id: string;
  name: string;
  advertiser_name: string;
  objective: 'awareness' | 'traffic' | 'engagement';
  status: AdCampaignStatus;
  budget_cents: number;
  spend_cents: number;
  start_at: string | null;
  end_at: string | null;
  daily_impression_cap: number | null;
  frequency_cap_per_user: number | null;
  targeting: Record<string, unknown>;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdCampaignDetail extends AdCampaign {
  creatives: AdCreative[];
}

export interface AdOverview {
  active: number;
  paused: number;
  pending: number;
  draft: number;
  total: number;
  active_budget_cents: number;
  active_spend_cents: number;
  ending_soon: number;
}

export interface AdPlacementInput {
  placement: AdPlacementName;
  weight: number;
  enabled: boolean;
}

export interface AdCreativeInput {
  kind: 'post' | 'reel' | 'image' | 'video';
  post_id: string | null;
  reel_id: string | null;
  headline: string;
  caption: string;
  cta_label: string;
  destination_url: string;
  media_url: string;
  placements: AdPlacementInput[];
}

export interface AdCampaignInput {
  name: string;
  advertiser_name: string;
  objective: 'awareness' | 'traffic' | 'engagement';
  budget_cents: number;
  start_at: string | null;
  end_at: string | null;
  daily_impression_cap: number | null;
  frequency_cap_per_user: number | null;
  targeting: Record<string, unknown>;
  creatives: AdCreativeInput[];
}

export interface AdCampaignPage {
  items: AdCampaign[];
  total: number;
  page: number;
  page_size: number;
}

export interface AppSettings {
  discovery_radius: number;
  crossing_distance: number;
  location_update_seconds: number;
  reels_enabled: boolean;
  crossings_enabled: boolean;
  ads_enabled: boolean;
  ads_feed_slot_every: number;
  ads_reels_slot_every: number;
  ads_max_per_session: number;
  ads_ad_free_for_premium: boolean;
  maintenance_enabled: boolean;
  version: string;
  build_date: string;
  environment: string;
}

export interface AnalyticsOverview {
  total_users: number;
  new_users_24h: number;
  active_users_1h: number;
  total_posts: number;
  total_reels: number;
  total_stories: number;
  crossings_24h: number;
  open_reports: number;
  engagement_events_24h: number;
}

export interface AnalyticsSeriesPoint {
  day: string;
  users: number;
  posts: number;
  reels: number;
  stories: number;
  likes: number;
  comments: number;
  crossings: number;
}

export interface AnalyticsSeries {
  days: number;
  series: AnalyticsSeriesPoint[];
}

export interface TopContentItem {
  id: string;
  user_id: string;
  caption: string;
  likes_count: number;
  comments_count: number;
  created_at: string;
}

export interface AnalyticsContent {
  totals: { posts: number; reels: number; stories: number };
  top_posts: TopContentItem[];
  top_reels: TopContentItem[];
}

export interface RolePermissions {
  role: string;
  permissions: string[];
}

export interface RolesResponse {
  roles: RolePermissions[];
  catalogue: string[];
  assignable: string[];
}

export interface AdminNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface SendNotificationParams {
  title: string;
  message: string;
  target: 'all' | 'online' | 'location';
  city?: string;
}

export interface CreateAdminParams {
  username: string;
  email: string;
  password: string;
  role: 'admin' | 'moderator';
}

export const adminApi = {
  // Caller's role and effective permissions (drives navigation).
  getMe: async (): Promise<AdminIdentity> => {
    const { data } = await api.get<AdminIdentity>('/admin/me');
    return data;
  },

  // A. Dashboard
  getDashboard: async (): Promise<AdminStats> => {
    const { data } = await api.get<AdminStats>('/admin/dashboard');
    return data;
  },

  // B. User Management
  getUsers: async (page: number = 1, pageSize: number = 20, search?: string): Promise<{ items: AdminUser[]; total: number }> => {
    const { data } = await api.get<{ items: AdminUser[]; total: number }>('/admin/users', {
      params: { page, page_size: pageSize, ...(search ? { q: search } : {}) },
    });
    return data;
  },

  getUserDetail: async (userId: string): Promise<any> => {
    const { data } = await api.get<any>(`/admin/users/${userId}`);
    return data;
  },

  handleUserAction: async (userId: string, action: string): Promise<any> => {
    const { data } = await api.post<any>(`/admin/users/${userId}/actions`, { action });
    return data;
  },

  searchUsers: async (query: string, page: number = 1, pageSize: number = 20): Promise<{ items: AdminUser[]; total: number }> => {
    const { data } = await api.get<{ items: AdminUser[]; total: number }>('/admin/users/search', {
      params: { q: query, page, page_size: pageSize },
    });
    return data;
  },

  // C. Content Moderation
  getContent: async (page: number = 1, pageSize: number = 20, type: string = 'all'): Promise<{ items: any[]; total: number }> => {
    const { data } = await api.get<{ items: any[]; total: number }>('/admin/content', {
      params: { page, page_size: pageSize, type },
    });
    return data;
  },

  deleteContent: async (type: 'post' | 'reel' | 'story', id: string): Promise<void> => {
    await api.delete(`/admin/${type}s/${id}`);
  },

  flagContent: async (type: 'post' | 'reel' | 'story', id: string, flagged: boolean, reason?: string): Promise<{ id: string; type: string; is_flagged: boolean }> => {
    const { data } = await api.post<{ id: string; type: string; is_flagged: boolean }>(`/admin/content/${type}/${id}/flag`, { flagged, reason });
    return data;
  },

  // D. Reports System
  getReports: async (resolved?: boolean, page: number = 1, pageSize: number = 20): Promise<{ items: AdminReport[]; total: number }> => {
    const { data } = await api.get<{ items: AdminReport[]; total: number }>('/admin/reports', {
      params: { resolved, page, page_size: pageSize },
    });
    return data;
  },

  resolveReport: async (reportId: string): Promise<AdminReport> => {
    const { data } = await api.put<AdminReport>(`/admin/reports/${reportId}/resolve`);
    return data;
  },

  // Dismiss a report without action against the reported entity.
  ignoreReport: async (reportId: string): Promise<AdminReport> => {
    const { data } = await api.put<AdminReport>(`/admin/reports/${reportId}/ignore`);
    return data;
  },

  // E. Blocks / Privacy
  getBlocks: async (page: number = 1, pageSize: number = 20): Promise<{ items: any[]; total: number }> => {
    const { data } = await api.get<{ items: any[]; total: number }>('/admin/blocks', {
      params: { page, page_size: pageSize },
    });
    return data;
  },

  // F. Engagement Inspector
  inspectEngagement: async (userId: string): Promise<any> => {
    const { data } = await api.get<any>('/admin/engagement', {
      params: { user_id: userId },
    });
    return data;
  },

  // G. Logs / Error Viewer
  // BUG-10: activity_logs has no level column, so no level filter is offered.
  getLogs: async (page: number = 1, pageSize: number = 50): Promise<{ items: any[]; total: number }> => {
    const { data } = await api.get<{ items: any[]; total: number }>('/admin/logs', {
      params: { page, page_size: pageSize },
    });
    return data;
  },

  // H. System Monitor
  getSystemMonitor: async (): Promise<AdminSystemMonitor> => {
    const { data } = await api.get<any>('/admin/system');
    return data;
  },

  // I. Comments Moderation
  getComments: async (page: number = 1, pageSize: number = 20): Promise<{ items: any[]; total: number }> => {
    const { data } = await api.get<{ items: any[]; total: number }>('/admin/comments', {
      params: { page, page_size: pageSize },
    });
    return data;
  },

  moderateComment: async (commentId: string, source: 'post' | 'reel', action: 'approve' | 'delete'): Promise<void> => {
    await api.post('/admin/comments/moderate', { comment_id: commentId, source, action });
  },

  // Live Map
  getMapActiveUsers: async (): Promise<MapActiveUsersResponse> => {
    const { data } = await api.get<MapActiveUsersResponse>('/admin/map/active');
    return data;
  },

  sendNotification: async (params: SendNotificationParams): Promise<{ recipients: number; total_target: number }> => {
    const { data } = await api.post<{ data: { recipients: number; total_target: number } }>('/admin/notifications/send', params);
    return data.data;
  },


  // J. Admins Management
  getAdmins: async (): Promise<{ items: any[]; total: number }> => {
    const { data } = await api.get<{ items: any[]; total: number }>('/admin/admins');
    return data;
  },

  createAdmin: async (params: CreateAdminParams): Promise<any> => {
    const { data } = await api.post<any>('/admin/admins', params);
    return data;
  },

  updateAdmin: async (id: string, role: string): Promise<any> => {
    const { data } = await api.put<any>(`/admin/admins/${id}`, { role });
    return data;
  },

  deleteAdmin: async (id: string): Promise<void> => {
    await api.delete(`/admin/admins/${id}`);
  },

  // K. Notifications History
  getNotifications: async (page: number = 1, pageSize: number = 20): Promise<{ items: any[]; total: number }> => {
    const { data } = await api.get<{ items: any[]; total: number }>('/admin/notifications', {
      params: { page, page_size: pageSize },
    });
    return data;
  },

  // L. Crossings
  getCrossings: async (page: number = 1, pageSize: number = 20): Promise<{ items: any[]; total: number }> => {
    const { data } = await api.get<{ items: any[]; total: number }>('/admin/crossings', {
      params: { page, page_size: pageSize },
    });
    return data;
  },

  // M. App Settings
  getSettings: async (): Promise<AppSettings> => {
    const { data } = await api.get<AppSettings>('/admin/settings');
    return data;
  },

  updateSettings: async (
    patch: Partial<Omit<AppSettings, 'version' | 'build_date' | 'environment'>>,
  ): Promise<AppSettings> => {
    const { data } = await api.put<AppSettings>('/admin/settings', patch);
    return data;
  },

  // N. Analytics (read-only)
  getAnalyticsOverview: async (): Promise<AnalyticsOverview> => {
    const { data } = await api.get<AnalyticsOverview>('/admin/analytics/overview');
    return data;
  },

  getAnalyticsGrowth: async (days: number = 30): Promise<AnalyticsSeries> => {
    const { data } = await api.get<AnalyticsSeries>('/admin/analytics/growth', { params: { days } });
    return data;
  },

  getAnalyticsEngagement: async (days: number = 30): Promise<AnalyticsSeries> => {
    const { data } = await api.get<AnalyticsSeries>('/admin/analytics/engagement', { params: { days } });
    return data;
  },

  getAnalyticsContent: async (): Promise<AnalyticsContent> => {
    const { data } = await api.get<AnalyticsContent>('/admin/analytics/content');
    return data;
  },

  // O. Role permission matrix
  getRoles: async (): Promise<RolesResponse> => {
    const { data } = await api.get<RolesResponse>('/admin/roles');
    return data;
  },

  updateRole: async (role: string, permissions: string[]): Promise<RolePermissions> => {
    const { data } = await api.put<RolePermissions>(`/admin/roles/${role}`, { permissions });
    return data;
  },

  // P. Sponsored ads campaigns
  getAdsOverview: async (): Promise<AdOverview> => {
    const { data } = await api.get<AdOverview>('/admin/ads/overview');
    return data;
  },

  getAdCampaigns: async (params: {
    status?: string;
    q?: string;
    page?: number;
    page_size?: number;
  } = {}): Promise<AdCampaignPage> => {
    const { data } = await api.get<AdCampaignPage>('/admin/ads/campaigns', { params });
    return data;
  },

  getAdCampaign: async (id: string): Promise<AdCampaignDetail> => {
    const { data } = await api.get<AdCampaignDetail>(`/admin/ads/campaigns/${id}`);
    return data;
  },

  createAdCampaign: async (input: AdCampaignInput): Promise<AdCampaignDetail> => {
    const { data } = await api.post<AdCampaignDetail>('/admin/ads/campaigns', input);
    return data;
  },

  updateAdCampaign: async (id: string, input: AdCampaignInput): Promise<AdCampaignDetail> => {
    const { data } = await api.patch<AdCampaignDetail>(`/admin/ads/campaigns/${id}`, input);
    return data;
  },

  adCampaignAction: async (
    id: string,
    action: 'submit' | 'approve' | 'reject' | 'pause' | 'resume' | 'archive',
    reason?: string,
  ): Promise<AdCampaign> => {
    const { data } = await api.post<AdCampaign>(`/admin/ads/campaigns/${id}/${action}`, {
      ...(reason ? { reason } : {}),
    });
    return data;
  },

  // Advertiser review
  getAdAdvertisers: async (params: { q?: string; page?: number; page_size?: number } = {}): Promise<{ items: any[]; total: number; page: number; page_size: number }> => {
    const { data } = await api.get<{ items: any[]; total: number; page: number; page_size: number }>('/admin/ads/advertisers', { params });
    return data;
  },

  updateAdAdvertiser: async (id: string, body: { status?: string; eligible?: boolean }): Promise<any> => {
    const { data } = await api.patch<any>(`/admin/ads/advertisers/${id}`, body);
    return data;
  },
};

export default adminApi;