import React from 'react';
import type { ReportBreakdownDto } from '../../api/reportApi';
import { channelMeta } from '../../config/channels';
import { ChannelMark } from '../shared/ChannelMark';
import { formatCount, formatVnd } from '../../utils/format';

interface ReportBreakdownProps {
  report: ReportBreakdownDto;
}

function signed(value: number): string {
  if (value === 0) return formatVnd(0);
  return `${value > 0 ? '+' : '−'}${formatVnd(Math.abs(value))}`;
}

function pct(value: number): string {
  return `${value.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
}

function shortDate(iso: string): string {
  const [, month, day] = iso.split('-');
  return `${Number(day)}/${Number(month)}`;
}

const tone = (value: number) => (value > 0 ? 'text-success' : value < 0 ? 'text-brand-accent' : 'text-brand-muted');

const Bar: React.FC<{ value: number; max: number; className: string }> = ({ value, max, className }) => (
  <span className="block h-1.5 rounded-full bg-brand-sand overflow-hidden" aria-hidden="true">
    <span className={`block h-full rounded-full ${className}`} style={{ width: `${max > 0 ? Math.max(2, (Math.abs(value) / max) * 100) : 0}%` }} />
  </span>
);

const TotalRow: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="mt-3 pt-3 border-t border-brand-line flex items-baseline justify-between gap-3">
    <span className="text-[13px] font-semibold text-brand-ink">{label}</span>
    <span className="text-[14px] font-bold tabular-nums text-brand-ink">{formatVnd(value)}</span>
  </div>
);

export const ReportBreakdown: React.FC<ReportBreakdownProps> = ({ report }) => {
  const { current, previous, change, channels, skus, remainder } = report;
  const comparable = previous.orders > 0;
  const effectMax = Math.max(Math.abs(change.ordersEffect), Math.abs(change.aovEffect));
  const channelMax = Math.max(0, ...channels.map((channel) => channel.gmv));
  const skuRows = [
    ...skus.map((sku) => ({ key: `sku-${sku.rank}`, label: sku.sku ?? sku.name ?? 'Không rõ SKU', hint: sku.sku ? sku.name : null, gmv: sku.gmv, share: sku.sharePct, quantity: sku.quantity })),
    ...(remainder.otherSkuCount > 0
      ? [{ key: 'other', label: `${remainder.otherSkuCount} SKU khác`, hint: null, gmv: remainder.otherGmv, share: current.gmv > 0 ? (remainder.otherGmv * 100) / current.gmv : 0, quantity: null }]
      : []),
  ];
  const skuMax = Math.max(0, ...skuRows.map((row) => row.gmv));

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <section aria-labelledby="bd-effects" className="rounded-[18px] border border-brand-line p-4 sm:p-5">
        <h3 id="bd-effects" className="text-[14px] font-semibold text-brand-ink">Số đơn × giá trị đơn</h3>
        {comparable ? (
          <>
            <p className="mt-1 text-[12px] text-brand-muted">
              So với {shortDate(report.previousFrom)}–{shortDate(report.previousTo)}
            </p>
            <dl className="mt-4 flex flex-col gap-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[13px] text-brand-muted">Kỳ trước</dt>
                <dd className="text-[14px] font-semibold tabular-nums text-brand-ink">{formatVnd(previous.gmv)}</dd>
              </div>
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[13px] text-brand-ink">
                    Do số đơn <span className="text-brand-muted">({change.ordersChange > 0 ? '+' : ''}{formatCount(change.ordersChange)} đơn)</span>
                  </dt>
                  <dd className={`text-[14px] font-semibold tabular-nums ${tone(change.ordersEffect)}`}>{signed(change.ordersEffect)}</dd>
                </div>
                <div className="mt-1.5"><Bar value={change.ordersEffect} max={effectMax} className={change.ordersEffect >= 0 ? 'bg-success' : 'bg-brand-accent'} /></div>
              </div>
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[13px] text-brand-ink">
                    Do giá trị đơn <span className="text-brand-muted">({signed(change.aovChange)}/đơn)</span>
                  </dt>
                  <dd className={`text-[14px] font-semibold tabular-nums ${tone(change.aovEffect)}`}>{signed(change.aovEffect)}</dd>
                </div>
                <div className="mt-1.5"><Bar value={change.aovEffect} max={effectMax} className={change.aovEffect >= 0 ? 'bg-success' : 'bg-brand-accent'} /></div>
              </div>
            </dl>
            <TotalRow label="Kỳ này" value={current.gmv} />
          </>
        ) : (
          <p className="mt-3 text-[13px] text-brand-muted">Kỳ trước chưa có đơn nên chưa tách được phần thay đổi.</p>
        )}
      </section>

      <section aria-labelledby="bd-channels" className="rounded-[18px] border border-brand-line p-4 sm:p-5">
        <h3 id="bd-channels" className="text-[14px] font-semibold text-brand-ink">Theo kênh</h3>
        {channels.length === 0 ? (
          <p className="mt-3 text-[13px] text-brand-muted">Chưa có đơn trong kỳ.</p>
        ) : (
          <>
            <ul className="mt-4 flex flex-col gap-3.5">
              {channels.map((channel) => (
                <li key={channel.channel}>
                  <div className="flex items-center gap-2.5">
                    <ChannelMark channel={channel.channel} size="sm" />
                    <span className="min-w-0 flex-1 text-[13px] text-brand-ink truncate">{channelMeta(channel.channel).label}</span>
                    <span className="text-[14px] font-semibold tabular-nums text-brand-ink">{formatVnd(channel.gmv)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <span className="flex-1"><Bar value={channel.gmv} max={channelMax} className="bg-brand-kraft" /></span>
                    <span className="w-[52px] text-right text-[12px] tabular-nums text-brand-muted">{pct(channel.sharePct)}</span>
                  </div>
                  {comparable && <p className={`mt-1 text-[12px] tabular-nums ${tone(channel.gmvChange)}`}>{signed(channel.gmvChange)} so với kỳ trước</p>}
                </li>
              ))}
            </ul>
            <TotalRow label="Cộng các kênh" value={channels.reduce((sum, channel) => sum + channel.gmv, 0)} />
          </>
        )}
      </section>

      <section aria-labelledby="bd-skus" className="rounded-[18px] border border-brand-line p-4 sm:p-5">
        <h3 id="bd-skus" className="text-[14px] font-semibold text-brand-ink">Theo SKU</h3>
        {skuRows.length === 0 && remainder.orderAdjustment === 0 ? (
          <p className="mt-3 text-[13px] text-brand-muted">Chưa có dòng hàng trong kỳ.</p>
        ) : (
          <>
            <ul className="mt-4 flex flex-col gap-3.5">
              {skuRows.map((row) => (
                <li key={row.key}>
                  <div className="flex items-baseline gap-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] text-brand-ink truncate">{row.label}</span>
                      {row.hint && <span className="block text-[12px] text-brand-muted truncate">{row.hint}</span>}
                    </span>
                    <span className="text-[14px] font-semibold tabular-nums text-brand-ink">{formatVnd(row.gmv)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <span className="flex-1"><Bar value={row.gmv} max={skuMax} className="bg-brand-ink/70" /></span>
                    <span className="w-[52px] text-right text-[12px] tabular-nums text-brand-muted">{pct(row.share)}</span>
                  </div>
                </li>
              ))}
              {remainder.orderAdjustment !== 0 && (
                <li className="flex items-baseline gap-2.5">
                  <span className="min-w-0 flex-1 text-[13px] text-brand-muted">Phí vận chuyển, giảm giá cấp đơn</span>
                  <span className={`text-[14px] font-semibold tabular-nums ${tone(remainder.orderAdjustment)}`}>{signed(remainder.orderAdjustment)}</span>
                </li>
              )}
            </ul>
            <TotalRow label="Cộng tiền hàng và chênh lệch" value={skuRows.reduce((sum, row) => sum + row.gmv, 0) + remainder.orderAdjustment} />
          </>
        )}
      </section>
    </div>
  );
};
