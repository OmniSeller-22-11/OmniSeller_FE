import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { reportApi, type OrderHeaderDto, type ReportSummaryDto } from '../api/reportApi';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/Toast';

export const ReportScreen: React.FC = () => {
  const { workspace } = useContext(AuthContext);
  const { toast } = useToast();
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
    }).catch(() => { setLoading(false); toast('error', 'Không thể tải báo cáo'); });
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
    <div className="w-full min-h-screen bg-surface pb-16">
      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1600px] w-full mx-auto">
        <div>
          <h1 className="font-heading text-[28px] font-bold text-on-surface tracking-tight">
            Báo cáo & Phân tích
          </h1>
          <p className=" text-[13px] text-on-surface-variant mt-0.5">
            Tổng quan hiệu quả kinh doanh theo đơn hàng và kênh bán
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-3 border-primary-container border-t-transparent rounded-full" />
          </div>
        ) : (
          <>
            {!summary && orders.length === 0 ? (
              <EmptyState
                icon="assessment"
                title="Chưa có dữ liệu báo cáo"
                description="Đồng bộ đơn hàng từ các kênh bán để xem phân tích kinh doanh"
                steps={[
                  { label: 'Gian hàng', done: false },
                  { label: 'Sản phẩm', done: false },
                  { label: 'Tổng quan', done: false },
                  { label: 'Phân tích', done: false },
                ]}
              />
            ) : (
            <>
            {/* KPI Cards */}
            {summary && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border border-outline-border p-5 shadow-sm">
                  <p className=" text-[12px] text-on-surface-muted uppercase tracking-wider">Tổng GMV</p>
                  <p className="font-heading text-[24px] font-bold text-on-surface mt-1 tabular-nums">{fmt(summary.totalGmv)}</p>
                </div>
                <div className="bg-white rounded-xl border border-outline-border p-5 shadow-sm">
                  <p className=" text-[12px] text-on-surface-muted uppercase tracking-wider">Tổng đơn hàng</p>
                  <p className="font-heading text-[24px] font-bold text-on-surface mt-1 tabular-nums">{summary.totalOrders}</p>
                </div>
                <div className="bg-white rounded-xl border border-outline-border p-5 shadow-sm">
                  <p className=" text-[12px] text-on-surface-muted uppercase tracking-wider">Lợi nhuận ròng</p>
                  <p className="font-heading text-[24px] font-bold text-emerald-600 mt-1 tabular-nums">{fmt(summary.totalNetProfit)}</p>
                </div>
                <div className="bg-white rounded-xl border border-outline-border p-5 shadow-sm">
                  <p className=" text-[12px] text-on-surface-muted uppercase tracking-wider">ROAS trung bình</p>
                  <p className="font-heading text-[24px] font-bold text-primary-container mt-1 tabular-nums">{summary.avgRoas}x</p>
                </div>
              </div>
            )}

            {/* Orders Table */}
            <div className="bg-white rounded-xl shadow-sm border border-outline-border overflow-hidden">
              <div className="px-5 py-4 border-b border-outline-border">
                <h2 className="font-heading text-[16px] font-bold text-on-surface">Đơn hàng gần đây</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low h-11 text-on-surface-muted  text-[12px] uppercase tracking-wider border-b border-outline-border">
                      <th className="px-5 font-semibold">Mã đơn</th>
                      <th className="px-4 font-semibold text-center">Số SP</th>
                      <th className="px-4 font-semibold text-right">Tổng tiền</th>
                      <th className="px-4 font-semibold text-center">Trạng thái</th>
                      <th className="px-4 font-semibold">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-border text-[13px] ">
                    {orders.map(o => {
                      const st = statusLabel(o.status);
                      return (
                        <tr key={o.id} className="hover:bg-surface-container-low/50 transition-colors">
                          <td className="px-5 py-2.5">
                            <span className="font-mono text-[13px] text-primary">{o.externalOrderId}</span>
                          </td>
                          <td className="px-4 py-2.5 text-center tabular-nums">{o.itemCount}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{fmt(o.totalAmount)}</td>
                          <td className="px-4 py-2.5 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${st.color}`}>{st.label}</span>
                          </td>
                          <td className="px-4 py-2.5 text-[13px] text-on-surface-muted">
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
          </>
        )}
      </div>
    </div>
  );
};
