import api from './api';
import type {
  AdminStats,
  AdminUser,
  AdminReport,
  AdminSystemMonitor,
} from '../types/admin';

export interface MapUser {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string;
  lat: number;
  lng: number;
  online: boolean;
}

export interface AppSettings {
  discovery_radius: number;
  crossing_distance: number;
  location_update_seconds: number;
  reels_enabled: boolean;
  crossings_enabled: boolean;
  version: string;
  build_date: string;
  environment: string;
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
  // A. Dashboard
  getDashboard: async (): Promise<AdminStats> => {
    const { data } = await api.get<AdminStats>('/admin/dashboard');
    return data;
  },

  // B. User Management
  getUsers: async (page: number = 1, pageSize: number = 20): Promise<{ items: AdminUser[]; total: number }> => {
    const { data } = await api.get<{ items: AdminUser[]; total: number }>('/admin/users', {
      params: { page, page_size: pageSize },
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

  // Legacy / Other
  getMapActiveUsers: async (): Promise<{ users: MapUser[]; total: number }> => {
    const { data } = await api.get<{ users: MapUser[]; total: number }>('/admin/map/active');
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
};

export default adminApi;