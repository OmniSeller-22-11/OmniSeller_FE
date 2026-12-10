import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { costProfileApi, type CostProfileDto } from '../api/costProfileApi';
import { productApi, type ProductDto } from '../api/productApi';
import { Button, EmptyState, MoneyInput, PageContainer, PageHeader, SectionCard, Skeleton, StatStrip } from '../components/ui';
import { formatVnd } from '../utils/format';
import { useAiPageContext, type AiApplyTarget } from '../contexts/AiAssistantContext';

interface Breakdown {
  price: number;
  fee: number;
  shipping: number;
  ads: number;
  other: number;
  net: number;
  margin: number;
  breakeven: number;
}

function breakdown(profile: CostProfileDto, product: ProductDto | undefined, priceOverride?: number): Breakdown | null {
  if (!product) return null;
  const basePrice = product.price;
  const baseFee = (basePrice * profile.platformFeePct) / 100;
  const other = Math.max(0, basePrice - baseFee - profile.shippingCost - profile.adCostPerOrder - profile.netProfit);
  const price = priceOverride ?? basePrice;
  const fee = (price * profile.platformFeePct) / 100;
  const net = price - fee - profile.shippingCost - profile.adCostPerOrder - other;
  const breakeven = (profile.shippingCost + profile.adCostPerOrder + other) / Math.max(0.01, 1 - profile.platformFeePct / 100);
  return { price, fee, shipping: profile.shippingCost, ads: profile.adCostPerOrder, other, net, margin: price > 0 ? (net / price) * 100 : 0, breakeven };
}

function marginTone(margin: number) {
  if (margin < 0) return { text: 'text-brand-accent', chip: 'bg-error-container text-on-error-container', label: 'Đang lỗ' };
  if (margin < 15) return { text: 'text-warning', chip: 'bg-warning-container text-warning', label: 'Lãi mỏng' };
  return { text: 'text-success', chip: 'bg-success-container text-success', label: 'Lãi tốt' };
}

const pct = (value: number) => `${value.toFixed(1).replace('.', ',')}%`;

export const PricingScreen: React.FC = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { workspace } = useAuth();
  const [profiles, setProfiles] = useState<CostProfileDto[]>([]);
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [trialPrice, setTrialPrice] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (!workspace) return;
    setLoading(true);
    Promise.allSettled([
      costProfileApi.getByWorkspace(workspace.id).then((res) => setProfiles(res.data.data ?? [])),
      productApi.getProducts(workspace.id, 0, 200).then((res) => setProducts(res.data.data.content ?? [])),
    ]).finally(() => setLoading(false));
  }, [workspace]);

  const productById = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);
  const sorted = useMemo(() => [...profiles].sort((a, b) => a.netMarginPct - b.netMarginPct), [profiles]);
  const selected = sorted.find((profile) => profile.id === selectedId) ?? sorted[0] ?? null;

  useEffect(() => {
    setTrialPrice(undefined);
  }, [selected?.id]);

  const priceRef = useRef<number | undefined>(undefined);
  priceRef.current = trialPrice ?? productById.get(selected?.productId ?? '')?.price;
  const aiTargets = useMemo<Record<string, AiApplyTarget>>(
    () => ({
      'product.price': {
        label: 'Giá thử',
        read: () => (priceRef.current ? String(priceRef.current) : ''),
        write: (value) => {
          const price = Number(value.replace(/[^\d]/g, ''));
          setTrialPrice(price > 0 ? price : undefined);
        },
      },
    }),
    [],
  );
  useAiPageContext({
    screen: 'pricing',
    label: selected ? `${selected.productName} • ${selected.shopName}` : undefined,
    productId: selected?.productId,
    shopId: selected?.shopId,
    template: 'price_advice',
    targets: aiTargets,
  });

  const losing = profiles.filter((profile) => profile.netProfit < 0).length;
  const avgMargin = profiles.length > 0 ? profiles.reduce((sum, profile) => sum + Number(profile.netMarginPct), 0) / profiles.length : 0;
  const avgNet = profiles.length > 0 ? profiles.reduce((sum, profile) => sum + profile.netProfit, 0) / profiles.length : 0;

  const base = selected ? breakdown(selected, productById.get(selected.productId)) : null;
  const trial = selected && trialPrice !== undefined ? breakdown(selected, productById.get(selected.productId), trialPrice) : null;
  const view = trial ?? base;

  const rows = view
    ? [
        { label: 'Giá bán', value: view.price, kind: 'start' as const },
        { label: `Phí sàn ${pct(selected?.platformFeePct ?? 0)}`, value: -view.fee, kind: 'cost' as const },
        { label: 'Vận chuyển', value: -view.shipping, kind: 'cost' as const },
        { label: 'Quảng cáo mỗi đơn', value: -view.ads, kind: 'cost' as const },
        { label: 'Giá vốn và chi phí khác', value: -view.other, kind: 'cost' as const },
      ]
    : [];

  return (
    <PageContainer>
      <PageHeader
        title="Lợi nhuận P&L"
        description="Biết chính xác mỗi đơn còn lãi bao nhiêu sau phí sàn, vận chuyển và quảng cáo. Thử đổi giá để thấy lãi thay đổi ngay."
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Skeleton variant="rectangular" className="xl:col-span-7 h-[420px] rounded-[22px]" />
          <Skeleton variant="rectangular" className="xl:col-span-5 h-[420px] rounded-[22px]" />
        </div>
      ) : profiles.length === 0 ? (
        <div className="rounded-[22px] bg-white border border-brand-line">
          <EmptyState
            icon="calculate"
            title="Chưa có sản phẩm nào được tính chi phí"
            description="Nhập giá vốn cho sản phẩm và kết nối gian hàng, 22.11 sẽ tự lấy phí sàn và vận chuyển để tính lợi nhuận từng đơn."
            action={<Button onClick={() => navigate('/products')}>Nhập giá vốn sản phẩm</Button>}
          />
        </div>
      ) : (
        <>
          <StatStrip
            items={[
              { label: 'Sản phẩm đang lỗ', value: losing, suffix: `/${profiles.length}`, tone: losing > 0 ? 'bad' : 'default' },
              { label: 'Biên lãi trung bình', value: pct(avgMargin), tone: avgMargin < 0 ? 'bad' : avgMargin < 15 ? 'warn' : 'good' },
              { label: 'Lãi ròng trung bình mỗi đơn', value: formatVnd(Math.round(avgNet)) },
            ]}
          />

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
            <SectionCard className="xl:col-span-7" title="Theo sản phẩm" description="Sắp xếp từ lãi thấp nhất. Chọn một dòng để xem chi tiết." bodyClassName="pb-2">
              <ul className="flex flex-col">
                {sorted.map((profile) => {
                  const tone = marginTone(Number(profile.netMarginPct));
                  const active = selected?.id === profile.id;
                  return (
                    <li key={profile.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(profile.id)}
                        aria-pressed={active}
                        className={`w-full flex items-center gap-4 px-5 sm:px-6 py-3.5 text-left border-l-[3px] transition-colors cursor-pointer ${
                          active ? 'border-brand-ink bg-brand-paper' : 'border-transparent hover:bg-brand-paper/60'
                        }`}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-semibold text-brand-ink truncate">{profile.productName}</span>
                          <span className="block text-[12px] text-brand-muted truncate">
                            {profile.productSku} · {profile.shopName}
                          </span>
                        </span>
                        <span className="text-right shrink-0">
                          <span className={`block text-[14px] font-semibold tabular-nums ${profile.netProfit < 0 ? 'text-brand-accent' : 'text-brand-ink'}`}>{formatVnd(profile.netProfit)}</span>
                          <span className="block text-[12px] text-brand-muted">mỗi đơn</span>
                        </span>
                        <span className={`hidden sm:inline-flex shrink-0 w-[92px] justify-center h-7 rounded-full text-[12px] font-semibold items-center tabular-nums ${tone.chip}`}>
                          {pct(Number(profile.netMarginPct))}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </SectionCard>

            {selected && (
              <section className="xl:col-span-5 xl:sticky xl:top-24 rounded-[24px] bg-white border border-brand-line overflow-hidden shadow-[0_16px_36px_-30px_rgba(20,20,20,0.4)]">
                <header className="px-5 sm:px-6 pt-5 pb-4 border-b border-brand-line">
                  <p className="text-[13px] text-brand-muted">{selected.shopName}</p>
                  <h2 className="font-display text-[19px] leading-[26px] font-bold tracking-[-0.015em] text-brand-ink">{selected.productName}</h2>
                </header>
                {view ? (
                  <div className="px-5 sm:px-6 py-5">
                    <ul className="flex flex-col gap-2.5">
                      {rows.map((row) => {
                        const width = view.price > 0 ? Math.min(100, (Math.abs(row.value) / view.price) * 100) : 0;
                        return (
                          <li key={row.label}>
                            <div className="flex items-baseline justify-between text-[14px]">
                              <span className={row.kind === 'start' ? 'font-semibold text-brand-ink' : 'text-brand-muted'}>{row.label}</span>
                              <span className={`tabular-nums ${row.kind === 'start' ? 'font-semibold text-brand-ink' : 'text-brand-ink'}`}>
                                {row.kind === 'cost' ? `−${formatVnd(Math.round(Math.abs(row.value)))}` : formatVnd(Math.round(row.value))}
                              </span>
                            </div>
                            <div className="mt-1.5 h-2 rounded-full bg-brand-paper overflow-hidden">
                              <motion.div
                                className={`h-full rounded-full ${row.kind === 'start' ? 'bg-brand-ink' : 'bg-brand-kraft'}`}
                                animate={{ width: `${Math.max(width, 1)}%` }}
                                transition={{ duration: reduceMotion ? 0 : 0.35 }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                    <div className={`mt-5 rounded-[18px] px-4 py-4 ${view.net < 0 ? 'bg-error-container/60' : 'bg-success-container/60'}`}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[14px] font-semibold text-brand-ink">Lãi ròng mỗi đơn</span>
                        <span className={`font-display text-[28px] font-extrabold tracking-[-0.03em] tabular-nums ${view.net < 0 ? 'text-brand-accent' : 'text-success'}`}>
                          {formatVnd(Math.round(view.net))}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] text-brand-muted">
                        Biên {pct(view.margin)}. Bán dưới <span className="font-semibold text-brand-ink">{formatVnd(Math.ceil(view.breakeven / 1000) * 1000)}</span> là bắt đầu lỗ.
                      </p>
                    </div>
                    <div className="mt-5">
                      <label htmlFor="trial-price" className="text-[14px] font-medium text-brand-ink">
                        Thử bán với giá khác
                      </label>
                      <div className="mt-1.5 flex gap-2">
                        <div className="flex-1">
                          <MoneyInput id="trial-price" value={trialPrice ?? base?.price} onValueChange={setTrialPrice} />
                        </div>
                        {trialPrice !== undefined && (
                          <Button variant="ghost" onClick={() => setTrialPrice(undefined)}>
                            Về giá hiện tại
                          </Button>
                        )}
                      </div>
                      {trial && base && (
                        <p className="mt-2 text-[13px] text-brand-muted">
                          So với giá hiện tại, mỗi đơn {trial.net >= base.net ? 'lãi thêm' : 'giảm'}{' '}
                          <span className={`font-semibold ${trial.net >= base.net ? 'text-success' : 'text-brand-accent'}`}>{formatVnd(Math.round(Math.abs(trial.net - base.net)))}</span>.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <dl className="px-5 sm:px-6 py-5 grid grid-cols-2 gap-4 text-[14px]">
                    <div>
                      <dt className="text-brand-muted">Lãi ròng mỗi đơn</dt>
                      <dd className={`mt-0.5 font-display text-[22px] font-bold tabular-nums ${selected.netProfit < 0 ? 'text-brand-accent' : 'text-success'}`}>{formatVnd(selected.netProfit)}</dd>
                    </div>
                    <div>
                      <dt className="text-brand-muted">Giá hòa vốn</dt>
                      <dd className="mt-0.5 font-display text-[22px] font-bold tabular-nums text-brand-ink">{formatVnd(selected.breakevenPrice)}</dd>
                    </div>
                    <div>
                      <dt className="text-brand-muted">Phí sàn</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums">{pct(selected.platformFeePct)}</dd>
                    </div>
                    <div>
                      <dt className="text-brand-muted">Vận chuyển + quảng cáo</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums">{formatVnd(selected.shippingCost + selected.adCostPerOrder)}</dd>
                    </div>
                  </dl>
                )}
              </section>
            )}
          </div>
        </>
      )}
    </PageContainer>
  );
};
