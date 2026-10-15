import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { costProfileApi, type CostProfileDto } from '../api/costProfileApi';

export const PricingScreen: React.FC = () => {
  const { workspace } = useContext(AuthContext);
  const [profiles, setProfiles] = useState<CostProfileDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!workspace) return;
    costProfileApi.getByWorkspace(workspace.id).then(res => {
      setProfiles(res.data.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [workspace]);

  const fmt = (v: number) => v.toLocaleString('vi-VN') + '₫';

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] pb-16">
      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1600px] w-full mx-auto">
        <div>
          <h1 className="font-['Be_Vietnam_Pro'] text-[28px] font-bold text-[#1b1735] tracking-tight">
            Phân tích lợi nhuận P&L
          </h1>
          <p className="font-['Inter'] text-[14px] text-[#484555] mt-0.5">
            Waterfall chi phí — từ giá bán đến lợi nhuận ròng theo từng sản phẩm & gian hàng
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-3 border-[#5B3FD9] border-t-transparent rounded-full" />
          </div>
        ) : profiles.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E4E1F0] p-12 text-center shadow-sm">
            <span className="material-symbols-outlined text-[48px] text-[#D4D0E8] mb-3 block">calculate</span>
            <p className="font-['Inter'] text-[15px] text-[#6B6785]">Chưa có dữ liệu chi phí. Hãy cấu hình chi phí cho sản phẩm.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {profiles.map(cp => {
              const marginColor = cp.netMarginPct >= 30 ? 'text-emerald-600' : cp.netMarginPct >= 15 ? 'text-amber-600' : 'text-red-600';
              const marginBg = cp.netMarginPct >= 30 ? 'bg-emerald-50' : cp.netMarginPct >= 15 ? 'bg-amber-50' : 'bg-red-50';
              return (
                <div key={cp.id} className="bg-white rounded-xl border border-[#E4E1F0] shadow-sm overflow-hidden">
                  <div className="p-5 border-b border-[#E4E1F0] flex items-center justify-between">
                    <div>
                      <h3 className="font-['Be_Vietnam_Pro'] text-[16px] font-bold text-[#1b1735]">{cp.productName}</h3>
                      <p className="font-['Inter'] text-[12px] text-[#6B6785] mt-0.5">
                        <span className="font-mono bg-[#f1ebff] px-1.5 py-0.5 rounded text-[#431dc1]">{cp.productSku}</span>
                        <span className="mx-1.5">•</span>
                        {cp.shopName}
                      </p>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-[13px] font-bold ${marginBg} ${marginColor} tabular-nums`}>
                      {cp.netMarginPct}%
                    </div>
                  </div>

                  <div className="p-5">
                    {/* Waterfall bars */}
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <span className="font-['Inter'] text-[13px] text-[#6B6785]">Phí sàn ({cp.platformFeePct}%)</span>
                        <span className="font-['Inter'] text-[13px] font-semibold text-red-600 tabular-nums">
                          -{fmt(Math.round(cp.platformFeePct / 100 * (cp.netProfit + cp.shippingCost + cp.adCostPerOrder + cp.breakevenPrice - cp.shippingCost - cp.adCostPerOrder)))}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-['Inter'] text-[13px] text-[#6B6785]">Vận chuyển</span>
                        <span className="font-['Inter'] text-[13px] font-semibold text-red-600 tabular-nums">-{fmt(cp.shippingCost)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-['Inter'] text-[13px] text-[#6B6785]">Quảng cáo / đơn</span>
                        <span className="font-['Inter'] text-[13px] font-semibold text-red-600 tabular-nums">-{fmt(cp.adCostPerOrder)}</span>
                      </div>
                      <div className="h-px bg-[#E4E1F0] my-1" />
                      <div className="flex items-center justify-between">
                        <span className="font-['Inter'] text-[14px] font-bold text-[#1b1735]">Lợi nhuận ròng</span>
                        <span className={`font-['Inter'] text-[16px] font-bold tabular-nums ${marginColor}`}>{fmt(cp.netProfit)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-['Inter'] text-[13px] text-[#6B6785]">Điểm hòa vốn</span>
                        <span className="font-['Inter'] text-[13px] font-semibold text-[#1b1735] tabular-nums">{fmt(cp.breakevenPrice)}</span>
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
