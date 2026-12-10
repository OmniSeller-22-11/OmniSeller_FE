import React, { useEffect, useMemo, useState } from 'react';
import type { PromotionRequest, PromotionSimulationRequest } from '../../api/promotionApi';
import type { ShopResponseDto } from '../../api/shopApi';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, MoneyInput, fieldClass } from '../ui/Field';
import { ChannelMark } from '../shared/ChannelMark';
import { formatVnd } from '../../utils/format';
import { usePromotionSimulation } from '../../hooks/usePromotionSimulation';
import { PromotionSimulationView } from './PromotionSimulationView';

interface PromotionFormModalProps {
  open: boolean;
  shops: ShopResponseDto[];
  onClose: () => void;
  onSubmit: (request: PromotionRequest) => Promise<boolean>;
}

const TYPES = [
  { key: 'voucher', label: 'Voucher', hint: 'Mã giảm giá khách nhập khi thanh toán', icon: 'confirmation_number' },
  { key: 'flash_sale', label: 'Flash sale', hint: 'Giảm giá trong khung giờ ngắn', icon: 'bolt' },
  { key: 'combo', label: 'Combo', hint: 'Mua nhiều món được giảm thêm', icon: 'stacks' },
];

function toLocalInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const PromotionFormModal: React.FC<PromotionFormModalProps> = ({ open, shops, onClose, onSubmit }) => {
  const [promoType, setPromoType] = useState('voucher');
  const [discountMode, setDiscountMode] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState<number | undefined>(10);
  const [maxDiscount, setMaxDiscount] = useState<number | undefined>(undefined);
  const [minOrderValue, setMinOrderValue] = useState<number | undefined>(undefined);
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [shopIds, setShopIds] = useState<string[]>([]);
  const [usageLimit, setUsageLimit] = useState<number | undefined>(undefined);
  const [platformVoucherCost, setPlatformVoucherCost] = useState<number | undefined>(undefined);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const start = new Date();
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 1);
    const end = new Date(start.getTime() + 3 * 86_400_000);
    setPromoType('voucher');
    setDiscountMode('percent');
    setDiscountValue(10);
    setMaxDiscount(undefined);
    setMinOrderValue(undefined);
    setUsageLimit(undefined);
    setPlatformVoucherCost(undefined);
    setStartsAt(toLocalInput(start));
    setEndsAt(toLocalInput(end));
    setShopIds(shops.map((shop) => shop.id));
    setSubmitted(false);
  }, [open, shops]);

  const errors = useMemo(() => {
    const result: Record<string, string> = {};
    if (!discountValue || discountValue <= 0) result.value = 'Nhập mức giảm lớn hơn 0.';
    else if (discountMode === 'percent' && discountValue > 90) result.value = 'Giảm quá 90% rất dễ bán lỗ, hãy kiểm tra lại.';
    if (!startsAt || !endsAt) result.time = 'Chọn thời gian bắt đầu và kết thúc.';
    else if (new Date(endsAt) <= new Date(startsAt)) result.time = 'Thời gian kết thúc phải sau thời gian bắt đầu.';
    if (shopIds.length === 0) result.shops = 'Chọn ít nhất một gian hàng.';
    return result;
  }, [discountValue, discountMode, startsAt, endsAt, shopIds]);

  const preview = useMemo(() => {
    if (!discountValue) return '';
    const amount = discountMode === 'percent' ? `Giảm ${discountValue}%` : `Giảm ${formatVnd(discountValue)}`;
    const cap = discountMode === 'percent' && maxDiscount ? `, tối đa ${formatVnd(maxDiscount)}` : '';
    const min = minOrderValue ? ` cho đơn từ ${formatVnd(minOrderValue)}` : ' cho mọi đơn';
    return `${amount}${cap}${min}`;
  }, [discountValue, discountMode, maxDiscount, minOrderValue]);

  const simulationRequest = useMemo<PromotionSimulationRequest | null>(() => {
    if (!open || !discountValue || discountValue <= 0 || shopIds.length === 0) return null;
    return {
      promoType,
      discountMode,
      discountValue,
      maxDiscount: discountMode === 'percent' ? maxDiscount : undefined,
      minOrderValue,
      usageLimit,
      platformVoucherCost,
      startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
      endsAt: endsAt ? new Date(endsAt).toISOString() : undefined,
      shopId: shopIds[0],
    };
  }, [open, promoType, discountMode, discountValue, maxDiscount, minOrderValue, usageLimit, platformVoucherCost, startsAt, endsAt, shopIds]);
  const simulation = usePromotionSimulation(simulationRequest);
  const firstShop = shops.find((shop) => shop.id === shopIds[0]);

  const submit = async () => {
    setSubmitted(true);
    if (Object.keys(errors).length > 0 || !discountValue) return;
    setBusy(true);
    try {
      const ok = await onSubmit({
        promoType,
        discountMode,
        discountValue,
        maxDiscount: discountMode === 'percent' ? maxDiscount : undefined,
        minOrderValue,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        appliedShopIds: shopIds,
        usageLimit,
        platformVoucherCost,
      });
      if (ok) onClose();
    } finally {
      setBusy(false);
    }
  };

  const show = (key: string) => (submitted ? errors[key] ?? null : null);

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      title="Tạo khuyến mãi"
      size="lg"
      footer={
        <>
          <span className="mr-auto text-[13px] text-brand-muted hidden sm:block">{preview}</span>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Hủy
          </Button>
          <Button onClick={submit} isLoading={busy}>
            Lưu nháp
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <fieldset>
          <legend className="text-[14px] font-medium text-brand-ink mb-2">Loại khuyến mãi</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {TYPES.map((type) => {
              const selected = promoType === type.key;
              return (
                <label
                  key={type.key}
                  className={`flex items-start gap-3 rounded-[16px] border p-3.5 cursor-pointer transition-colors ${
                    selected ? 'border-brand-ink ring-4 ring-brand-ink/8 bg-white' : 'border-brand-line bg-white hover:border-brand-ink/30'
                  }`}
                >
                  <input type="radio" name="promo-type" className="sr-only" checked={selected} onChange={() => setPromoType(type.key)} />
                  <span className={`w-9 h-9 shrink-0 rounded-[11px] flex items-center justify-center ${selected ? 'bg-brand-ink text-brand-kraft' : 'bg-brand-sand text-brand-ink'}`}>
                    <span className="material-symbols-outlined text-[20px]">{type.icon}</span>
                  </span>
                  <span>
                    <span className="block text-[14px] font-semibold text-brand-ink">{type.label}</span>
                    <span className="block text-[12px] text-brand-muted">{type.hint}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Mức giảm" error={show('value')}>
            {({ id, describedBy, invalid }) => (
              <div className="flex gap-2">
                <div className="flex h-11 p-1 rounded-[12px] bg-brand-paper border border-brand-line shrink-0" role="radiogroup" aria-label="Kiểu giảm">
                  {(['percent', 'fixed'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={discountMode === mode}
                      onClick={() => setDiscountMode(mode)}
                      className={`px-3 rounded-[9px] text-[13px] font-semibold cursor-pointer ${discountMode === mode ? 'bg-white text-brand-ink shadow-sm' : 'text-brand-muted'}`}
                    >
                      {mode === 'percent' ? '%' : '₫'}
                    </button>
                  ))}
                </div>
                <div className="flex-1">
                  <MoneyInput id={id} aria-describedby={describedBy} invalid={invalid} suffix={discountMode === 'percent' ? '%' : '₫'} value={discountValue} onValueChange={setDiscountValue} />
                </div>
              </div>
            )}
          </Field>
          {discountMode === 'percent' ? (
            <Field label="Giảm tối đa" hint="Để trống nếu không giới hạn">
              {({ id, describedBy }) => <MoneyInput id={id} aria-describedby={describedBy} value={maxDiscount} onValueChange={setMaxDiscount} />}
            </Field>
          ) : (
            <div className="hidden sm:block" />
          )}
          <Field label="Đơn tối thiểu" hint="Để trống để áp dụng cho mọi đơn">
            {({ id, describedBy }) => <MoneyInput id={id} aria-describedby={describedBy} value={minOrderValue} onValueChange={setMinOrderValue} />}
          </Field>
          <Field label="Giới hạn lượt dùng" hint="Đặt trần để biết tổng chi khuyến mãi">
            {({ id, describedBy }) => <MoneyInput id={id} aria-describedby={describedBy} suffix="lượt" value={usageLimit} onValueChange={setUsageLimit} />}
          </Field>
          <Field label="Phần voucher sàn shop chịu mỗi đơn" hint="Khi chương trình chồng thêm voucher sàn có đồng tài trợ" className="sm:col-span-2">
            {({ id, describedBy }) => <MoneyInput id={id} aria-describedby={describedBy} value={platformVoucherCost} onValueChange={setPlatformVoucherCost} />}
          </Field>
        </div>

        <section aria-label="Lãi từng SKU sau khuyến mãi" className="rounded-[18px] border border-brand-line bg-brand-paper/50 p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[14px] font-semibold text-brand-ink">Lãi từng SKU sau khuyến mãi</h3>
            {firstShop && <span className="text-[12px] text-brand-muted">Theo bảng phí {firstShop.shopName}</span>}
          </div>
          <div className="mt-3">
            {simulation.error ? (
              <p role="alert" className="text-[13px] text-error">{simulation.error}</p>
            ) : simulation.result ? (
              <PromotionSimulationView simulation={simulation.result} stale={simulation.loading} onUseSafeValue={setDiscountValue} />
            ) : (
              <p className="text-[13px] text-brand-muted">
                {simulationRequest ? 'Đang tính lãi từng SKU...' : 'Nhập mức giảm và chọn gian hàng để xem lãi từng SKU.'}
              </p>
            )}
          </div>
        </section>

        <Field label="Thời gian chạy" error={show('time')}>
          {({ id, describedBy, invalid }) => (
            <div className="grid gap-2 sm:grid-cols-2">
              <input id={id} type="datetime-local" aria-describedby={describedBy} aria-label="Bắt đầu" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className={fieldClass(invalid, 'h-11 px-3.5')} />
              <input type="datetime-local" aria-label="Kết thúc" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} className={fieldClass(invalid, 'h-11 px-3.5')} />
            </div>
          )}
        </Field>

        <fieldset>
          <legend className="text-[14px] font-medium text-brand-ink mb-2">Áp dụng cho gian hàng</legend>
          {shops.length === 0 ? (
            <p className="text-[14px] text-brand-muted">Chưa có gian hàng nào. Kết nối gian hàng trước khi tạo khuyến mãi.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {shops.map((shop) => {
                const checked = shopIds.includes(shop.id);
                return (
                  <label
                    key={shop.id}
                    className={`flex items-center gap-2 h-10 pl-1.5 pr-3.5 rounded-full border cursor-pointer text-[13px] font-medium ${
                      checked ? 'border-brand-ink bg-white text-brand-ink' : 'border-brand-line bg-white text-brand-muted'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={checked}
                      onChange={() => setShopIds((current) => (checked ? current.filter((idValue) => idValue !== shop.id) : [...current, shop.id]))}
                    />
                    <ChannelMark channel={shop.channel} size="sm" />
                    {shop.shopName}
                    {checked && <span className="material-symbols-outlined text-[17px]">check</span>}
                  </label>
                );
              })}
            </div>
          )}
          {show('shops') && <p className="mt-1.5 text-[13px] text-error">{show('shops')}</p>}
        </fieldset>
        <p className="sm:hidden text-[13px] text-brand-muted">{preview}</p>
      </div>
    </Modal>
  );
};
