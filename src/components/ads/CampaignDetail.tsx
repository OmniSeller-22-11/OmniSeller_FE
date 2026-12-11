import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { AdCampaignDto, AdSimulationRequest, AdWindowStatsDto } from '../../api/adsApi';
import { Button, Field, MoneyInput, Skeleton, Sparkline, fieldClass } from '../ui';
import { formatVnd, formatVndCompact } from '../../utils/format';
import { useCampaignPerformance } from '../../hooks/useCampaignPerformance';
import { useAdSimulation } from '../../hooks/useAdSimulation';
import { useAiAssistant, useAiPageContext, type AiApplyTarget } from '../../contexts/AiAssistantContext';

const ADS_QUESTION = 'Chiến dịch này nên tăng, giảm hay dừng?';

export const formatRoas = (value: number | null | undefined) =>
  value === null || value === undefined ? 'Chưa có' : Number(value).toFixed(2).replace('.', ',').replace(/,?0+$/, '');

function formatDay(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

const WindowRow: React.FC<{ label: string; window: AdWindowStatsDto }> = ({ label, window }) => (
  <tr className="border-t border-brand-line">
    <th scope="row" className="py-2.5 pr-3 text-left font-medium text-brand-ink whitespace-nowrap">
      {label}
      {window.daysWithData < window.windowDays && (
        <span className="block text-[12px] font-normal text-brand-muted">{window.daysWithData} ngày có số liệu</span>
      )}
    </th>
    <td className="py-2.5 px-2 text-right tabular-nums" title={formatVnd(window.spend)}>{formatVndCompact(window.spend)}</td>
    <td className="py-2.5 px-2 text-right tabular-nums" title={formatVnd(window.gmv)}>{formatVndCompact(window.gmv)}</td>
    <td className="py-2.5 px-2 text-right tabular-nums">{window.orders}</td>
    <td className="py-2.5 pl-2 text-right font-semibold tabular-nums">{formatRoas(window.roas)}</td>
  </tr>
);

interface CampaignDetailProps {
  campaign: AdCampaignDto;
  reloadKey: number;
}

export const CampaignDetail: React.FC<CampaignDetailProps> = ({ campaign, reloadKey }) => {
  const assistant = useAiAssistant();
  const { performance, loading, failed } = useCampaignPerformance(campaign.id, reloadKey);
  const [budget, setBudget] = useState<number | undefined>(campaign.dailyBudget);
  const [roasInput, setRoasInput] = useState<string>('');
  const [targetRoas, setTargetRoas] = useState<string>('');

  const stats = performance?.stats;
  const economics = performance?.economics;

  useEffect(() => {
    setBudget(campaign.dailyBudget);
    setRoasInput('');
    setTargetRoas('');
  }, [campaign.id, campaign.dailyBudget]);

  useEffect(() => {
    if (!stats) return;
    setRoasInput((current) => current || (stats.shortWindow.roas ?? stats.longWindow.roas ?? '').toString());
  }, [stats]);

  useEffect(() => {
    if (economics?.targetRoas) setTargetRoas((current) => current || economics.targetRoas!.toString());
  }, [economics]);

  const roas = Number(roasInput.replace(',', '.'));
  const request = useMemo<AdSimulationRequest | null>(
    () =>
      budget !== undefined && roasInput !== '' && Number.isFinite(roas) && roas >= 0
        ? { productId: campaign.productId, shopId: campaign.shopId, dailyBudget: budget, roas }
        : null,
    [budget, roasInput, roas, campaign.productId, campaign.shopId],
  );
  const simulation = useAdSimulation(request);
  const sim = simulation.result;

  const budgetRef = useRef(budget);
  budgetRef.current = budget;
  const targetRef = useRef(targetRoas);
  targetRef.current = targetRoas;
  const targets = useMemo<Record<string, AiApplyTarget>>(
    () => ({
      'campaign.daily_budget': {
        label: 'Ngân sách mô phỏng',
        read: () => (budgetRef.current === undefined ? '' : String(budgetRef.current)),
        write: (value) => {
          const next = Number(value.replace(/[^\d]/g, ''));
          setBudget(Number.isFinite(next) ? next : undefined);
        },
      },
      'campaign.target_roas': {
        label: 'ROAS mục tiêu GMV Max',
        read: () => targetRef.current,
        write: (value) => setTargetRoas(value.replace(',', '.')),
      },
    }),
    [],
  );
  useAiPageContext({
    screen: 'ads',
    label: `${campaign.name} • ${campaign.shopName}`,
    productId: campaign.productId,
    shopId: campaign.shopId,
    template: 'ads_advice',
    targets,
    campaignId: campaign.id,
  });

  const askAi = () => {
    assistant.openAssistant(false);
    void assistant.ask(ADS_QUESTION, 'ads_advice');
  };

  if (loading && !performance) {
    return <Skeleton variant="rectangular" className="mt-5 h-[260px] rounded-[18px]" />;
  }
  if (failed || !performance || !stats) {
    return <p className="mt-5 text-[14px] text-error">Chưa tải được số liệu chiến dịch. Thử mở lại sau ít phút.</p>;
  }

  const dailyRoas = performance.daily.map((day) => (day.roas === null ? 0 : Number(day.roas)));
  const lastDay = formatDay(stats.asOf);
  const profit = sim?.expectedDailyProfit ?? null;

  return (
    <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2 border-t border-brand-line pt-5">
      <section aria-label="Số liệu chiến dịch" className="min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[15px] font-semibold text-brand-ink">Số liệu từ báo cáo quảng cáo</h3>
          <span className={`text-[12px] ${stats.stale ? 'text-warning font-semibold' : 'text-brand-muted'}`}>
            {lastDay ? `Đến ${lastDay}${stats.lastDataDaysAgo ? `, ${stats.lastDataDaysAgo} ngày trước` : ''}` : 'Chưa có số liệu'}
          </span>
        </div>
        {stats.longWindow.daysWithData === 0 ? (
          <p className="mt-3 rounded-[14px] bg-brand-paper px-4 py-3 text-[13px] text-brand-ink">
            Chưa có số liệu theo ngày. Nhập báo cáo quảng cáo để xem ROAS 7 và 30 ngày.
          </p>
        ) : (
          <>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-[13px] text-brand-ink">
                <thead>
                  <tr className="text-[12px] text-brand-muted">
                    <th scope="col" className="py-1.5 pr-3 text-left font-normal">Kỳ</th>
                    <th scope="col" className="py-1.5 px-2 text-right font-normal">Chi phí</th>
                    <th scope="col" className="py-1.5 px-2 text-right font-normal">Doanh thu</th>
                    <th scope="col" className="py-1.5 px-2 text-right font-normal">Đơn</th>
                    <th scope="col" className="py-1.5 pl-2 text-right font-normal">ROAS</th>
                  </tr>
                </thead>
                <tbody>
                  <WindowRow label={`${stats.shortWindow.windowDays} ngày`} window={stats.shortWindow} />
                  <WindowRow label={`${stats.longWindow.windowDays} ngày`} window={stats.longWindow} />
                </tbody>
              </table>
            </div>
            {dailyRoas.length > 1 && (
              <div className="mt-4">
                <p className="text-[12px] text-brand-muted">ROAS từng ngày, {dailyRoas.length} ngày gần nhất</p>
                <Sparkline data={dailyRoas} width={320} height={48} color="var(--color-chart-1)" />
              </div>
            )}
          </>
        )}
        <dl className="mt-4 grid grid-cols-2 gap-4 text-[14px]">
          <div>
            <dt className="text-brand-muted">ROAS hoà vốn</dt>
            <dd className="mt-0.5 font-display text-[20px] font-bold tabular-nums text-brand-ink">{formatRoas(economics?.breakevenRoas)}</dd>
          </div>
          <div>
            <dt className="text-brand-muted">ROAS cho biên {economics ? `${Number(economics.targetMarginPct)}%` : 'mục tiêu'}</dt>
            <dd className="mt-0.5 font-display text-[20px] font-bold tabular-nums text-brand-ink">
              {economics?.breakevenRoas && !economics.targetRoas ? 'Không đạt được' : formatRoas(economics?.targetRoas)}
            </dd>
          </div>
        </dl>
        {performance.economicsNote && <p className="mt-3 text-[13px] text-warning">{performance.economicsNote}</p>}
      </section>

      <section aria-label="Mô phỏng ngân sách" className="min-w-0 rounded-[18px] bg-brand-paper/60 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[15px] font-semibold text-brand-ink">Mô phỏng ngân sách</h3>
          <Button size="sm" variant="outline" onClick={askAi} leftIcon={<span className="material-symbols-outlined text-[18px]">auto_awesome</span>}>
            Hỏi AI
          </Button>
        </div>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Ngân sách mỗi ngày">
            {({ id }) => <MoneyInput id={id} value={budget} onValueChange={setBudget} />}
          </Field>
          <Field label="ROAS giả định" hint={stats.shortWindow.roas !== null ? `ROAS ${stats.shortWindow.windowDays} ngày là ${formatRoas(stats.shortWindow.roas)}` : undefined}>
            {({ id, describedBy }) => (
              <input
                id={id}
                aria-describedby={describedBy}
                inputMode="decimal"
                value={roasInput}
                onChange={(event) => setRoasInput(event.target.value.replace(/[^\d.,]/g, ''))}
                className={fieldClass(false, 'h-11 px-3.5 tabular-nums')}
              />
            )}
          </Field>
        </div>
        {simulation.error ? (
          <p role="alert" className="mt-4 text-[13px] text-error">{simulation.error}</p>
        ) : sim && profit !== null ? (
          <div className={`mt-4 transition-opacity ${simulation.loading ? 'opacity-70' : ''}`} aria-busy={simulation.loading}>
            <div className={`rounded-[16px] px-4 py-3.5 ${profit < 0 ? 'bg-error-container/70' : 'bg-success-container/70'}`}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[14px] font-semibold text-brand-ink">{profit < 0 ? 'Lỗ dự kiến mỗi ngày' : 'Lãi dự kiến mỗi ngày'}</span>
                <span className={`font-display text-[26px] font-extrabold tabular-nums ${profit < 0 ? 'text-brand-accent' : 'text-success'}`}>
                  {formatVnd(Math.abs(profit))}
                </span>
              </div>
              <p className="mt-0.5 text-[13px] text-brand-muted">
                {sim.projectionDays} ngày: {profit < 0 ? 'lỗ' : 'lãi'} {formatVnd(Math.abs(sim.expectedPeriodProfit ?? 0))}. Giả định ROAS giữ nguyên khi đổi ngân sách.
              </p>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-[13px]">
              <div>
                <dt className="text-brand-muted">Doanh thu dự kiến mỗi ngày</dt>
                <dd className="font-semibold tabular-nums text-brand-ink">{formatVnd(sim.expectedDailyGmv ?? 0)}</dd>
              </div>
              <div>
                <dt className="text-brand-muted">Đơn dự kiến mỗi ngày</dt>
                <dd className="font-semibold tabular-nums text-brand-ink">{Number(sim.expectedDailyOrders ?? 0).toString().replace('.', ',')}</dd>
              </div>
            </dl>
          </div>
        ) : (
          <p className="mt-4 text-[13px] text-brand-muted">Nhập ngân sách và ROAS để xem lãi hoặc lỗ dự kiến.</p>
        )}
        <Field label="ROAS mục tiêu để nhập vào GMV Max" className="mt-4" hint="Dùng ROAS cho biên mục tiêu, hoặc nhận gợi ý từ AI.">
          {({ id, describedBy }) => (
            <input
              id={id}
              aria-describedby={describedBy}
              inputMode="decimal"
              value={targetRoas.replace('.', ',')}
              onChange={(event) => setTargetRoas(event.target.value.replace(/[^\d.,]/g, '').replace(',', '.'))}
              className={fieldClass(false, 'h-11 px-3.5 tabular-nums')}
            />
          )}
        </Field>
      </section>
    </div>
  );
};
