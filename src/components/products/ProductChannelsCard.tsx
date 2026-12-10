import React from 'react';
import type { ProductChannelDto, ProductOrderLineDto } from '../../api/productApi';
import { SectionCard, Skeleton } from '../ui';
import { ChannelMark } from '../shared/ChannelMark';
import { formatVnd } from '../../utils/format';

const STATUS: Record<string, string> = {
  pending: 'Chờ xác nhận',
  packing: 'Đang chuẩn bị',
  shipping: 'Đang giao',
  completed: 'Hoàn thành',
  cancelled: 'Đã huỷ',
};

interface ProductChannelsCardProps {
  channels: ProductChannelDto[] | null;
  orders: ProductOrderLineDto[] | null;
}

export const ProductChannelsCard: React.FC<ProductChannelsCardProps> = ({ channels, orders }) => {
  const shopName = new Map((channels ?? []).map((channel) => [channel.shopId, channel.shopName]));
  return (
    <SectionCard title="Kênh bán và đơn gần đây" description="Tồn kho và giá đang đăng ở từng gian hàng, cùng 10 đơn mới nhất có sản phẩm này.">
      <h3 className="text-[13px] font-semibold text-brand-ink">Tồn kho theo kênh</h3>
      {channels === null ? (
        <Skeleton variant="rectangular" className="mt-2 h-[72px] rounded-[14px]" />
      ) : channels.length === 0 ? (
        <p className="mt-2 text-[13px] text-brand-muted">Sản phẩm chưa liên kết gian hàng nào. Nhập file sản phẩm từ sàn để liên kết.</p>
      ) : (
        <ul className="mt-2 flex flex-col divide-y divide-brand-line">
          {channels.map((channel) => (
            <li key={channel.shopId} className="flex items-center gap-3 py-2.5 text-[13px]">
              <ChannelMark channel={channel.channel} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-brand-ink truncate">{channel.shopName}</span>
                <span className="block text-[12px] text-brand-muted truncate">{channel.externalSku ?? channel.externalItemId ?? 'Chưa có mã trên sàn'}</span>
              </span>
              <span className="text-right tabular-nums">
                <span className="block text-brand-ink">{channel.channelStock ?? 0} cái</span>
                <span className="block text-[12px] text-brand-muted">{channel.channelPrice !== null ? formatVnd(channel.channelPrice) : 'Chưa có giá'}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <h3 className="mt-5 text-[13px] font-semibold text-brand-ink">Đơn gần đây</h3>
      {orders === null ? (
        <Skeleton variant="rectangular" className="mt-2 h-[96px] rounded-[14px]" />
      ) : orders.length === 0 ? (
        <p className="mt-2 text-[13px] text-brand-muted">Chưa có đơn nào có sản phẩm này.</p>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-[13px] text-brand-ink">
            <thead>
              <tr className="text-[12px] text-brand-muted">
                <th scope="col" className="py-1.5 pr-2 text-left font-normal">Đơn</th>
                <th scope="col" className="py-1.5 px-2 text-left font-normal">Trạng thái</th>
                <th scope="col" className="py-1.5 px-2 text-right font-normal">SL</th>
                <th scope="col" className="py-1.5 pl-2 text-right font-normal">Giá</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={`${order.externalOrderId}-${order.orderedAt}`} className="border-t border-brand-line">
                  <td className="py-2 pr-2">
                    <span className="block font-medium">{order.externalOrderId}</span>
                    <span className="block text-[12px] text-brand-muted">
                      {new Date(order.orderedAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })} · {shopName.get(order.shopId) ?? 'Gian hàng'}
                    </span>
                  </td>
                  <td className="py-2 px-2">{STATUS[order.status] ?? order.status}</td>
                  <td className="py-2 px-2 text-right tabular-nums">{order.quantity}</td>
                  <td className="py-2 pl-2 text-right tabular-nums">{formatVnd(order.unitPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
};
