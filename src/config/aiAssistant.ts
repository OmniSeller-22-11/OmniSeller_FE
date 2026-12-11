import type { AiConfidenceValue, AiTemplate } from '../api/aiApi';

export interface AiScreenConfig {
  screen: string;
  label: string;
  template: AiTemplate;
}

export const AI_TEMPLATE_LABELS: Record<AiTemplate, string> = {
  general_qa: 'Hỏi đáp chung',
  listing_check: 'Kiểm tra listing',
  price_advice: 'Tư vấn giá',
  ads_advice: 'Tư vấn quảng cáo',
  report_explain: 'Giải thích báo cáo',
  promo_check: 'Kiểm tra khuyến mãi',
  content_check: 'Kiểm tra nội dung',
};

export const AI_TEMPLATE_QUESTIONS: Record<AiTemplate, string[]> = {
  general_qa: ['Điều này có ảnh hưởng tới lãi không?', 'Tôi nên làm gì tiếp theo?', 'Giải thích ngắn gọn giúp tôi'],
  listing_check: ['Tiêu đề này đã chuẩn SEO chưa?', 'Đoạn này có vi phạm luật sàn không?', 'Viết lại cho rõ và hấp dẫn hơn'],
  price_advice: ['Giá này có lãi không?', 'Giá hoà vốn là bao nhiêu?', 'Nên đặt giá bao nhiêu để lãi 10%?'],
  ads_advice: ['ROAS bao nhiêu thì hoà vốn?', 'Có nên tăng ngân sách không?', 'Nên đặt ROAS mục tiêu bao nhiêu cho GMV Max?'],
  report_explain: ['Vì sao con số này thay đổi?', 'Có điểm nào bất thường không?', 'Tôi nên làm gì với kết quả này?'],
  promo_check: ['Khuyến mãi này có làm lỗ không?', 'Điều kiện áp dụng đã hợp lý chưa?', 'Chồng voucher sàn thì còn lãi không?'],
  content_check: ['Đoạn này có vi phạm luật sàn không?', 'Có từ nào bị cấm không?', 'Viết lại để không bị gỡ sản phẩm'],
};

const ROUTE_SCREENS: Array<{ pattern: RegExp; config: AiScreenConfig }> = [
  { pattern: /^\/products\/[^/]+\/edit$/, config: { screen: 'product_edit', label: 'Sửa sản phẩm', template: 'listing_check' } },
  { pattern: /^\/products/, config: { screen: 'products', label: 'Sản phẩm', template: 'listing_check' } },
  { pattern: /^\/pricing/, config: { screen: 'pricing', label: 'Lợi nhuận', template: 'price_advice' } },
  { pattern: /^\/ads/, config: { screen: 'ads', label: 'Quảng cáo', template: 'ads_advice' } },
  { pattern: /^\/promotions/, config: { screen: 'promotions', label: 'Khuyến mãi', template: 'promo_check' } },
  { pattern: /^\/content-check/, config: { screen: 'content_check', label: 'Kiểm tra nội dung', template: 'content_check' } },
  { pattern: /^\/report/, config: { screen: 'report', label: 'Báo cáo', template: 'report_explain' } },
  { pattern: /^\/overview/, config: { screen: 'overview', label: 'Tổng quan', template: 'report_explain' } },
];

const DEFAULT_SCREEN: AiScreenConfig = { screen: 'general', label: 'Trang hiện tại', template: 'general_qa' };

export function screenForPath(pathname: string): AiScreenConfig {
  return ROUTE_SCREENS.find((item) => item.pattern.test(pathname))?.config ?? DEFAULT_SCREEN;
}

export const AI_FIELD_LABELS: Record<string, string> = {
  selected_text: 'Đoạn đã chọn',
  'product.name': 'Tên sản phẩm',
  'product.description': 'Mô tả',
  'product.price': 'Giá bán',
  'campaign.target_roas': 'ROAS mục tiêu',
  'campaign.daily_budget': 'Ngân sách mỗi ngày',
  'promotion.discount_value': 'Mức giảm',
  'promotion.max_discount': 'Giảm tối đa',
};

export const AI_METRIC_LABELS: Record<string, string> = {
  'product.price': 'Giá bán',
  'product.cost_of_goods': 'Giá vốn',
  'product.stock': 'Tồn kho',
  'pricing.total_fees': 'Phí sàn và thuế',
  'pricing.contribution_margin': 'Lãi trước quảng cáo',
  'pricing.contribution_margin_pct': 'Biên trước quảng cáo',
  'pricing.ad_cost_per_order': 'Quảng cáo mỗi đơn',
  'pricing.profit_after_ads': 'Lãi sau quảng cáo',
  'pricing.profit_after_ads_pct': 'Biên sau quảng cáo',
  'pricing.breakeven_roas': 'ROAS hoà vốn',
  'pricing.breakeven_price': 'Giá hoà vốn',
  'pricing.target_margin_pct': 'Biên mục tiêu',
  'pricing.target_roas': 'ROAS mục tiêu',
  'pricing.price_for_target_margin': 'Giá đạt biên mục tiêu',
  'pricing.profit_gain_at_target_price': 'Lãi thêm ở giá mục tiêu',
  'orders.count': 'Số đơn',
  'orders.gmv': 'Doanh thu',
  'orders.cancelled_rate_pct': 'Tỷ lệ huỷ',
  'orders.delivered_rate_pct': 'Tỷ lệ giao thành công',
  'orders.data_span_days': 'Số ngày có dữ liệu',
  'text.selected_length': 'Độ dài đoạn chọn',
  'pricing.profit_after_ads_pct_at_target_price': 'Biên sau quảng cáo ở giá mục tiêu',
  'ads.daily_budget': 'Ngân sách mỗi ngày',
  'ads.roas_short_window': 'ROAS 7 ngày',
  'ads.roas_long_window': 'ROAS 30 ngày',
  'ads.spend_short_window': 'Chi phí 7 ngày',
  'ads.gmv_short_window': 'Doanh thu 7 ngày',
  'ads.projected_daily_profit': 'Lãi dự kiến mỗi ngày',
  'ads.budget_scale_down': 'Ngân sách giảm một bước',
  'ads.budget_scale_up': 'Ngân sách tăng một bước',
  'promo.loss_sku_count': 'SKU lỗ sau khuyến mãi',
  'promo.low_sku_count': 'SKU dưới biên mục tiêu',
  'promo.worst_profit_after': 'Lãi thấp nhất sau khuyến mãi',
  'promo.safe_discount_value': 'Mức giảm an toàn',
  'promo.safe_max_discount': 'Giảm tối đa an toàn',
  'promo.max_budget': 'Chi khuyến mãi tối đa',
  'report.gmv': 'Doanh thu',
  'report.orders': 'Số đơn',
  'report.aov': 'Giá trị đơn trung bình',
  'report.gmv_change_pct': 'Doanh thu so kỳ trước',
  'report.gmv_change': 'Doanh thu thay đổi',
  'report.orders_effect': 'Phần do số đơn',
  'report.aov_effect': 'Phần do giá trị đơn',
  'content.hit_count': 'Số vi phạm nội dung',
  'content.critical_count': 'Vi phạm nghiêm trọng',
};

export function evidenceLabel(reference: string | null): string | null {
  if (!reference) return null;
  if (reference === 'selected_text') return 'Đoạn chọn';
  if (reference === 'question') return 'Câu hỏi';
  if (reference.startsWith('law.') || reference.startsWith('shopee.') || reference.startsWith('tiktok.') || reference.startsWith('content.')) return 'Bộ luật nội dung';
  if (reference.startsWith('report.')) return 'Báo cáo';
  if (reference.startsWith('pricing.')) return 'Máy tính lãi';
  if (reference.startsWith('orders.')) return 'Đơn hàng';
  if (reference.startsWith('ads.projected')) return 'Mô phỏng ngân sách';
  if (reference.startsWith('ads.')) return 'Báo cáo quảng cáo';
  if (reference.startsWith('promo.')) return 'Mô phỏng khuyến mãi';
  if (reference.startsWith('product')) return 'Sản phẩm';
  if (reference.startsWith('text.')) return 'Đoạn chọn';
  if (reference === 'shop') return 'Gian hàng';
  return AI_METRIC_LABELS[reference] ?? null;
}

export const AI_CONFIDENCE_LABELS: Record<AiConfidenceValue, string> = {
  high: 'Độ tin cậy cao',
  medium: 'Độ tin cậy vừa',
  low: 'Độ tin cậy thấp',
};

export const AI_DISMISS_REASONS = ['Không đúng ngữ cảnh', 'Số liệu chưa đúng', 'Đã biết rồi', 'Khó áp dụng'];

export const AI_SELECTION_LIMIT = 4000;
