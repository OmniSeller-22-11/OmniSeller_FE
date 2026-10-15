import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { reportApi, type OrderHeaderDto, type ReportSummaryDto } from '../api/reportApi';

export const ReportScreen: React.FC = () => {
  const { workspace } = useContext(AuthContext);
  const [summary, setSummary] = useState<ReportSummaryDto | null>(null);
  const [orders, setOrders] = useState<OrderHeaderDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!workspace) return;
    Promise.all([
      reportApi.getReportSummary(workspace.id),
      reportApi.getOrders(workspace.id),
    ]).then(([sumRes, ordRes]) => {
      setSummary(sumRes.data.data);
      setOrders(ordRes.data.data.content);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [workspace]);

  const fmt = (v: number) => v.toLocaleString('vi-VN') + '₫';

  const statusLabel = (s: string) => {
    const map: Record<string, { label: string; color: string }> = {
      completed: { label: 'Hoàn tất', color: 'bg-emerald-50 text-emerald-700' },
      shipping: { label: 'Đang giao', color: 'bg-blue-50 text-blue-700' },
      pending: { label: 'Chờ xử lý', color: 'bg-amber-50 text-amber-700' },
      packing: { label: 'Đóng gói', color: 'bg-purple-50 text-purple-700' },
      cancelled: { label: 'Đã huỷ', color: 'bg-red-50 text-red-700' },
    };
    return map[s] ?? { label: s, color: 'bg-gray-50 text-gray-700' };
  };

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] pb-16">
      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1600px] w-full mx-auto">
        <div>
          <h1 className="font-['Be_Vietnam_Pro'] text-[28px] font-bold text-[#1b1735] tracking-tight">
            Báo cáo & Phân tích
          </h1>
          <p className="font-['Inter'] text-[14px] text-[#484555] mt-0.5">
            Tổng quan hiệu quả kinh doanh theo đơn hàng và kênh bán
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-3 border-[#5B3FD9] border-t-transparent rounded-full" />
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            {summary && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border border-[#E4E1F0] p-5 shadow-sm">
                  <p className="font-['Inter'] text-[12px] text-[#6B6785] uppercase tracking-wider">Tổng GMV</p>
                  <p className="font-['Be_Vietnam_Pro'] text-[24px] font-bold text-[#1b1735] mt-1 tabular-nums">{fmt(summary.totalGmv)}</p>
                </div>
                <div className="bg-white rounded-xl border border-[#E4E1F0] p-5 shadow-sm">
                  <p className="font-['Inter'] text-[12px] text-[#6B6785] uppercase tracking-wider">Tổng đơn hàng</p>
                  <p className="font-['Be_Vietnam_Pro'] text-[24px] font-bold text-[#1b1735] mt-1 tabular-nums">{summary.totalOrders}</p>
                </div>
                <div className="bg-white rounded-xl border border-[#E4E1F0] p-5 shadow-sm">
                  <p className="font-['Inter'] text-[12px] text-[#6B6785] uppercase tracking-wider">Lợi nhuận ròng</p>
                  <p className="font-['Be_Vietnam_Pro'] text-[24px] font-bold text-emerald-600 mt-1 tabular-nums">{fmt(summary.totalNetProfit)}</p>
                </div>
                <div className="bg-white rounded-xl border border-[#E4E1F0] p-5 shadow-sm">
                  <p className="font-['Inter'] text-[12px] text-[#6B6785] uppercase tracking-wider">ROAS trung bình</p>
                  <p className="font-['Be_Vietnam_Pro'] text-[24px] font-bold text-[#5B3FD9] mt-1 tabular-nums">{summary.avgRoas}x</p>
                </div>
              </div>
            )}

            {/* Orders Table */}
            <div className="bg-white rounded-xl shadow-sm border border-[#E4E1F0] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E4E1F0]">
                <h2 className="font-['Be_Vietnam_Pro'] text-[16px] font-bold text-[#1b1735]">Đơn hàng gần đây</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f7f1ff] h-11 text-[#6B6785] font-['Inter'] text-[12px] uppercase tracking-wider border-b border-[#E4E1F0]">
                      <th className="px-5 font-semibold">Mã đơn</th>
                      <th className="px-4 font-semibold text-center">Số SP</th>
                      <th className="px-4 font-semibold text-right">Tổng tiền</th>
                      <th className="px-4 font-semibold text-center">Trạng thái</th>
                      <th className="px-4 font-semibold">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E1F0] text-[14px] font-['Inter']">
                    {orders.map(o => {
                      const st = statusLabel(o.status);
                      return (
                        <tr key={o.id} className="hover:bg-[#f7f1ff]/50 transition-colors">
                          <td className="px-5 py-3.5">
                            <span className="font-mono text-[13px] text-[#431dc1]">{o.externalOrderId}</span>
                          </td>
                          <td className="px-4 py-3.5 text-center tabular-nums">{o.itemCount}</td>
                          <td className="px-4 py-3.5 text-right tabular-nums font-semibold">{fmt(o.totalAmount)}</td>
                          <td className="px-4 py-3.5 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${st.color}`}>{st.label}</span>
                          </td>
                          <td className="px-4 py-3.5 text-[13px] text-[#6B6785]">
                            {new Date(o.orderedAt).toLocaleString('vi-VN')}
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
      </div>
    </div>
  );
};
