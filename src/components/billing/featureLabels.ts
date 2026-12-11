export const FEATURE_LABELS: Record<string, string> = {
  product: 'Kho sản phẩm',
  content_check: 'Kiểm tra nội dung theo luật sàn',
  pricing: 'Tính lãi sau phí và giá vốn',
  report: 'Báo cáo doanh thu và lãi',
  ads: 'Theo dõi quảng cáo',
  promotion: 'Khuyến mãi',
  workspace: 'Quản lý workspace',
  ai: 'Trợ lý AI',
  shop_limit: 'Thêm gian hàng',
  staff_limit: 'Thêm tài khoản nhân viên',
};

export function featureLabel(feature: string): string {
  return FEATURE_LABELS[feature] ?? 'Tính năng này';
}
