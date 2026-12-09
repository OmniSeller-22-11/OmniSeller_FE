export type ChannelKey = 'shopee' | 'tiktok_shop' | 'website';

export interface ChannelMeta {
  key: ChannelKey;
  label: string;
  short: string;
  color: string;
  surface: string;
}

export const CHANNELS: Record<ChannelKey, ChannelMeta> = {
  shopee: { key: 'shopee', label: 'Shopee', short: 'S', color: '#EE4D2D', surface: '#FDECE7' },
  tiktok_shop: { key: 'tiktok_shop', label: 'TikTok Shop', short: 'T', color: '#161823', surface: '#ECEBEA' },
  website: { key: 'website', label: 'Website', short: 'W', color: '#2563EB', surface: '#E8EFFD' },
};

export function channelMeta(channel: string | null | undefined): ChannelMeta {
  const normalized = (channel ?? '').toLowerCase();
  if (normalized === 'shopee') return CHANNELS.shopee;
  if (normalized === 'tiktok_shop' || normalized === 'tiktok') return CHANNELS.tiktok_shop;
  return CHANNELS.website;
}

export type ConnectionTone = 'ok' | 'busy' | 'warn' | 'error' | 'idle';

export interface ConnectionMeta {
  label: string;
  tone: ConnectionTone;
}

export function connectionMeta(status: string | null | undefined): ConnectionMeta {
  switch ((status ?? '').toLowerCase()) {
    case 'connected':
      return { label: 'Đang hoạt động', tone: 'ok' };
    case 'syncing':
      return { label: 'Đang đồng bộ', tone: 'busy' };
    case 'needs_reconnect':
    case 'expired':
      return { label: 'Cần kết nối lại', tone: 'warn' };
    case 'sync_error':
    case 'error':
      return { label: 'Lỗi đồng bộ', tone: 'error' };
    default:
      return { label: 'Chưa rõ trạng thái', tone: 'idle' };
  }
}

export const CONNECTION_TONE_CLASSES: Record<ConnectionTone, { pill: string; dot: string }> = {
  ok: { pill: 'bg-success-container text-success', dot: 'bg-success' },
  busy: { pill: 'bg-brand-sand text-brand-ink', dot: 'bg-brand-kraft animate-pulse' },
  warn: { pill: 'bg-warning-container text-warning', dot: 'bg-[#D08A1E]' },
  error: { pill: 'bg-error-container text-on-error-container', dot: 'bg-error' },
  idle: { pill: 'bg-brand-sand text-brand-muted', dot: 'bg-brand-muted' },
};

export function needsReconnect(status: string | null | undefined): boolean {
  const normalized = (status ?? '').toLowerCase();
  return normalized === 'needs_reconnect' || normalized === 'expired';
}

export function hasSyncProblem(status: string | null | undefined): boolean {
  const normalized = (status ?? '').toLowerCase();
  return needsReconnect(normalized) || normalized === 'sync_error' || normalized === 'error';
}
