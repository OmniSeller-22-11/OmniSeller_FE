import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { shopApi, ShopResponseDto } from '../api/shopApi';
import { useAuth } from '../hooks/useAuth';

export const OnboardingConnectScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const [shops, setShops] = useState<ShopResponseDto[]>([]);
  const [showWebsiteModal, setShowWebsiteModal] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchShops = useCallback(() => {
    if (!workspace) return;
    shopApi.getShops(workspace.id)
      .then(res => setShops(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [workspace]);

  useEffect(() => { fetchShops(); }, [fetchShops]);

  const shopeeShop = shops.find(s => s.channel === 'shopee');
  const tiktokShop = shops.find(s => s.channel === 'tiktok');
  const websiteShop = shops.find(s => s.channel === 'website');

  const handleDisconnect = async (shopId: string) => {
    if (!workspace) return;
    try {
      await shopApi.disconnectShop(workspace.id, shopId);
      fetchShops();
    } catch { /* ignore */ }
  };

  const handleReconnect = async (shopId: string) => {
    if (!workspace) return;
    try {
      await shopApi.reconnectShop(workspace.id, shopId);
      fetchShops();
    } catch { /* ignore */ }
  };

  const handleConnectWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace) return;
    try {
      await shopApi.connectShop(workspace.id, { channel: 'website', shopName: websiteUrl, externalShopId: websiteUrl });
      fetchShops();
    } catch { /* ignore */ }
    setShowWebsiteModal(false);
  };

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] flex flex-col justify-center items-center py-8">
      <div className="w-full max-w-[880px] mx-auto px-6 py-6 md:py-10 flex flex-col items-center">
        {/* Logo OmniSeller */}
        <div
          onClick={() => navigate('/overview')}
          className="flex items-center gap-3 mb-8 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#5B3FD9] flex items-center justify-center text-white font-['Be_Vietnam_Pro'] font-bold text-lg shadow-sm">
            O
          </div>
          <div className="flex flex-col text-left">
            <span className="font-['Be_Vietnam_Pro'] text-[16px] font-bold text-[#1b1735] leading-tight">
              OmniSeller
            </span>
            <span className="font-['Inter'] text-[11px] text-[#484555] font-medium tracking-wide uppercase">
              AI Commerce OS
            </span>
          </div>
        </div>

        {/* Thanh tiến trình 3 bước Onboarding */}
        <div className="w-full max-w-[620px] mb-12">
          <div className="relative flex items-center justify-between">
            {/* Đường nối tiến trình */}
            <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-[2px] bg-[#e5deff] -z-0">
              <div className="h-full bg-[#5B3FD9] w-full transition-all duration-500"></div>
            </div>

            {/* Bước 1: Tài khoản (Hoàn thành) */}
            <div
              onClick={() => navigate('/register')}
              className="relative z-10 flex flex-col items-center cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center text-[#12A150] transition-transform duration-200">
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1, 'wght' 600" }}>
                  check_circle
                </span>
              </div>
              <span className="mt-2 font-['Inter'] text-[12px] text-[#484555] font-medium">
                Tài khoản
              </span>
            </div>

            {/* Bước 2: Chọn gói (Hoàn thành) */}
            <div
              onClick={() => navigate('/onboarding/plan')}
              className="relative z-10 flex flex-col items-center cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center text-[#12A150] transition-transform duration-200">
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1, 'wght' 600" }}>
                  check_circle
                </span>
              </div>
              <span className="mt-2 font-['Inter'] text-[12px] text-[#484555] font-medium">
                Chọn gói
              </span>
            </div>

            {/* Bước 3: Kết nối gian hàng (Hiện tại) */}
            <div className="relative z-10 flex flex-col items-center group cursor-default">
              <div className="w-9 h-9 rounded-full bg-[#5B3FD9] shadow-md flex items-center justify-center text-white">
                <span className="font-['Be_Vietnam_Pro'] text-[16px] font-semibold text-white leading-none">
                  3
                </span>
              </div>
              <span className="mt-2 font-['Inter'] text-[12px] text-[#431dc1] font-semibold">
                Kết nối gian hàng
              </span>
            </div>
          </div>
        </div>

        {/* Tiêu đề & Thông điệp Tin cậy */}
        <div className="text-center max-w-xl mb-10">
          <h1 className="font-['Be_Vietnam_Pro'] text-[28px] font-bold text-[#1b1735] tracking-tight mb-2">
            Kết nối gian hàng để lấy dữ liệu về
          </h1>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f7f1ff] text-[#484555]">
            <span className="material-symbols-outlined text-[16px] text-[#431dc1]" style={{ fontVariationSettings: "'FILL' 1" }}>
              verified_user
            </span>
            <p className="font-['Inter'] text-[14px] text-[#484555]">
              OmniSeller chỉ thay đổi trên sàn khi bạn xác nhận.
            </p>
          </div>
        </div>

        {/* Danh sách Kênh bán hàng (3 cards dọc) */}
        <div className="w-full flex flex-col gap-4 mb-10">
          {/* Hàng 1: Shopee (Đã kết nối) */}
          <div className="bg-white rounded-xl border border-[#E4E1F0] px-6 h-[88px] flex items-center justify-between gap-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#EE4D2D]/10 flex items-center justify-center flex-shrink-0 text-[#EE4D2D]">
                <span className="material-symbols-outlined text-[28px] text-[#EE4D2D]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  shopping_bag
                </span>
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-['Be_Vietnam_Pro'] text-[16px] font-semibold text-[#1b1735]">
                    Shopee
                  </span>
                  <span className="text-[#c9c4d7] font-['Inter'] text-[12px]">•</span>
                  <span className="font-['Inter'] text-[14px] text-[#1b1735] font-medium truncate">
                    22.11 Official
                  </span>
                </div>
                <p className="font-['Inter'] text-[12px] text-[#484555] mt-0.5 truncate">
                  Lấy sản phẩm, đơn hàng từ Shopee về OmniSeller
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 flex-shrink-0">
              {shopeeShop ? (
                <>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0E7A3D]/10 text-[#0E7A3D] font-['Inter'] text-[12px] font-medium">
                    <span className="w-2 h-2 rounded-full bg-[#0E7A3D]"></span>
                    <span>Đã kết nối</span>
                  </div>
                  <button
                    onClick={() => handleDisconnect(shopeeShop.id)}
                    className="px-3 py-1.5 rounded-lg text-[#484555] hover:text-[#ba1a1a] hover:bg-[#ffdad6]/40 font-['Inter'] text-[12px] font-medium transition-colors duration-150 cursor-pointer"
                    type="button"
                  >
                    Ngắt kết nối
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    if (!workspace) return;
                    shopApi.connectShop(workspace.id, { channel: 'shopee', shopName: 'Shopee Shop', externalShopId: '' })
                      .then(() => fetchShops())
                      .catch(() => {});
                  }}
                  className="px-4 py-1.5 rounded-lg bg-[#EE4D2D] text-white font-['Inter'] text-[12px] font-medium transition-colors cursor-pointer"
                  type="button"
                >
                  Kết nối
                </button>
              )}
            </div>
          </div>

          {/* Hàng 2: TikTok Shop (Đang lấy dữ liệu) */}
          <div className="bg-white rounded-xl border border-[#E4E1F0] px-6 h-[88px] flex items-center justify-between gap-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#161823]/10 flex items-center justify-center flex-shrink-0 text-[#161823]">
                <span className="material-symbols-outlined text-[28px] text-[#161823]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  storefront
                </span>
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-['Be_Vietnam_Pro'] text-[16px] font-semibold text-[#1b1735]">
                    TikTok Shop
                  </span>
                  <span className="text-[#c9c4d7] font-['Inter'] text-[12px]">•</span>
                  <span className="font-['Inter'] text-[14px] text-[#1b1735] font-medium truncate">
                    22.11
                  </span>
                </div>
                <p className="font-['Inter'] text-[12px] text-[#484555] mt-0.5 truncate">
                  Lấy sản phẩm, đơn hàng từ TikTok Shop về OmniSeller
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 flex-shrink-0">
              {tiktokShop ? (
                <>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0E7A3D]/10 text-[#0E7A3D] font-['Inter'] text-[12px] font-medium">
                    <span className="w-2 h-2 rounded-full bg-[#0E7A3D]"></span>
                    <span>Đã kết nối</span>
                  </div>
                  <span className="font-['Inter'] text-[12px] text-[#484555]">{tiktokShop.productCount ?? 0} sản phẩm</span>
                </>
              ) : (
                <button
                  onClick={() => {
                    if (!workspace) return;
                    shopApi.connectShop(workspace.id, { channel: 'tiktok', shopName: 'TikTok Shop', externalShopId: '' })
                      .then(() => fetchShops())
                      .catch(() => {});
                  }}
                  className="h-10 px-4 rounded-lg bg-[#161823] text-white font-['Inter'] text-[12px] font-medium transition-colors cursor-pointer"
                  type="button"
                >
                  Kết nối
                </button>
              )}
            </div>
          </div>

          {/* Hàng 3: Website (Chưa kết nối) */}
          <div className="bg-white rounded-xl border border-[#E4E1F0] px-6 h-[88px] flex items-center justify-between gap-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#F59E0B]/10 flex items-center justify-center flex-shrink-0 text-[#B45309]">
                <span className="material-symbols-outlined text-[28px] text-[#B45309]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  language
                </span>
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-['Be_Vietnam_Pro'] text-[16px] font-semibold text-[#1b1735]">
                    Website
                  </span>
                  <span className="text-[#c9c4d7] font-['Inter'] text-[12px]">•</span>
                  <span className="font-['Inter'] text-[14px] text-[#1b1735] font-medium truncate">
                    2211.vn
                  </span>
                </div>
                <p className="font-['Inter'] text-[12px] text-[#484555] mt-0.5 truncate">
                  Lấy sản phẩm và đơn hàng từ website của bạn
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 flex-shrink-0">
              {websiteShop ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0E7A3D]/10 text-[#0E7A3D] font-['Inter'] text-[12px] font-medium">
                  <span className="w-2 h-2 rounded-full bg-[#0E7A3D]"></span>
                  <span>Đã kết nối</span>
                </div>
              ) : (
                <>
                  <span className="px-2.5 py-1 rounded-full bg-[#f1ebff] text-[#484555] font-['Inter'] text-[12px] font-medium">
                    Chưa kết nối
                  </span>
                  <button
                    onClick={() => setShowWebsiteModal(true)}
                    className="h-10 px-4 rounded-lg bg-white hover:bg-[#f7f1ff] text-[#431dc1] border border-[#431dc1] font-['Inter'] text-[14px] font-medium transition-colors duration-150 inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[18px]">add_link</span>
                    <span>Nhập địa chỉ website</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Khu vực điều hướng hoàn tất Onboarding */}
        <div className="w-full flex flex-col items-center gap-3">
          <div className="flex items-center gap-4 mt-2">
            <button
              onClick={() => navigate('/overview')}
              className="h-10 px-6 rounded-lg bg-[#5B3FD9] hover:bg-[#431dc1] text-white font-['Inter'] text-[14px] font-semibold transition-all duration-150 flex items-center justify-center gap-2 shadow-md hover:shadow-lg cursor-pointer active:scale-98"
              type="button"
            >
              <span>Vào Tổng quan</span>
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </button>
            <button
              onClick={() => navigate('/overview')}
              className="h-10 px-4 rounded-lg text-[#484555] hover:text-[#1b1735] font-['Inter'] text-[14px] font-medium transition-colors duration-150 cursor-pointer"
              type="button"
            >
              Để sau
            </button>
          </div>
        </div>
      </div>

      {/* Website Modal */}
      {showWebsiteModal && (
        <div className="fixed inset-0 bg-[#312c4b]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E4E1F0]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#B45309]">language</span>
                <h3 className="font-['Be_Vietnam_Pro'] font-bold text-[16px] text-[#1b1735]">
                  Kết nối Website cửa hàng
                </h3>
              </div>
              <button
                onClick={() => setShowWebsiteModal(false)}
                className="text-[#6B6785] hover:text-[#1b1735]"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <form onSubmit={handleConnectWebsite} className="space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-[#1b1735] mb-1 font-['Inter']">
                  Địa chỉ URL Website (WooCommerce, Shopify, Haravan)
                </label>
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://yourstore.vn"
                  className="w-full h-10 px-3 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] outline-none focus:border-[#5B3FD9]"
                  required
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#1b1735] mb-1 font-['Inter']">
                  Consumer API Key (Tuỳ chọn)
                </label>
                <input
                  type="text"
                  placeholder="ck_xxxxxxxxxxxxxxxx"
                  className="w-full h-10 px-3 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] outline-none focus:border-[#5B3FD9]"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWebsiteModal(false)}
                  className="px-4 py-2 rounded-lg bg-[#f7f1ff] text-[#484555] font-['Inter'] text-[13px]"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[13px] font-semibold"
                >
                  Xác nhận kết nối
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
