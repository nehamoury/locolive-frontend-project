export type AdminRole =
  | 'admin'
  | 'super_admin'
  | 'moderator'
  | 'support_admin'
  | 'content_admin'
  | 'analytics_admin'
  | 'ads_manager';

export interface AdminIdentity {
  id: string;
  username: string;
  role: AdminRole;
  is_super_admin: boolean;
  permissions: string[];
}

export interface AdminStats {
  totalUsers: number;
  newUsers24h: number;
  activeUsers1h: number;
  totalConnections: number;
  reelsToday: number;
  crossingsToday: number;
  totalStories?: number;
  totalPosts?: number;
  totalReels?: number;
  totalContent?: number;
  activeWebsockets?: number;
}


export interface AdminSystemMonitor {
  dbStatus: 'ok' | 'error';
  dbLatencyMs: number;
  redisStatus: 'ok' | 'error';
  redisLatencyMs: number;
  memoryAllocMB: number;
  goroutines: number;
  websockets: number;
  uptimeSeconds: number;
}


export interface AdminUser {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string;
  email: string;
  role: string;
  status: 'online' | 'offline';
  is_banned: boolean;
  created_at: string;
}


export interface AdminCrossing {
  id: string;
  userA: AdminUser;
  userB: AdminUser;
  time: string;
  location: {
    lat: number;
    lng: number;
  } | null;
}

export interface AdminReel {
  id: string;
  videoUrl: string;
  thumbnail: string;
  user: AdminUser;
  likes: number;
  comments: number;
  isAI: boolean;
  isFlagged: boolean;
  createdAt: string;
}

export interface AdminReport {
  id: string;
  // Flat structure from backend
  reporter_id?: string;
  reporter_username?: string;
  reporter_avatar?: string;
  target_id?: string;
  target_username?: string;
  // Nested structure (alternative)
  reporter?: AdminUser;
  reported?: AdminUser;
  type?: 'user' | 'story' | 'reel' | 'post';
  target_type: 'user' | 'post' | 'reel' | 'story';
  reason: string;
  is_resolved?: boolean;
  status?: 'pending' | 'resolved' | 'ignored';
  priority_score: number;
  created_at?: string;
  createdAt?: string;
}

export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  type: 'broadcast' | 'targeted';
  targetGroup?: string;
  sentAt: string;
  deliveryCount: number;
}

export interface AppSettings {
  discoveryRadius: number;
  crossingDistance: number;
  locationUpdateInterval: number;
  reelsEnabled: boolean;
  crossingsEnabled: boolean;
}

export interface LocationStats {
  city: string;
  activeUsers: number;
  country: string;
}

export interface DailyStats {
  date: string;
  users: number;
}

export interface LiveActivity {
  type: 
    | 'user_created' 
    | 'crossing_detected' 
    | 'reel_uploaded' 
    | 'user_online'
    | 'user_location_updated'
    | 'user_location_removed'
    | 'user_location_expired'
    | 'comment_created'
    | 'post_liked'
    | 'reel_liked'
    | 'report_created';
  payload: Record<string, unknown>;
  timestamp: string;
}