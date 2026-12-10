import React from 'react';
import type { PromotionImpact, PromotionSimulationDto } from '../../api/promotionApi';
import { formatVnd } from '../../utils/format';

const IMPACT: Record<PromotionImpact, { label: string; row: string; value: string }> = {
  loss: { label: 'Lỗ', row: 'bg-error-container/50', value: 'text-brand-accent font-semibold' },
  low: { label: 'Lãi mỏng', row: 'bg-warning-container/50', value: 'text-warning font-semibold' },
  good: { label: 'Ổn', row: '', value: 'text-brand-ink' },
  no_cost: { label: 'Chưa có giá vốn', row: '', value: 'text-brand-muted' },
};

const SEVERITY_CLASS: Record<string, string> = {
  critical: 'bg-error-container text-on-error-container',
  warning: 'bg-warning-container text-warning',
  info: 'bg-brand-paper text-brand-ink',
};

interface PromotionSimulationViewProps {
  simulation: PromotionSimulationDto;
  maxRows?: number;
  stale?: boolean;
  onUseSafeValue?: (value: number) => void;
}

export const PromotionSimulationView: React.FC<PromotionSimulationViewProps> = ({ simulation, maxRows = 8, stale = false, onUseSafeValue }) => {
  const rows = simulation.skus.slice(0, maxRows);
  const percent = simulation.discountMode === 'percent';
  const safe = simulation.safeDiscountValue;
  const safeText = safe === null ? null : percent ? `${Number(safe)}%` : formatVnd(safe);
  return (
    <div className={`transition-opacity ${stale ? 'opacity-70' : ''}`} aria-busy={stale}>
      <div className="flex flex-wrap gap-2 text-[13px]">
        <span className={`inline-flex items-center h-7 px-3 rounded-full font-semibold ${simulation.lossSkuCount > 0 ? 'bg-error-container text-on-error-container' : 'bg-success-container text-success'}`}>
          {simulation.lossSkuCount > 0 ? `${simulation.lossSkuCount}/${simulation.skuCount} SKU lỗ` : `Không SKU nào lỗ trong ${simulation.skuCount} SKU`}
        </span>
        {simulation.lowSkuCount > 0 && (
          <span className="inline-flex items-center h-7 px-3 rounded-full font-semibold bg-warning-container text-warning">
            {simulation.lowSkuCount} SKU dưới biên {Number(simulation.targetMarginPct)}%
          </span>
        )}
        {simulation.maxBudget !== null && (
          <span className="inline-flex items-center h-7 px-3 rounded-full bg-brand-paper text-brand-ink">Chi tối đa {formatVnd(simulation.maxBudget)}</span>
        )}
      </div>

      {safeText && (simulation.lossSkuCount > 0 || simulation.lowSkuCount > 0) && (
        <p className="mt-3 text-[13px] text-brand-ink">
          Giảm tối đa <span className="font-semibold">{safeText}</span> thì không SKU nào lỗ.
          {onUseSafeValue && safe !== null && Number(safe) > 0 && (
            <button
              type="button"
              onClick={() => onUseSafeValue(Number(safe))}
              className="ml-2 font-semibold underline underline-offset-4 decoration-brand-kraft hover:decoration-brand-ink cursor-pointer"
            >
              Dùng mức này
            </button>
          )}
        </p>
      )}

      {rows.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-[13px] text-brand-ink">
            <caption className="sr-only">Lãi mỗi đơn từng SKU trước và sau khuyến mãi</caption>
            <thead>
              <tr className="text-[12px] text-brand-muted">
                <th scope="col" className="py-1.5 pr-2 text-left font-normal">SKU</th>
                <th scope="col" className="py-1.5 px-2 text-right font-normal">Giảm mỗi đơn</th>
                <th scope="col" className="py-1.5 px-2 text-right font-normal">Lãi trước</th>
                <th scope="col" className="py-1.5 pl-2 text-right font-normal">Lãi sau</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((sku) => {
                const impact = IMPACT[sku.impact];
                return (
                  <tr key={sku.productId} className={`border-t border-brand-line ${impact.row}`}>
                    <th scope="row" className="py-2 pr-2 text-left font-medium">
                      <span className="block truncate max-w-[220px]" title={sku.name}>{sku.name}</span>
                      <span className="block text-[12px] font-normal text-brand-muted">
                        {sku.sku}
                        {sku.unitsPerOrder > 1 ? ` · đơn ${sku.unitsPerOrder} cái để đủ điều kiện` : ''}
                      </span>
                    </th>
                    <td className="py-2 px-2 text-right tabular-nums">{sku.impact === 'no_cost' ? '' : formatVnd(sku.discount)}</td>
                    <td className="py-2 px-2 text-right tabular-nums">{sku.profitBefore === null ? '' : formatVnd(sku.profitBefore)}</td>
                    <td className={`py-2 pl-2 text-right tabular-nums ${impact.value}`}>
                      {sku.profitAfter === null ? impact.label : formatVnd(sku.profitAfter)}
                      {sku.profitAfter !== null && sku.impact !== 'good' && <span className="block text-[11px] font-normal">{impact.label}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {simulation.skus.length > rows.length && (
            <p className="mt-2 text-[12px] text-brand-muted">Đang hiện {rows.length} SKU lãi thấp nhất trong {simulation.skus.length} SKU.</p>
          )}
        </div>
      )}

      {simulation.checks.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5" aria-label="Kiểm tra điều kiện">
          {simulation.checks.map((check) => (
            <li key={check.code} className={`rounded-[12px] px-3 py-2 text-[13px] ${SEVERITY_CLASS[check.severity] ?? SEVERITY_CLASS.info}`}>
              {check.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
