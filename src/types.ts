export type ScreenRoute =
  | 'auth-register'
  | 'auth-login'
  | 'onboarding-plan'
  | 'onboarding-connect'
  | 'overview'
  | 'products'
  | 'product-edit'
  | 'stores'
  | 'ai-tasks'
  | 'pricing'
  | 'ads'
  | 'report'
  | 'promotions'
  | 'content-check'
  | 'settings-plans'
  | 'settings-staff'
  | 'settings-activity';

export interface StoreItem {
  id: string;
  name: string;
  platform: 'shopee' | 'tiktok' | 'website';
  platformLabel?: string;
  badge?: string;
  badgeColor?: string;
  storeCode: string;
  status: 'connected' | 'reconnect_needed' | 'syncing' | 'error' | 'disconnected';
  statusLabel: string;
  statusSubtext?: string;
  lastSyncText: string;
  lastSyncSubtext?: string;
  productCount: number;
  productSubtext?: string;
  syncPercent?: number;
  storeTags?: { label: string; icon: string; color: string }[];
}

export interface PermissionSet {
  products: { view: boolean; edit: boolean };
  stores: { view: boolean; edit: boolean };
  aiTasks: { view: boolean; edit: boolean };
  settings: { view: boolean; edit: boolean };
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'manager' | 'staff';
  roleLabel: string;
  avatar?: string;
  initials: string;
  isOwner?: boolean;
  storeAccessText: string;
  storeTags: { label: string; icon: string; color: string }[];
  status: 'active' | 'pending';
  statusLabel: string;
  statusSubtext?: string;
  lastActive: string;
  permissions: PermissionSet;
}

export interface ActivityLogItem {
  id: string;
  code: string;
  dateGroup: 'today' | 'yesterday' | 'older';
  dateLabel?: string;
  time: string;
  fullTimestamp: string;
  user: {
    name: string;
    role: string;
    initials: string;
    avatar?: string;
  };
  category: string;
  platform?: string;
  platformColor?: string;
  storeName?: string;
  needAttention?: boolean;
  summaryTitle: string;
  summaryFormattedHtml?: string;
  detailItem?: {
    field: string;
    sku: string;
    before: string;
    after: string;
    productName: string;
    store: string;
    canRollback?: boolean;
  };
}
