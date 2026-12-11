export interface NavItem {
  route: string;
  path: string;
  label: string;
  icon: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Vận hành',
    items: [
      { route: 'overview', path: '/overview', label: 'Tổng quan', icon: 'space_dashboard' },
      { route: 'products', path: '/products', label: 'Sản phẩm', icon: 'inventory_2' },
      { route: 'stores', path: '/stores', label: 'Gian hàng', icon: 'storefront' },
      { route: 'ai-tasks', path: '/ai-tasks', label: 'Trợ lý AI', icon: 'auto_awesome' },
    ],
  },
  {
    label: 'Phân tích',
    items: [
      { route: 'pricing', path: '/pricing', label: 'Lợi nhuận P&L', icon: 'calculate' },
      { route: 'ads', path: '/ads', label: 'Quảng cáo', icon: 'campaign' },
      { route: 'promotions', path: '/promotions', label: 'Khuyến mãi', icon: 'sell' },
      { route: 'content-check', path: '/content-check', label: 'Kiểm tra nội dung', icon: 'fact_check' },
      { route: 'report', path: '/report', label: 'Báo cáo', icon: 'monitoring' },
    ],
  },
];

export const SETTINGS_ITEMS: NavItem[] = [
  { route: 'settings-plans', path: '/settings/plans', label: 'Gói dịch vụ', icon: 'workspace_premium' },
  { route: 'settings-staff', path: '/settings/staff', label: 'Nhân viên và phân quyền', icon: 'group' },
  { route: 'settings-activity', path: '/settings/activity', label: 'Nhật ký hoạt động', icon: 'history' },
];

export const ADMIN_GROUP: NavGroup = {
  label: 'Quản trị 22.11',
  items: [{ route: 'admin-ai-costs', path: '/admin/ai-costs', label: 'Chi phí AI', icon: 'payments' }],
};

const ALL_ITEMS = [...NAV_GROUPS.flatMap((group) => group.items), ...SETTINGS_ITEMS, ...ADMIN_GROUP.items];

export function routeForPath(pathname: string): NavItem {
  if (pathname.startsWith('/products/')) return ALL_ITEMS.find((item) => item.route === 'products') ?? ALL_ITEMS[0];
  return ALL_ITEMS.find((item) => item.path === pathname) ?? ALL_ITEMS[0];
}

export function pathForRoute(route: string): string | undefined {
  return ALL_ITEMS.find((item) => item.route === route)?.path;
}

export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[words.length - 2][0]}${words[words.length - 1][0]}`.toUpperCase();
}
