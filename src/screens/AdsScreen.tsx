import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { adsApi, type AdCampaignDto } from '../api/adsApi';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/Toast';

export const AdsScreen: React.FC = () => {
  const { workspace } = useContext(AuthContext);
  const { toast } = useToast();
  const [campaigns, setCampaigns] = useState<AdCampaignDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!workspace) return;
    adsApi.getByWorkspace(workspace.id).then(res => {
      setCampaigns(res.data.data);
      setLoading(false);
    }).catch(() => { setLoading(false); toast('error', 'Không thể tải dữ liệu quảng cáo'); });
  }, [workspace]);

  const fmt = (v: number) => v.toLocaleString('vi-VN') + '₫';

  const channelLabel = (t: string) => {
    if (t === 'shopee_ads') return { label: 'Shopee Ads', color: 'bg-[#EE4D2D]/10 text-[#EE4D2D]' };
    return { label: 'TikTok Ads', color: 'bg-[#161823]/10 text-[#161823]' };
  };

  return (
    <div className="w-full min-h-screen bg-surface pb-16">
      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1600px] w-full mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-[28px] font-bold text-on-surface tracking-tight">
              Quảng cáo & ROAS
            </h1>
            <p className=" text-[13px] text-on-surface-variant mt-0.5">
              Theo dõi hiệu quả chiến dịch quảng cáo theo kênh bán hàng
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-3 border-primary-container border-t-transparent rounded-full" />
          </div>
        ) : (
          <>
            {campaigns.length === 0 ? (
              <EmptyState
                icon="campaign"
                title="Chưa có chiến dịch quảng cáo"
                description="Kết nối gian hàng và tạo chiến dịch để theo dõi ROAS tự động"
                steps={[
                  { label: 'Gian hàng', done: false },
                  { label: 'Sản phẩm', done: false },
                  { label: 'Quảng cáo', done: false },
                  { label: 'Phân tích', done: false },
                ]}
              />
            ) : (
            <>
            {/* ROAS Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {campaigns.map(c => {
                const isHealthy = c.healthStatus === 'good';
                return (
                  <div key={c.id} className="bg-white rounded-xl border border-outline-border p-5 shadow-sm">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-heading text-[13px] font-bold text-on-surface truncate">{c.name}</h3>
                        <p className=" text-[12px] text-on-surface-muted mt-0.5">{c.productName}</p>
                      </div>
                      <span className={`shrink-0 ml-2 px-2 py-0.5 rounded-full text-[11px] font-semibold ${channelLabel(c.channelAdType).color}`}>
                        {channelLabel(c.channelAdType).label}
                      </span>
                    </div>

                    {/* ROAS Gauge */}
                    <div className="flex items-end gap-4 mb-3">
                      <div>
                        <p className=" text-[11px] text-on-surface-muted uppercase tracking-wider">ROAS thực tế</p>
                        <p className={` text-[28px] font-bold tabular-nums leading-none mt-1 ${isHealthy ? 'text-emerald-600' : 'text-red-600'}`}>
                          {c.roasActual}x
                        </p>
                      </div>
                      <div className="pb-1">
                        <p className=" text-[11px] text-on-surface-muted">Hòa vốn: {c.roasBreakeven}x</p>
                      </div>
                    </div>

                    <div className="w-full bg-outline-border rounded-full h-2 mb-3">
                      <div
                        className={`h-2 rounded-full transition-all ${isHealthy ? 'bg-emerald-500' : 'bg-red-500'}`}
                        style={{ width: `${Math.min((c.roasActual / (c.roasBreakeven * 2)) * 100, 100)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[12px] ">
                      <span className="text-on-surface-muted">Doanh thu: <span className="font-semibold text-on-surface tabular-nums">{fmt(c.totalRevenue)}</span></span>
                      <span className="text-on-surface-muted">Budget: <span className="font-semibold tabular-nums">{fmt(c.dailyBudget)}/ngày</span></span>
                    </div>

                    <div className="mt-3 flex items-center gap-1.5">
                      <span className={`material-symbols-outlined text-[16px] ${isHealthy ? 'text-emerald-500' : 'text-red-500'}`}>
                        {isHealthy ? 'check_circle' : 'warning'}
                      </span>
                      <span className={` text-[12px] font-medium ${isHealthy ? 'text-emerald-700' : 'text-red-700'}`}>
                        {isHealthy ? 'Chiến dịch hiệu quả' : 'Dưới điểm hòa vốn'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Campaigns Table */}
            <div className="bg-white rounded-xl shadow-sm border border-outline-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low h-11 text-on-surface-muted  text-[12px] uppercase tracking-wider border-b border-outline-border">
                      <th className="px-5 font-semibold">Chiến dịch</th>
                      <th className="px-4 font-semibold">Kênh</th>
                      <th className="px-4 font-semibold">Mục tiêu</th>
                      <th className="px-4 font-semibold text-right">Budget/ngày</th>
                      <th className="px-4 font-semibold text-right">Doanh thu</th>
                      <th className="px-4 font-semibold text-right">ROAS</th>
                      <th className="px-4 font-semibold text-center">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-border text-[13px] ">
                    {campaigns.map(c => {
                      const isHealthy = c.healthStatus === 'good';
                      return (
                        <tr key={c.id} className="hover:bg-surface-container-low/50 transition-colors">
                          <td className="px-5 py-2.5">
                            <p className="font-semibold text-on-surface">{c.name}</p>
                            <p className="text-[12px] text-on-surface-muted mt-0.5">{c.productName} • {c.shopName}</p>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${channelLabel(c.channelAdType).color}`}>
                              {channelLabel(c.channelAdType).label}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 capitalize">{c.objective}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{fmt(c.dailyBudget)}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{fmt(c.totalRevenue)}</td>
                          <td className={`px-4 py-2.5 text-right tabular-nums font-bold ${isHealthy ? 'text-emerald-600' : 'text-red-600'}`}>{c.roasActual}x</td>
                          <td className="px-4 py-2.5 text-center">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${isHealthy ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                              <span className={`material-symbols-outlined text-[13px]`}>{isHealthy ? 'check_circle' : 'warning'}</span>
                              {isHealthy ? 'Tốt' : 'Cảnh báo'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
            )}
          </>
        )}
      </div>
    </div>
  );
};
