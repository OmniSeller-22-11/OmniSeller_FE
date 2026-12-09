export type ChannelKey = 'shopee' | 'tiktok' | 'web';

export const CHANNELS: Record<ChannelKey, { label: string; color: string; dotClass: string }> = {
  shopee: { label: 'Shopee', color: '#EE4D2D', dotClass: 'bg-channel-shopee' },
  tiktok: { label: 'TikTok Shop', color: '#161823', dotClass: 'bg-channel-tiktok' },
  web: { label: 'Website', color: '#2563EB', dotClass: 'bg-channel-web' },
};

export const CHANNEL_ORDER: ChannelKey[] = ['shopee', 'tiktok', 'web'];
