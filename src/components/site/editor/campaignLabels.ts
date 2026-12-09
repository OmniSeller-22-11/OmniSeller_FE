import type { CampaignStatus } from '../../../types/site';

export const CAMPAIGN_STATUS_LABEL: Record<CampaignStatus, string> = {
  running: 'Đang chạy',
  upcoming: 'Sắp tới',
  ended: 'Đã kết thúc',
  disabled: 'Đang tắt',
};

export const CAMPAIGN_STATUS_CLASS: Record<CampaignStatus, string> = {
  running: 'bg-success-container text-success',
  upcoming: 'bg-[#FFF3E0] text-warning',
  ended: 'bg-brand-sand text-brand-muted',
  disabled: 'bg-brand-sand text-brand-muted',
};

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : dateFormatter.format(date);
}
