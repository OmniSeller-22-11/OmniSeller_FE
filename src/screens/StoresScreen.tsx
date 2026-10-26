import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { StoreItem } from '../types';
import { shopApi, ShopResponseDto } from '../api/shopApi';
import { useAuth } from '../hooks/useAuth';

const mapShopToStoreItem = (shop: ShopResponseDto): StoreItem => ({
  id: shop.id,
  name: shop.shopName,
  platform: shop.channel as StoreItem['platform'],
  platformLabel: shop.channel === 'shopee' ? 'Shopee' : shop.channel === 'tiktok' ? 'TikTok Shop' : 'Website',
  storeCode: shop.externalShopId,
  status: shop.connectionStatus === 'CONNECTED' ? 'connected'
    : shop.connectionStatus === 'SYNCING' ? 'syncing'
    : shop.connectionStatus === 'RECONNECT_NEEDED' ? 'reconnect_needed'
    : shop.connectionStatus === 'ERROR' ? 'error' : 'connected',
  statusLabel: shop.connectionStatus === 'CONNECTED' ? 'Đã kết nối'
    : shop.connectionStatus === 'SYNCING' ? 'Đang đồng bộ'
    : shop.connectionStatus === 'RECONNECT_NEEDED' ? 'Cần kết nối lại'
    : shop.connectionStatus === 'ERROR' ? 'Lỗi kết nối' : 'Đã kết nối',
  lastSyncText: shop.lastSyncedAt ? new Date(shop.lastSyncedAt).toLocaleString('vi-VN') : 'Chưa đồng bộ',
  lastSyncSubtext: '',
  productCount: shop.productCount ?? 0,
  productSubtext: '',
});

export const StoresScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncFrequency, setSyncFrequency] = useState('15m');
  const [isRefreshingId, setIsRefreshingId] = useState<string | null>(null);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchShops = useCallback(() => {
    if (!workspace) return;
    shopApi.getShops(workspace.id)
      .then(res => setStores(res.data.data.map(mapShopToStoreItem)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [workspace]);

  useEffect(() => { fetchShops(); }, [fetchShops]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleUpdateStore = async (id: string) => {
    if (!workspace) return;
    setIsRefreshingId(id);
    try {
      await shopApi.triggerSync(workspace.id, id);
      showToast('Đã đồng bộ dữ liệu gian hàng thành công!');
      fetchShops();
    } catch {
      showToast('Không thể đồng bộ. Vui lòng thử lại.');
    } finally {
      setIsRefreshingId(null);
    }
  };

  const handleReconnectShop = async (id: string) => {
    if (!workspace) return;
    try {
      await shopApi.reconnectShop(workspace.id, id);
      setBannerDismissed(true);
      showToast('Đã kết nối lại thành công!');
      fetchShops();
    } catch {
      showToast('Không thể kết nối lại. Vui lòng thử lại.');
    }
  };

  const activeCount = stores.filter(s => s.status === 'connected').length;
  const syncingCount = stores.filter(s => s.status === 'syncing').length;
  const attentionCount = stores.filter(s => s.status === 'reconnect_needed' || s.status === 'error').length;

  return (
    <div className="w-full min-h-screen bg-surface pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-on-surface text-white px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2  text-[13px] animate-in fade-in slide-in-from-top-2">
          <span className="material-symbols-outlined text-[18px] text-success">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1600px] w-full mx-auto">
        {/* Header and Action Buttons */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-[28px] font-bold text-on-surface tracking-tight">
              Quản lý gian hàng & Đồng bộ dữ liệu
            </h1>
            <p className=" text-[14px] text-on-surface-variant mt-0.5">
              Tự động đồng bộ sản phẩm, tồn kho và đơn hàng đa sàn theo chu kỳ
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/settings/activity')}
              className="h-10 px-4 rounded-lg bg-white text-on-surface  text-[14px] font-medium hover:bg-surface-container-high transition-colors flex items-center gap-1.5 shadow-sm border border-outline-border whitespace-nowrap cursor-pointer"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">history</span>
              <span>Nhật ký đồng bộ</span>
            </button>
            <button
              onClick={() => setShowConnectModal(true)}
              className="h-10 px-4 rounded-lg bg-primary-container text-white  text-[14px] font-semibold hover:bg-primary transition-all shadow-sm flex items-center gap-1.5 active:scale-95 whitespace-nowrap cursor-pointer"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Kết nối gian hàng</span>
            </button>
          </div>
        </div>

        {/* Warning Banner — shown only when a store needs reconnecting */}
        {!bannerDismissed && attentionCount > 0 && (
          <div className="bg-amber-50 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-sm border border-amber-200">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center shrink-0 text-warning">
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  warning
                </span>
              </div>
              <p className=" text-[14px] text-amber-900 leading-snug">
                {stores.filter(s => s.status === 'reconnect_needed' || s.status === 'error').map(s => s.name).join(', ')}: Phiên đăng nhập đã hết hạn, vui lòng kết nối lại
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
              <button
                onClick={() => {
                  const reconnectStore = stores.find(s => s.status === 'reconnect_needed');
                  if (reconnectStore) handleReconnectShop(reconnectStore.id);
                }}
                className="h-9 px-4 rounded-lg bg-primary-container text-white  text-[13px] font-semibold hover:bg-primary transition-all shadow-sm flex items-center gap-1.5 active:scale-95 whitespace-nowrap cursor-pointer"
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">bolt</span>
                <span>Kết nối lại ngay</span>
              </button>
              <button
                onClick={() => setBannerDismissed(true)}
                className="text-amber-800 hover:text-amber-950 p-1 rounded"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          </div>
        )}

        {/* 4 Stat Cards */}
        <div className="bg-white rounded-xl shadow-sm border border-outline-border overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-outline-border">
          {/* Card 1: Tổng số gian hàng */}
          <div className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <span className=" text-[12px] text-on-surface-muted block font-medium">
                Tổng số gian hàng
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-heading text-[28px] font-bold text-on-surface tabular-nums">
                  {stores.length}
                </span>
                <span className=" text-[12px] text-on-surface-muted">kết nối</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-primary shrink-0">
              <span className="material-symbols-outlined text-[22px]">store</span>
            </div>
          </div>

          {/* Card 2: Đang hoạt động tốt */}
          <div className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <span className=" text-[12px] text-success block font-medium">
                Đang hoạt động tốt
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-heading text-[28px] font-bold text-success tabular-nums">
                  {activeCount}
                </span>
                <span className=" text-[12px] text-on-surface-muted truncate">kênh</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-success shrink-0">
              <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                check_circle
              </span>
            </div>
          </div>

          {/* Card 3: Đang đồng bộ */}
          <div className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <span className=" text-[12px] text-primary-container block font-medium">
                Đang đồng bộ
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-heading text-[28px] font-bold text-primary-container tabular-nums">
                  {syncingCount}
                </span>
                <span className=" text-[12px] text-on-surface-muted truncate">kênh</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-primary shrink-0">
              <span className="material-symbols-outlined text-[22px] animate-spin">sync</span>
            </div>
          </div>

          {/* Card 4: Cần chú ý */}
          <div className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <span className=" text-[12px] text-warning block font-medium">
                Cần chú ý
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-heading text-[28px] font-bold text-warning tabular-nums">
                  {attentionCount}
                </span>
                <span className=" text-[12px] text-on-surface-muted truncate">kênh</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-warning shrink-0">
              <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                error
              </span>
            </div>
          </div>
        </div>

        {/* Stores Table List */}
        <div className="bg-white rounded-xl shadow-sm border border-outline-border overflow-hidden flex flex-col">
          {/* Header Row */}
          <div className="hidden lg:grid grid-cols-12 gap-4 px-6 py-3 bg-surface-container-low text-on-surface-muted  text-[12px] font-semibold select-none border-b border-outline-border">
            <div className="col-span-4">Gian hàng & nền tảng</div>
            <div className="col-span-2">Trạng thái kết nối</div>
            <div className="col-span-2">Lần cập nhật cuối</div>
            <div className="col-span-2 text-right">Quy mô sản phẩm</div>
            <div className="col-span-2 text-right min-w-[160px]">Thao tác</div>
          </div>

          {/* Row Items */}
          <div className="flex flex-col divide-y divide-outline-border">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <span className="material-symbols-outlined text-[32px] text-primary-container animate-spin">progress_activity</span>
              </div>
            ) : stores.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-on-surface-muted  text-[14px]">
                <span className="material-symbols-outlined text-[40px] mb-2">storefront</span>
                <span>Chưa có gian hàng nào. Hãy kết nối gian hàng đầu tiên!</span>
              </div>
            ) : null}
            {stores.map(store => {
              const isRefreshing = isRefreshingId === store.id;

              return (
                <motion.div
                  key={store.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(stores.indexOf(store), 10) * 0.05, duration: 0.2 }}
                  className={`grid grid-cols-1 lg:grid-cols-12 gap-4 px-6 py-4 transition-colors items-center ${
                    store.status === 'reconnect_needed'
                      ? 'bg-amber-50/30 hover:bg-amber-50/60'
                      : store.status === 'error'
                      ? 'bg-red-50/30 hover:bg-red-50/60'
                      : 'bg-white hover:bg-surface-container-low/50'
                  }`}
                >
                  {/* Column 1: Store info */}
                  <div className="col-span-1 lg:col-span-4 flex items-center gap-4 min-w-0">
                    <div className="relative shrink-0">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center p-2 shadow-xs ${
                          store.platform === 'shopee'
                            ? 'bg-orange-50 text-[#EE4D2D]'
                            : store.platform === 'tiktok'
                            ? 'bg-stone-100 text-[#161823]'
                            : 'bg-red-50 text-error'
                        }`}
                      >
                        {store.platform === 'shopee' && (
                          <svg aria-label="Shopee Platform" className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                            <path d="M19.38 6.94a1.86 1.86 0 0 0-1.46-.72h-2.14a3.86 3.86 0 0 0-7.56 0H6.08a1.86 1.86 0 0 0-1.84 2.12l1.6 11.23A2.88 2.88 0 0 0 8.68 22h6.64a2.88 2.88 0 0 0 2.84-2.43l1.6-11.23a1.86 1.86 0 0 0-.38-1.4zM12 4.14a2.12 2.12 0 0 1 2.05 1.58H9.95A2.12 2.12 0 0 1 12 4.14zm4.8 15.08a1.14 1.14 0 0 1-1.12.98H9.04a1.14 1.14 0 0 1-1.12-.98L6.42 8.44h11.16z"></path>
                          </svg>
                        )}
                        {store.platform === 'tiktok' && (
                          <svg aria-label="TikTok Shop" className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.12V9.32a6.34 6.34 0 0 0-.86-.06 6.34 6.34 0 0 0-6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 0 0 0 6.34-6.34V9.06a8.28 8.28 0 0 0 5-1.68l-1.23-.69z"></path>
                          </svg>
                        )}
                        {store.platform === 'website' && (
                          <span className="material-symbols-outlined text-[24px]">language</span>
                        )}
                      </div>

                      {/* Small badge dot on icon */}
                      {store.status === 'connected' && (
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full flex items-center justify-center text-white ring-2 ring-white">
                          <span className="material-symbols-outlined text-[10px]">check</span>
                        </span>
                      )}
                      {store.status === 'reconnect_needed' && (
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-amber-500 rounded-full flex items-center justify-center text-white ring-2 ring-white">
                          <span className="material-symbols-outlined text-[10px]">priority_high</span>
                        </span>
                      )}
                      {store.status === 'syncing' && (
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-primary-container rounded-full flex items-center justify-center text-white ring-2 ring-white">
                          <span className="material-symbols-outlined text-[10px] animate-spin">refresh</span>
                        </span>
                      )}
                      {store.status === 'error' && (
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-white ring-2 ring-white">
                          <span className="material-symbols-outlined text-[10px]">close</span>
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-heading text-[15px] font-semibold text-on-surface truncate">
                          {store.name}
                        </span>
                        {store.badge && (
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${store.badgeColor || 'bg-surface-container text-on-surface-variant'}`}>
                            {store.badge}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-on-surface-muted  text-[12px]">
                        ID: {store.storeCode}
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Status */}
                  <div className="col-span-1 lg:col-span-2 flex flex-col justify-center">
                    {store.status === 'connected' && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-success  text-[13px] font-semibold w-max">
                        <span className="w-2 h-2 rounded-full bg-success"></span>
                        {store.statusLabel}
                      </span>
                    )}

                    {store.status === 'reconnect_needed' && (
                      <>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-warning  text-[13px] font-semibold w-max">
                          <span className="material-symbols-outlined text-[15px] text-warning" style={{ fontVariationSettings: "'FILL' 1" }}>
                            warning
                          </span>
                          {store.statusLabel}
                        </span>
                        {store.statusSubtext && (
                          <span className=" text-[12px] text-warning mt-1">
                            {store.statusSubtext}
                          </span>
                        )}
                      </>
                    )}

                    {store.status === 'syncing' && (
                      <div className="flex flex-col gap-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary-container text-white  text-[13px] font-semibold w-max shadow-xs">
                          <span className="material-symbols-outlined text-[13px] animate-spin">
                            progress_activity
                          </span>
                          {store.statusLabel}
                        </span>
                        <div className="w-32 h-1.5 bg-surface-container rounded-full overflow-hidden">
                          <div
                            className="bg-primary-container h-full rounded-full transition-all duration-500"
                            style={{ width: `${store.syncPercent || 78}%` }}
                          ></div>
                        </div>
                      </div>
                    )}

                    {store.status === 'error' && (
                      <>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-error  text-[13px] font-semibold w-max">
                          <span className="w-2 h-2 rounded-full bg-error"></span>
                          {store.statusLabel}
                        </span>
                        {store.statusSubtext && (
                          <span className=" text-[12px] text-error mt-1">
                            {store.statusSubtext}
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Column 3: Last Sync */}
                  <div className="col-span-1 lg:col-span-2 flex flex-col justify-center">
                    <span className=" text-[14px] text-on-surface font-medium">
                      {store.lastSyncText}
                    </span>
                    <span className=" text-[12px] text-on-surface-muted">
                      {store.lastSyncSubtext}
                    </span>
                  </div>

                  {/* Column 4: Product Count */}
                  <div className="col-span-1 lg:col-span-2 flex lg:flex-col lg:items-end justify-between items-center">
                    <span className=" text-[14px] text-on-surface font-semibold tabular-nums">
                      {store.productCount} sản phẩm
                    </span>
                    <span className=" text-[12px] text-on-surface-muted">
                      {store.productSubtext}
                    </span>
                  </div>

                  {/* Column 5: Action Button */}
                  <div className="col-span-1 lg:col-span-2 flex items-center justify-end min-w-[160px]">
                    {store.status === 'connected' && (
                      <button
                        onClick={() => handleUpdateStore(store.id)}
                        disabled={isRefreshing}
                        className="h-9 px-4 rounded-lg border border-outline-border bg-white text-on-surface  text-[12px] font-semibold hover:bg-surface-container-low transition-colors flex items-center gap-1 whitespace-nowrap shadow-xs cursor-pointer disabled:opacity-60"
                        type="button"
                      >
                        <span className={`material-symbols-outlined text-[16px] ${isRefreshing ? 'animate-spin text-primary-container' : ''}`}>
                          autorenew
                        </span>
                        <span>{isRefreshing ? 'Đang cập nhật...' : 'Cập nhật ngay'}</span>
                      </button>
                    )}

                    {store.status === 'reconnect_needed' && (
                      <button
                        onClick={() => handleReconnectShop(store.id)}
                        className="h-9 px-4 rounded-lg bg-primary-container text-white  text-[12px] font-semibold hover:bg-primary transition-all flex items-center gap-1 whitespace-nowrap shadow-xs active:scale-95 cursor-pointer"
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[16px]">link</span>
                        <span>Kết nối lại</span>
                      </button>
                    )}

                    {store.status === 'syncing' && (
                      <button
                        className="h-9 px-4 rounded-lg bg-surface-container-high text-on-surface-variant opacity-70  text-[12px] font-semibold cursor-not-allowed flex items-center gap-1 whitespace-nowrap"
                        disabled
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                        <span>Đang đồng bộ</span>
                      </button>
                    )}

                    {store.status === 'error' && (
                      <button
                        onClick={() => handleReconnectShop(store.id)}
                        className="h-9 px-4 rounded-lg border border-red-200 bg-red-50 text-error  text-[12px] font-semibold hover:bg-red-100 transition-colors flex items-center gap-1 whitespace-nowrap shadow-xs active:scale-95 cursor-pointer"
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[16px]">replay</span>
                        <span>Thử lại ngay</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Table Bottom Footer: Auto-sync frequency */}
          <div className="px-6 py-4 bg-white flex flex-col md:flex-row items-center justify-between gap-4 border-t border-outline-border">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5 text-on-surface-variant  text-[13px]">
                <span className="material-symbols-outlined text-[18px] text-primary">schedule</span>
                <span>Tự động cập nhật mỗi:</span>
              </div>
              <div className="relative inline-block">
                <select
                  value={syncFrequency}
                  onChange={(e) => setSyncFrequency(e.target.value)}
                  className="appearance-none bg-surface-container pl-3 pr-8 py-1.5 rounded-lg  text-[13px] font-semibold text-on-surface cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-container/20 transition-all border border-transparent"
                >
                  <option value="15m">15 phút</option>
                  <option value="1h">1 giờ</option>
                  <option value="6h">6 giờ</option>
                </select>
                <span className="material-symbols-outlined text-[16px] text-on-surface-variant absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  expand_more
                </span>
              </div>
              <span className="text-outline-variant hidden sm:inline">•</span>
              <span className=" text-[13px] text-on-surface-muted">
                Tần suất quét: <strong className="text-on-surface font-semibold">{syncFrequency === "15m" ? "Mỗi 15 phút" : syncFrequency === "1h" ? "Mỗi 1 giờ" : syncFrequency === "6h" ? "Mỗi 6 giờ" : "Thủ công"}</strong>
              </span>
            </div>

            <div className="text-[12px] text-on-surface-muted  flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px] text-success">verified</span>
              <span>Chuẩn đồng bộ Webhook 2 chiều thời gian thực</span>
            </div>
          </div>
        </div>
      </div>

      {/* Connect Store Modal */}
      {showConnectModal && (
        <div className="fixed inset-0 bg-inverse-surface/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-border">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary-container">add_business</span>
                <h3 className="font-heading font-bold text-[18px] text-on-surface">
                  Thêm kết nối gian hàng mới
                </h3>
              </div>
              <button
                onClick={() => setShowConnectModal(false)}
                className="text-on-surface-muted hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <p className=" text-[13px] text-on-surface-variant">
              Chọn sàn thương mại điện tử hoặc nền tảng website bạn muốn liên kết với OmniSeller:
            </p>

            <div className="grid grid-cols-3 gap-3 py-2">
              <button
                type="button"
                onClick={async () => {
                  if (!workspace) return;
                  setShowConnectModal(false);
                  try {
                    await shopApi.connectShop(workspace.id, { channel: 'shopee', shopName: 'Shopee Store', externalShopId: '' });
                    showToast('Đã kết nối Shopee thành công!');
                    fetchShops();
                  } catch {
                    showToast('Không thể kết nối Shopee. Vui lòng thử lại.');
                  }
                }}
                className="p-4 rounded-xl border border-outline-border hover:border-[#EE4D2D] hover:bg-orange-50/30 flex flex-col items-center gap-2 transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-orange-50 text-[#EE4D2D] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">shopping_bag</span>
                </div>
                <span className=" text-[13px] font-semibold text-on-surface">Shopee</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  if (!workspace) return;
                  setShowConnectModal(false);
                  try {
                    await shopApi.connectShop(workspace.id, { channel: 'tiktok', shopName: 'TikTok Shop', externalShopId: '' });
                    showToast('Đã kết nối TikTok Shop thành công!');
                    fetchShops();
                  } catch {
                    showToast('Không thể kết nối TikTok Shop. Vui lòng thử lại.');
                  }
                }}
                className="p-4 rounded-xl border border-outline-border hover:border-black hover:bg-stone-50 flex flex-col items-center gap-2 transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-stone-100 text-[#161823] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">storefront</span>
                </div>
                <span className=" text-[13px] font-semibold text-on-surface">TikTok Shop</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  if (!workspace) return;
                  setShowConnectModal(false);
                  try {
                    await shopApi.connectShop(workspace.id, { channel: 'website', shopName: 'Website Store', externalShopId: '' });
                    showToast('Đã kết nối Website thành công!');
                    fetchShops();
                  } catch {
                    showToast('Không thể kết nối Website. Vui lòng thử lại.');
                  }
                }}
                className="p-4 rounded-xl border border-outline-border hover:border-warning hover:bg-amber-50/30 flex flex-col items-center gap-2 transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-amber-50 text-warning flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">language</span>
                </div>
                <span className=" text-[13px] font-semibold text-on-surface">Website</span>
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowConnectModal(false)}
                className="px-4 py-2 rounded-lg bg-surface-container-low text-on-surface-variant  text-[13px]"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
