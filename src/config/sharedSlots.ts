import { BRAND } from './brand';
import { CHANNEL_OPTIONS } from './siteDefaults';
import type { SlotDefaults, SlotMeta } from '../types/site';

export const HERO_ORDERS_META: SlotMeta = {
  label: 'Đơn hàng minh hoạ chạy liên tục',
  kind: 'list',
  itemLabel: 'Đơn',
  maxItems: 12,
  help: 'Các đơn này lần lượt hiện ở bảng minh hoạ trên trang chủ và trang đăng nhập.',
  fields: [
    { key: 'product', label: 'Tên sản phẩm', type: 'text' },
    { key: 'channel', label: 'Kênh', type: 'select', options: CHANNEL_OPTIONS },
    { key: 'amount', label: 'Giá trị đơn (₫)', type: 'number', min: 0 },
    { key: 'profit', label: 'Lãi của đơn (₫)', type: 'number' },
  ],
};

export const HERO_ORDERS_DEFAULTS: SlotDefaults = {
  items: [
    { product: 'Bình giữ nhiệt 900ml', channel: 'tiktok', amount: 189000, profit: 41000 },
    { product: 'Máy xay mini', channel: 'shopee', amount: 420000, profit: 37800 },
    { product: 'Set hộp quà Tết', channel: 'web', amount: 650000, profit: 182000 },
    { product: 'Nồi chiên không dầu 5L', channel: 'shopee', amount: 1290000, profit: 154800 },
    { product: 'Máy xay mini', channel: 'tiktok', amount: 420000, profit: 37800 },
    { product: 'Bình giữ nhiệt 900ml', channel: 'shopee', amount: 189000, profit: 41000 },
    { product: 'Set hộp quà Tết', channel: 'tiktok', amount: 650000, profit: 182000 },
    { product: 'Máy xay mini', channel: 'web', amount: 420000, profit: 37800 },
  ],
};

export const CONTACT_META: SlotMeta = {
  label: 'Thông tin liên hệ của 22.11',
  kind: 'fields',
  help: 'Dùng chung cho phần Về chúng tôi, chân trang và các nút liên hệ.',
  fields: [
    { key: 'phone', label: 'Số hotline', type: 'text' },
    { key: 'messenger', label: 'Link Messenger', type: 'url' },
    { key: 'facebook', label: 'Link Facebook', type: 'url' },
    { key: 'tiktok', label: 'Link TikTok', type: 'url' },
    { key: 'location', label: 'Địa chỉ', type: 'text' },
  ],
};

export const CONTACT_DEFAULTS: SlotDefaults = {
  data: {
    phone: BRAND.contact.phone,
    messenger: BRAND.contact.messenger,
    facebook: BRAND.socials.facebook,
    tiktok: BRAND.socials.tiktok,
    location: BRAND.location,
  },
};

export const COUNTDOWN_META: SlotMeta = {
  label: 'Đồng hồ đếm ngược',
  kind: 'fields',
  help: 'Đặt ngày giờ sự kiện. Hết giờ, đồng hồ và dòng "Còn ... ngày" tự ẩn.',
  fields: [
    { key: 'target', label: 'Đếm ngược tới', type: 'datetime' },
    { key: 'eventName', label: 'Tên sự kiện (dùng cho {su_kien})', type: 'text' },
  ],
};

export const COUNTDOWN_DEFAULTS: SlotDefaults = { data: { target: '', eventName: '' } };

export function phoneHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  return digits ? `tel:${digits}` : '#';
}
