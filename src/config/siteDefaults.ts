import type { SiteCampaign, SiteContent } from '../types/site';

export const TET_2027_CAMPAIGN: SiteCampaign = {
  id: 'tet-dinh-mui-2027',
  name: 'Tết Đinh Mùi 2027',
  startAt: '2026-12-01T00:00:00+07:00',
  endAt: '2027-02-07T00:00:00+07:00',
  enabled: true,
  slots: {
    'campaign.countdown': { data: { target: '2027-02-06T00:00:00+07:00', eventName: 'Tết Đinh Mùi 2027' } },
    'campaign.pill': { hidden: false, text: 'Gian hàng của bạn đã sẵn sàng bán Tết?', data: { mobileText: 'Sẵn sàng bán Tết chưa?' } },
    'campaign.band': { hidden: false },
    'campaign.title': { text: 'Sẵn sàng bán Tết 2027' },
    'campaign.body': {
      text: 'Mọi thương hiệu muốn chuyển đổi số. Đội ngũ 22.11 Creative nhận set up gian hàng, nội dung, media và vận hành để gian hàng của bạn kịp mùa cao điểm.',
    },
    'campaign.bigText': { text: '2027' },
    'auth.campaignNote': { hidden: false },
  },
};

export const DEFAULT_SITE_CONTENT: SiteContent = {
  version: 1,
  slots: {},
  campaigns: [TET_2027_CAMPAIGN],
};

export const BRAND_SWATCHES = [
  { label: 'Đen mực', value: '#141414' },
  { label: 'Giấy kem', value: '#F8F3EB' },
  { label: 'Cát', value: '#EDE3D3' },
  { label: 'Kraft', value: '#C9A27E' },
  { label: 'Đỏ 22.11', value: '#A3201B' },
  { label: 'Đỏ tươi', value: '#C0302A' },
  { label: 'Trắng', value: '#FFFFFF' },
  { label: 'Xanh lá', value: '#0E7A3D' },
  { label: 'Cam Shopee', value: '#EE4D2D' },
  { label: 'Xanh website', value: '#2563EB' },
];

export const CHANNEL_OPTIONS = [
  { value: 'shopee', label: 'Shopee' },
  { value: 'tiktok', label: 'TikTok Shop' },
  { value: 'web', label: 'Website' },
];
