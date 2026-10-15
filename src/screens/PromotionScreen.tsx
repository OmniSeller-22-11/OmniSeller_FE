import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { promotionApi, type PromotionDto } from '../api/promotionApi';

export const PromotionScreen: React.FC = () => {
  const { workspace } = useContext(AuthContext);
  const [promotions, setPromotions] = useState<PromotionDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!workspace) return;
    promotionApi.getByWorkspace(workspace.id).then(res => {
      setPromotions(res.data.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [workspace]);

  const fmt = (v: number) => v.toLocaleString('vi-VN') + '₫';

  const promoTypeLabel = (t: string) => {
    const map: Record<string, { label: string; icon: string; color: string }> = {
      voucher: { label: 'Voucher', icon: 'confirmation_number', color: 'bg-purple-50 text-purple-700' },
      flash_sale: { label: 'Flash Sale', icon: 'bolt', color: 'bg-amber-50 text-amber-700' },
      combo: { label: 'Combo', icon: 'library_add', color: 'bg-blue-50 text-blue-700' },
    };
    return map[t] ?? { label: t, icon: 'sell', color: 'bg-gray-50 text-gray-700' };
  };

  const statusLabel = (s: string) => {
    const map: Record<string, { label: string; color: string }> = {
      active: { label: 'Đang chạy', color: 'bg-emerald-50 text-emerald-700' },
      draft: { label: 'Nháp', color: 'bg-gray-100 text-gray-600' },
      ended: { label: 'Kết thúc', color: 'bg-red-50 text-red-600' },
    };
    return map[s] ?? { label: s, color: 'bg-gray-50 text-gray-700' };
  };

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] pb-16">
      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1600px] w-full mx-auto">
        <div>
          <h1 className="font-['Be_Vietnam_Pro'] text-[28px] font-bold text-[#1b1735] tracking-tight">
            Khuyến mãi & Voucher
          </h1>
          <p className="font-['Inter'] text-[14px] text-[#484555] mt-0.5">
            Quản lý chương trình khuyến mãi, flash sale và combo đa kênh
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-3 border-[#5B3FD9] border-t-transparent rounded-full" />
          </div>
        ) : promotions.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E4E1F0] p-12 text-center shadow-sm">
            <span className="material-symbols-outlined text-[48px] text-[#D4D0E8] mb-3 block">sell</span>
            <p className="font-['Inter'] text-[15px] text-[#6B6785]">Chưa có khuyến mãi nào</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {promotions.map(p => {
              const pt = promoTypeLabel(p.promoType);
              const st = statusLabel(p.status);
              return (
                <div key={p.id} className="bg-white rounded-xl border border-[#E4E1F0] shadow-sm overflow-hidden">
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${pt.color}`}>
                          <span className="material-symbols-outlined text-[20px]">{pt.icon}</span>
                        </span>
                        <div>
                          <h3 className="font-['Be_Vietnam_Pro'] text-[15px] font-bold text-[#1b1735]">{pt.label}</h3>
                          <p className="font-['Inter'] text-[11px] text-[#6B6785] mt-0.5">
                            {p.discountMode === 'percent' ? `Giảm ${p.discountValue}%` : `Giảm ${fmt(p.discountValue)}`}
                          </p>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${st.color}`}>
                        {st.label}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2 text-[13px] font-['Inter']">
                      {p.maxDiscount && (
                        <div className="flex items-center justify-between">
                          <span className="text-[#6B6785]">Giảm tối đa</span>
                          <span className="font-semibold text-[#1b1735] tabular-nums">{fmt(p.maxDiscount)}</span>
                        </div>
                      )}
                      {p.minOrderValue && (
                        <div className="flex items-center justify-between">
                          <span className="text-[#6B6785]">Đơn tối thiểu</span>
                          <span className="font-semibold text-[#1b1735] tabular-nums">{fmt(p.minOrderValue)}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-[#6B6785]">Thời gian</span>
                        <span className="text-[12px] text-[#6B6785]">
                          {new Date(p.startsAt).toLocaleDateString('vi-VN')} - {new Date(p.endsAt).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#6B6785]">Áp dụng</span>
                        <span className="text-[12px] font-medium text-[#431dc1]">{p.appliedShopIds.length} gian hàng</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
