export interface AdItem {
  is_ad: true;
  token: string;
  campaign_id: string;
  creative_id: string;
  placement: string;
  kind: string;
  headline?: string;
  caption?: string;
  cta_label?: string;
  destination_url?: string;
  media_url?: string;
  advertiser_name?: string;
  expires_at?: string;
}

export interface StoryAdItem {
  is_ad: true;
  ad_token: string;
  ad_campaign_id?: string;
  ad_creative_id?: string;
  ad_placement?: string;
  ad_headline?: string;
  ad_caption?: string;
  ad_cta_label?: string;
  ad_destination_url?: string;
  ad_media_url?: string;
  ad_advertiser_name?: string;
  ad_expires_at?: string;
}

export function isFeedAd(item: any): item is AdItem {
  return !!item && item.is_ad === true && typeof item.token === 'string' && item.token.length > 0;
}

export function isStoryAd(item: any): item is StoryAdItem {
  return !!item && item.is_ad === true && typeof item.ad_token === 'string' && item.ad_token.length > 0;
}
