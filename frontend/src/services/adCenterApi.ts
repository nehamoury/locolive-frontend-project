import api from './api';

export interface AdvertiserProfile {
  user_id: string;
  display_name: string;
  business_category: string;
  contact_email: string;
  contact_phone: string;
  billing_name: string;
  billing_address: string;
  currency: string;
  status: string;
}

export interface AdsAccountState {
  account_type: string;
  ads_eligible: boolean;
  advertiser?: AdvertiserProfile;
}

export interface AdvertiserInput {
  account_type: 'business' | 'creator';
  display_name: string;
  business_category?: string;
  contact_email?: string;
  contact_phone?: string;
  billing_name?: string;
  billing_address?: string;
}

export interface AdvertiserSummary {
  active: number;
  paused: number;
  pending: number;
  draft: number;
  rejected: number;
  completed: number;
  total: number;
  budget_cents: number;
  spend_cents: number;
  paid_cents: number;
  impressions: number;
  clicks: number;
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

export interface AdCampaign {
  id: string;
  name: string;
  advertiser_name: string;
  objective: 'awareness' | 'traffic' | 'engagement';
  status: AdCampaignStatus;
  budget_cents: number;
  daily_budget_cents: number;
  spend_cents: number;
  paid_cents: number;
  payment_status: string;
  start_at: string | null;
  end_at: string | null;
  daily_impression_cap: number | null;
  frequency_cap_per_user: number | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdPlacementInput {
  placement: AdPlacementName;
  weight: number;
  enabled: boolean;
}

export interface AdCreativeInput {
  kind: 'post' | 'reel' | 'image' | 'video';
  post_id?: string | null;
  reel_id?: string | null;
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
  daily_budget_cents: number;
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
  review_notes: string;
  placements: AdPlacement[];
}

export interface AdCampaignDetail extends AdCampaign {
  advertiser_user_id: string | null;
  advertiser_id: string | null;
  targeting: Record<string, unknown>;
  cpm_cents: number;
  currency: string;
  impression_count: number;
  creatives: AdCreative[];
}

export interface AdDailyStat {
  day: string;
  placement: string;
  impressions: number;
  clicks: number;
  spend_cents: number;
}

export interface AdCampaignInsights {
  campaign_id: string;
  status: AdCampaignStatus;
  payment_status: string;
  budget_cents: number;
  paid_cents: number;
  spend_cents: number;
  remaining_budget_cents: number;
  impressions: number;
  reach: number;
  clicks: number;
  ctr: number;
  cpm_cents: number;
  daily: AdDailyStat[];
}

export interface AdPayment {
  id: string;
  campaign_id: string;
  advertiser_id: string;
  provider: string;
  provider_order_id: string;
  provider_payment_id: string | null;
  amount_cents: number;
  currency: string;
  status: string;
  created_at: string;
  updated_at: string;
  paid_at: string | null;
}

export interface AdPaymentOrder {
  payment: AdPayment;
  provider: string;
  provider_key: string;
  provider_order: {
    id: string;
    amount: number;
    currency: string;
  };
}

export interface AdPaymentVerifyInput {
  provider_order_id: string;
  provider_payment_id: string;
  signature: string;
}

export const adCenterApi = {
  getAccount: async (): Promise<AdsAccountState> => {
    const { data } = await api.get<AdsAccountState>('/ads/account');
    return data;
  },
  setAccountType: async (accountType: 'business' | 'creator'): Promise<AdsAccountState> => {
    const { data } = await api.put<AdsAccountState>('/ads/account-type', { account_type: accountType });
    return data;
  },
  saveAdvertiser: async (input: AdvertiserInput): Promise<AdvertiserProfile> => {
    const { data } = await api.put<AdvertiserProfile>('/ads/advertiser', input);
    return data;
  },
  getSummary: async (): Promise<AdvertiserSummary> => {
    const { data } = await api.get<AdvertiserSummary>('/ads/summary');
    return data;
  },
  listCampaigns: async (params: { status?: string; page?: number; page_size?: number } = {}): Promise<AdCampaignPage> => {
    const { data } = await api.get<AdCampaignPage>('/ads/campaigns', { params });
    return data;
  },
  createCampaign: async (input: AdCampaignInput): Promise<AdCampaign> => {
    const { data } = await api.post<AdCampaign>('/ads/campaigns', input);
    return data;
  },
  campaignAction: async (id: string, action: 'submit' | 'pause' | 'resume' | 'archive'): Promise<unknown> => {
    const { data } = await api.post(`/ads/campaigns/${id}/${action}`, {});
    return data;
  },
  getCampaign: async (id: string): Promise<AdCampaignDetail> => {
    const { data } = await api.get<AdCampaignDetail>(`/ads/campaigns/${id}`);
    return data;
  },
  updateCampaign: async (id: string, input: AdCampaignInput): Promise<AdCampaignDetail> => {
    const { data } = await api.patch<AdCampaignDetail>(`/ads/campaigns/${id}`, input);
    return data;
  },
  deleteCampaign: async (id: string): Promise<{ deleted: boolean }> => {
    const { data } = await api.delete<{ deleted: boolean }>(`/ads/campaigns/${id}`);
    return data;
  },
  getInsights: async (id: string, days = 30): Promise<AdCampaignInsights> => {
    const { data } = await api.get<AdCampaignInsights>(`/ads/campaigns/${id}/insights`, { params: { days } });
    return data;
  },
  createPaymentOrder: async (campaignId: string): Promise<AdPaymentOrder> => {
    const { data } = await api.post<AdPaymentOrder>(`/ads/campaigns/${campaignId}/payment/order`, {});
    return data;
  },
  verifyPayment: async (paymentId: string, input: AdPaymentVerifyInput): Promise<AdPayment> => {
    const { data } = await api.post<AdPayment>(`/ads/payments/${paymentId}/verify`, input);
    return data;
  },
};

export default adCenterApi;
