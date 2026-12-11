import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { pricingApi, type FeeType, type PricingRequest, type PricingResponseDto, type ProductProfitReportDto, type ProductProfitRowDto } from '../api/pricingApi';
import type { AiPriceInputs } from '../api/aiApi';
import { Button, EmptyState, Field, MoneyInput, PageContainer, PageHeader, SectionCard, Skeleton, StatStrip, fieldClass } from '../components/ui';
import { formatVnd } from '../utils/format';
import { useAiAssistant, useAiPageContext, type AiApplyTarget } from '../contexts/AiAssistantContext';
import { usePricingCalculator } from '../hooks/usePricingCalculator';

const DEFAULT_TARGET_MARGIN = 10;
const PRICE_QUESTION = 'Giá này đã ổn chưa, nên đặt bao nhiêu?';

const FEE_LABELS: Record<FeeType, string> = {
  commission: 'Phí hoa hồng',
  payment: 'Phí thanh toán',
  service: 'Phí dịch vụ',
  tax_vat: 'Thuế GTGT',
  tax_pit: 'Thuế TNCN',
};

interface Overrides {
  price?: number;
  cost?: number;
  shipping?: number;
  ads?: number;
  target?: number;
}

interface Inputs {
  price: number | undefined;
  cost: number | undefined;
  shipping: number;
  ads: number;
  target: number;
}

interface Row {
  key: string;
  label: string;
  value: number;
  kind: 'start' | 'cost' | 'subtotal' | 'result';
}

interface Warning {
  key: string;
  tone: 'critical' | 'warning';
  text: string;
}

function marginTone(margin: number) {
  if (margin < 0) return { chip: 'bg-error-container text-on-error-container' };
  if (margin < 15) return { chip: 'bg-warning-container text-warning' };
  return { chip: 'bg-success-container text-success' };
}

const rowKey = (row: ProductProfitRowDto) => `${row.productId}:${row.shopId}`;

function byMargin(a: ProductProfitRowDto, b: ProductProfitRowDto): number {
  if (a.marginPct === null && b.marginPct === null) return a.productName.localeCompare(b.productName, 'vi');
  if (a.marginPct === null) return 1;
  if (b.marginPct === null) return -1;
  return Number(a.marginPct) - Number(b.marginPct);
}

const pct = (value: number) => `${Number(value).toFixed(1).replace('.', ',').replace(/,0$/, '')}%`;
const roas = (value: number | null) => (value === null ? 'Chưa tính được' : Number(value).toFixed(2).replace('.', ','));

function toRequest(shopId: string, inputs: Inputs): PricingRequest | null {
  if (!inputs.price || inputs.price <= 0 || inputs.cost === undefined) return null;
  return {
    shopId,
    price: inputs.price,
    costOfGoods: inputs.cost,
    shippingCost: inputs.shipping,
    adCostPerOrder: inputs.ads,
    targetMarginPct: inputs.target,
  };
}

function rowsOf(result: PricingResponseDto): Row[] {
  const b = result.breakdown;
  const rows: Row[] = [{ key: 'price', label: 'Giá bán', value: b.price, kind: 'start' }];
  b.fees.forEach((fee, index) => {
    const rate = Number(fee.ratePct) > 0 ? ` ${pct(Number(fee.ratePct))}` : '';
    rows.push({ key: `fee-${fee.type}-${index}`, label: `${FEE_LABELS[fee.type] ?? fee.type}${rate}`, value: -fee.amount, kind: 'cost' });
  });
  rows.push({ key: 'cogs', label: 'Giá vốn', value: -b.costOfGoods, kind: 'cost' });
  if (b.shippingCost > 0) rows.push({ key: 'shipping', label: 'Vận chuyển shop trả', value: -b.shippingCost, kind: 'cost' });
  if (b.packagingCost > 0) rows.push({ key: 'packaging', label: 'Đóng gói', value: -b.packagingCost, kind: 'cost' });
  if (b.shopVoucher > 0) rows.push({ key: 'voucher', label: 'Voucher shop', value: -b.shopVoucher, kind: 'cost' });
  rows.push({ key: 'cm', label: `Lãi trước quảng cáo · ${pct(b.contributionMarginPct)}`, value: b.contributionMargin, kind: 'subtotal' });
  if (b.adCostPerOrder > 0) rows.push({ key: 'ads', label: 'Quảng cáo mỗi đơn', value: -b.adCostPerOrder, kind: 'cost' });
  return rows;
}

function warningsOf(result: PricingResponseDto, target: number): Warning[] {
  const b = result.breakdown;
  const warnings: Warning[] = [];
  if (b.contributionMargin <= 0) {
    warnings.push({ key: 'below', tone: 'critical', text: `Giá đang dưới hoà vốn, mỗi đơn lỗ ${formatVnd(Math.abs(b.contributionMargin))} trước quảng cáo.` });
  } else if (b.profitAfterAds < 0) {
    warnings.push({ key: 'ads', tone: 'critical', text: `Chi phí quảng cáo làm mỗi đơn lỗ ${formatVnd(Math.abs(b.profitAfterAds))}.` });
  } else if (Number(b.profitAfterAdsPct) < target) {
    warnings.push({ key: 'thin', tone: 'warning', text: `Biên sau quảng cáo ${pct(b.profitAfterAdsPct)}, thấp hơn mục tiêu ${pct(target)}.` });
  }
  if (result.missingFeeTypes.length > 0) {
    const names = result.missingFeeTypes.map((type) => FEE_LABELS[type]?.toLowerCase() ?? type).join(', ');
    warnings.push({ key: 'fees', tone: 'warning', text: `Bảng phí chưa có ${names}, lãi thực tế có thể thấp hơn số đang hiện.` });
  }
  return warnings;
}

export const PricingScreen: React.FC = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { workspace } = useAuth();
  const assistant = useAiAssistant();
  const [report, setReport] = useState<ProductProfitReportDto | null>(null);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const productParam = searchParams.get('product');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Overrides>({});

  useEffect(() => {
    if (!workspace) return;
    setLoading(true);
    setFailed(false);
    pricingApi
      .getProducts(workspace.id)
      .then((res) => setReport(res.data.data))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [workspace, reload]);

  const sorted = useMemo(() => [...(report?.rows ?? [])].sort(byMargin), [report]);
  const selected =
    sorted.find((row) => rowKey(row) === selectedId) ?? (productParam ? sorted.find((row) => row.productId === productParam) : undefined) ?? sorted[0] ?? null;
  const selectedKey = selected ? rowKey(selected) : null;

  useEffect(() => {
    setOverrides({});
  }, [selectedKey]);

  const saved: Inputs = {
    price: selected?.price ?? undefined,
    cost: selected?.costOfGoods ?? undefined,
    shipping: selected?.shippingCost ?? 0,
    ads: selected?.adCostPerOrder ?? 0,
    target: report?.targetMarginPct ?? DEFAULT_TARGET_MARGIN,
  };
  const inputs: Inputs = {
    price: overrides.price ?? saved.price,
    cost: overrides.cost ?? saved.cost,
    shipping: overrides.shipping ?? saved.shipping,
    ads: overrides.ads ?? saved.ads,
    target: overrides.target ?? saved.target,
  };
  const dirty = Object.values(overrides).some((value) => value !== undefined);

  const trialRequest = selected ? toRequest(selected.shopId, inputs) : null;
  const savedRequest = selected && dirty ? toRequest(selected.shopId, { ...saved, target: inputs.target }) : null;
  const trial = usePricingCalculator(trialRequest);
  const baseline = usePricingCalculator(savedRequest);

  const priceRef = useRef<number | undefined>(undefined);
  priceRef.current = inputs.price;
  const aiTargets = useMemo<Record<string, AiApplyTarget>>(
    () => ({
      'product.price': {
        label: 'Giá thử',
        read: () => (priceRef.current ? String(priceRef.current) : ''),
        write: (value) => {
          const price = Number(value.replace(/[^\d]/g, ''));
          setOverrides((current) => ({ ...current, price: price > 0 ? price : undefined }));
        },
      },
    }),
    [],
  );
  const priceInputsKey = dirty ? JSON.stringify([inputs.price, inputs.cost, inputs.shipping, inputs.ads, inputs.target]) : '';
  const priceInputs = useMemo<AiPriceInputs | undefined>(() => {
    if (!priceInputsKey) return undefined;
    const [price, costOfGoods, shippingCost, adCostPerOrder, targetMarginPct] = JSON.parse(priceInputsKey) as [
      number | null,
      number | null,
      number,
      number,
      number,
    ];
    return {
      price: price ?? undefined,
      costOfGoods: costOfGoods ?? undefined,
      shippingCost,
      adCostPerOrder,
      targetMarginPct,
    };
  }, [priceInputsKey]);
  useAiPageContext({
    screen: 'pricing',
    label: selected ? `${selected.productName} • ${selected.shopName}` : undefined,
    productId: selected?.productId,
    shopId: selected?.shopId,
    template: 'price_advice',
    targets: aiTargets,
    priceInputs,
  });

  const setOverride = (key: keyof Overrides) => (value: number | undefined) =>
    setOverrides((current) => ({ ...current, [key]: value }));

  const askAi = () => {
    assistant.openAssistant(false);
    void assistant.ask(PRICE_QUESTION, 'price_advice');
  };

  const avgMargin = report?.averageMarginPct === null || report?.averageMarginPct === undefined ? null : Number(report.averageMarginPct);
  const avgNet = report?.averageProfitPerOrder ?? null;
  const notes = report
    ? [
        report.missingCostCount > 0 ? `${report.missingCostCount} dòng chưa có giá vốn hoặc giá bán nên chưa tính được lãi.` : null,
        report.unlistedCount > 0 ? `${report.unlistedCount} sản phẩm chưa gắn gian hàng nên chưa có trong bảng. Nhập file sản phẩm theo từng gian hàng để 22.11 biết phí sàn áp dụng.` : null,
        report.truncated ? `Đang hiện ${report.rows.length} dòng đầu. Lọc theo gian hàng ở trang Sản phẩm để xem phần còn lại.` : null,
      ].filter((note): note is string => note !== null)
    : [];

  const result = trial.result;
  const rows = result ? rowsOf(result) : [];
  const warnings = result ? warningsOf(result, inputs.target) : [];
  const net = result?.breakdown.profitAfterAds ?? 0;
  const delta = result && baseline.result && dirty ? result.breakdown.profitAfterAds - baseline.result.breakdown.profitAfterAds : null;
  const stale = trial.loading && result !== null;

  return (
    <PageContainer>
      <PageHeader
        title="Lợi nhuận P&L"
        description="Biết chính xác mỗi đơn còn lãi bao nhiêu sau từng loại phí sàn, thuế, vận chuyển và quảng cáo. Đổi giá hoặc chi phí để thấy lãi thay đổi ngay."
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Skeleton variant="rectangular" className="xl:col-span-6 h-[420px] rounded-[22px]" />
          <Skeleton variant="rectangular" className="xl:col-span-6 h-[420px] rounded-[22px]" />
        </div>
      ) : failed || !report ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="cloud_off"
            title="Chưa tải được bảng lãi"
            description="Kiểm tra kết nối mạng rồi thử lại."
            action={<Button onClick={() => setReload((value) => value + 1)}>Thử lại</Button>}
          />
        </div>
      ) : sorted.length === 0 ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="calculate"
            title={report.unlistedCount > 0 ? 'Sản phẩm chưa gắn với gian hàng nào' : 'Chưa có sản phẩm để tính lãi'}
            description={
              report.unlistedCount > 0
                ? 'Phí sàn khác nhau theo từng sàn, nên 22.11 cần biết sản phẩm bán ở gian hàng nào. Nhập file sản phẩm xuất từ Seller Center cho từng gian hàng.'
                : 'Nhập file sản phẩm xuất từ Seller Center, có giá bán và giá vốn, để xem lãi từng đơn sau phí sàn.'
            }
            action={<Button onClick={() => navigate('/stores')}>Nhập file sản phẩm</Button>}
          />
        </div>
      ) : (
        <>
          <StatStrip
            items={[
              { label: 'Sản phẩm đang lỗ', value: report.losingCount, suffix: `/${report.pricedCount}`, tone: report.losingCount > 0 ? 'bad' : 'default' },
              { label: 'Biên lãi trung bình', value: avgMargin === null ? '—' : pct(avgMargin), tone: avgMargin === null ? 'default' : avgMargin < 0 ? 'bad' : avgMargin < 15 ? 'warn' : 'good' },
              { label: 'Lãi sau quảng cáo trung bình mỗi đơn', value: avgNet === null ? '—' : formatVnd(avgNet) },
            ]}
          />
          {notes.length > 0 && (
            <ul className="-mt-1 mb-5 flex flex-col gap-1 text-[13px] text-brand-muted" aria-label="Ghi chú bảng lãi">
              {notes.map((note) => (
                <li key={note} className="flex gap-2">
                  <span className="material-symbols-outlined text-[16px] mt-px shrink-0" aria-hidden="true">info</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
            <SectionCard className="xl:col-span-5" title="Theo sản phẩm" description="Lãi sau phí sàn, thuế và quảng cáo, sắp từ thấp nhất. Chọn một dòng để tính chi tiết." bodyClassName="pb-2">
              <ul className="flex flex-col">
                {sorted.map((row) => {
                  const key = rowKey(row);
                  const priced = row.profitPerOrder !== null && row.marginPct !== null;
                  const tone = marginTone(Number(row.marginPct ?? 0));
                  const active = selectedKey === key;
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(key)}
                        aria-pressed={active}
                        className={`w-full flex items-center gap-4 px-5 sm:px-6 py-3.5 text-left border-l-[3px] transition-colors cursor-pointer ${
                          active ? 'border-brand-ink bg-brand-paper' : 'border-transparent hover:bg-brand-paper/60'
                        }`}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-semibold text-brand-ink truncate">{row.productName}</span>
                          <span className="block text-[12px] text-brand-muted truncate">
                            {row.productSku ? `${row.productSku} · ` : ''}
                            {row.shopName}
                          </span>
                        </span>
                        {priced ? (
                          <>
                            <span className="text-right shrink-0">
                              <span className={`block text-[14px] font-semibold tabular-nums ${(row.profitPerOrder ?? 0) < 0 ? 'text-brand-accent' : 'text-brand-ink'}`}>{formatVnd(row.profitPerOrder ?? 0)}</span>
                              <span className="block text-[12px] text-brand-muted">mỗi đơn</span>
                            </span>
                            <span className={`hidden sm:inline-flex shrink-0 w-[84px] justify-center h-7 rounded-full text-[12px] font-semibold items-center tabular-nums ${tone.chip}`}>
                              {pct(Number(row.marginPct))}
                            </span>
                          </>
                        ) : (
                          <span className="shrink-0 text-[12px] font-semibold text-warning">{row.price === null ? 'Chưa có giá bán' : 'Chưa có giá vốn'}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </SectionCard>

            {selected && (
              <section
                aria-label="Máy tính lãi"
                className="xl:col-span-7 xl:sticky xl:top-24 rounded-[24px] bg-white border border-brand-line overflow-hidden shadow-[0_16px_36px_-30px_rgba(20,20,20,0.4)]"
              >
                <header className="px-5 sm:px-6 pt-5 pb-4 border-b border-brand-line flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[13px] text-brand-muted">{selected.shopName}</p>
                    <h2 className="font-display text-[19px] leading-[26px] font-bold tracking-[-0.015em] text-brand-ink truncate">{selected.productName}</h2>
                  </div>
                  <Button variant="outline" onClick={askAi} leftIcon={<span className="material-symbols-outlined text-[19px]">auto_awesome</span>}>
                    Hỏi AI về giá này
                  </Button>
                </header>

                <div className="px-5 sm:px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-brand-line">
                  <Field label="Giá bán">
                    {({ id }) => <MoneyInput id={id} value={inputs.price} onValueChange={setOverride('price')} />}
                  </Field>
                  <Field label="Giá vốn" error={inputs.cost === undefined ? 'Nhập giá vốn để tính lãi' : null}>
                    {({ id, describedBy, invalid }) => (
                      <MoneyInput id={id} aria-describedby={describedBy} invalid={invalid} value={inputs.cost} onValueChange={setOverride('cost')} />
                    )}
                  </Field>
                  <Field label="Vận chuyển shop trả mỗi đơn">
                    {({ id }) => <MoneyInput id={id} value={inputs.shipping} onValueChange={(value) => setOverride('shipping')(value ?? 0)} />}
                  </Field>
                  <Field label="Quảng cáo mỗi đơn">
                    {({ id }) => <MoneyInput id={id} value={inputs.ads} onValueChange={(value) => setOverride('ads')(value ?? 0)} />}
                  </Field>
                  <Field label="Biên lãi mục tiêu sau quảng cáo">
                    {({ id }) => (
                      <div className="relative">
                        <input
                          id={id}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={90}
                          step={1}
                          value={inputs.target}
                          onChange={(event) => {
                            const value = Number(event.target.value);
                            setOverride('target')(Number.isFinite(value) ? Math.min(90, Math.max(0, value)) : undefined);
                          }}
                          className={fieldClass(false, 'h-11 pl-3.5 pr-9 tabular-nums')}
                        />
                        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[14px] text-brand-muted">%</span>
                      </div>
                    )}
                  </Field>
                  <div className="flex items-end">
                    {dirty && (
                      <Button variant="ghost" onClick={() => setOverrides({})}>
                        Về số đã lưu
                      </Button>
                    )}
                  </div>
                </div>

                {trial.error ? (
                  <p role="alert" className="px-5 sm:px-6 py-6 text-[14px] text-error">
                    {trial.error}
                  </p>
                ) : !trialRequest ? (
                  <div className="px-5 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[14px] text-brand-muted">Nhập thử giá bán và giá vốn ở trên để xem lãi từng đơn. Muốn lưu lại thì sửa trong trang sản phẩm.</p>
                    <Button variant="outline" onClick={() => navigate(`/products/${selected.productId}/edit`)}>
                      Mở trang sản phẩm
                    </Button>
                  </div>
                ) : !result ? (
                  <div className="px-5 sm:px-6 py-5">
                    <Skeleton variant="rectangular" className="h-[260px] rounded-[18px]" />
                  </div>
                ) : (
                  <div className={`px-5 sm:px-6 py-5 transition-opacity ${stale ? 'opacity-70' : ''}`} aria-busy={trial.loading}>
                    <ul className="flex flex-col gap-2.5">
                      {rows.map((row) => {
                        const width = result.breakdown.price > 0 ? Math.min(100, (Math.abs(row.value) / result.breakdown.price) * 100) : 0;
                        const strong = row.kind === 'start' || row.kind === 'subtotal';
                        return (
                          <li key={row.key} className={row.kind === 'subtotal' ? 'pt-2.5 border-t border-dashed border-brand-line' : undefined}>
                            <div className="flex items-baseline justify-between text-[14px]">
                              <span className={strong ? 'font-semibold text-brand-ink' : 'text-brand-muted'}>{row.label}</span>
                              <span className={`tabular-nums ${strong ? 'font-semibold' : ''} ${row.value < 0 && row.kind === 'subtotal' ? 'text-brand-accent' : 'text-brand-ink'}`}>
                                {row.kind === 'cost' ? `−${formatVnd(Math.abs(row.value))}` : formatVnd(row.value)}
                              </span>
                            </div>
                            {row.kind !== 'subtotal' && (
                              <div className="mt-1.5 h-2 rounded-full bg-brand-paper overflow-hidden">
                                <motion.div
                                  className={`h-full rounded-full ${row.kind === 'start' ? 'bg-brand-ink' : 'bg-brand-kraft'}`}
                                  animate={{ width: `${Math.max(width, 1)}%` }}
                                  transition={{ duration: reduceMotion ? 0 : 0.3 }}
                                />
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>

                    <div className={`mt-5 rounded-[18px] px-4 py-4 ${net < 0 ? 'bg-error-container/60' : 'bg-success-container/60'}`}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[14px] font-semibold text-brand-ink">Lãi sau quảng cáo mỗi đơn</span>
                        <span className={`font-display text-[28px] font-extrabold tracking-[-0.03em] tabular-nums ${net < 0 ? 'text-brand-accent' : 'text-success'}`}>
                          {formatVnd(net)}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] text-brand-muted">
                        Biên {pct(result.breakdown.profitAfterAdsPct)}
                        {delta !== null && delta !== 0 && (
                          <>
                            {' '}· so với số đã lưu, mỗi đơn {delta > 0 ? 'lãi thêm' : 'giảm'}{' '}
                            <span className={`font-semibold ${delta > 0 ? 'text-success' : 'text-brand-accent'}`}>{formatVnd(Math.abs(delta))}</span>
                          </>
                        )}
                      </p>
                    </div>

                    <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 text-[14px]">
                      <div>
                        <dt className="text-brand-muted">Giá hoà vốn</dt>
                        <dd className="mt-0.5 font-display text-[20px] font-bold tabular-nums text-brand-ink">
                          {result.breakevenPrice === null ? 'Chưa tính được' : formatVnd(result.breakevenPrice)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-brand-muted">Giá đạt biên {pct(inputs.target)}</dt>
                        <dd className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-display text-[20px] font-bold tabular-nums text-brand-ink">
                            {result.priceForTargetMargin === null ? 'Chưa tính được' : formatVnd(result.priceForTargetMargin)}
                          </span>
                          {result.priceForTargetMargin !== null && result.priceForTargetMargin !== inputs.price && (
                            <button
                              type="button"
                              onClick={() => setOverride('price')(result.priceForTargetMargin ?? undefined)}
                              className="whitespace-nowrap text-[13px] font-semibold text-brand-ink underline underline-offset-4 decoration-brand-kraft hover:decoration-brand-ink cursor-pointer"
                            >
                              Thử giá này
                            </button>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-brand-muted">ROAS hoà vốn</dt>
                        <dd className="mt-0.5 font-semibold tabular-nums text-brand-ink">{roas(result.breakdown.breakevenRoas)}</dd>
                      </div>
                      <div>
                        <dt className="text-brand-muted">ROAS cho biên mục tiêu</dt>
                        <dd className="mt-0.5 font-semibold tabular-nums text-brand-ink">{roas(result.targetRoas)}</dd>
                      </div>
                    </dl>

                    {warnings.length > 0 && (
                      <ul className="mt-5 flex flex-col gap-2" aria-label="Cảnh báo">
                        {warnings.map((warning) => (
                          <li
                            key={warning.key}
                            className={`flex gap-2.5 rounded-[14px] px-3.5 py-3 text-[13px] leading-[19px] ${
                              warning.tone === 'critical' ? 'bg-error-container text-on-error-container' : 'bg-warning-container text-warning'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                              {warning.tone === 'critical' ? 'error' : 'warning'}
                            </span>
                            <span>{warning.text}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </section>
            )}
          </div>
        </>
      )}
    </PageContainer>
  );
};
