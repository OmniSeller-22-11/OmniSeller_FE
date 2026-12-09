import React, { useId, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AnimatedNumber } from './AnimatedNumber';
import { formatVnd } from '../../utils/format';
import { slotNumber, slotString, useSlot } from '../../hooks/useSlot';
import { ELink } from '../site/Editable';

interface CalculatorState {
  price: number;
  cost: number;
  platformFee: number;
  adsFee: number;
  handling: number;
  targetMargin: number;
}

const DEFAULTS: CalculatorState = {
  price: 420000,
  cost: 220000,
  platformFee: 20,
  adsFee: 12,
  handling: 27800,
  targetMargin: 20,
};

const formatPercent = (value: number) => `${value.toFixed(1).replace('.', ',')}%`;

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}

const SliderField: React.FC<SliderFieldProps> = ({ label, value, min, max, step, display, onChange }) => {
  const id = useId();
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[14px] text-brand-ink">{label}</label>
        <output htmlFor={id} className="text-[15px] font-semibold tabular-nums text-brand-ink">{display}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2.5 w-full h-2 rounded-full appearance-none cursor-pointer accent-brand-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink"
        style={{ background: `linear-gradient(to right, var(--color-brand-accent) ${fill}%, var(--color-brand-sand) ${fill}%)` }}
      />
    </div>
  );
};

const CALC_META = {
  label: 'Ví dụ mặc định của máy tính lãi',
  kind: 'fields' as const,
  fields: [
    { key: 'exampleName', label: 'Tên sản phẩm ví dụ', type: 'text' as const },
    { key: 'price', label: 'Giá bán (₫)', type: 'number' as const, min: 0 },
    { key: 'cost', label: 'Giá vốn (₫)', type: 'number' as const, min: 0 },
    { key: 'platformFee', label: 'Phí sàn và thanh toán (%)', type: 'number' as const, min: 0, max: 35 },
    { key: 'adsFee', label: 'Chi phí quảng cáo (%)', type: 'number' as const, min: 0, max: 40 },
    { key: 'handling', label: 'Đóng gói và vận hành (₫)', type: 'number' as const, min: 0 },
    { key: 'targetMargin', label: 'Mức lãi mong muốn (%)', type: 'number' as const, min: 0, max: 45 },
  ],
};

export const ProfitCalculator: React.FC = () => {
  const slot = useSlot('calc.defaults', CALC_META, { data: { exampleName: 'Máy xay mini', ...DEFAULTS } });
  const exampleName = slotString(slot.data, 'exampleName', 'Máy xay mini');
  const initial: CalculatorState = {
    price: slotNumber(slot.data, 'price', DEFAULTS.price),
    cost: slotNumber(slot.data, 'cost', DEFAULTS.cost),
    platformFee: slotNumber(slot.data, 'platformFee', DEFAULTS.platformFee),
    adsFee: slotNumber(slot.data, 'adsFee', DEFAULTS.adsFee),
    handling: slotNumber(slot.data, 'handling', DEFAULTS.handling),
    targetMargin: slotNumber(slot.data, 'targetMargin', DEFAULTS.targetMargin),
  };
  return (
    <div {...slot.bind}>
      <CalculatorBody key={JSON.stringify(initial)} initial={initial} exampleName={exampleName} />
    </div>
  );
};

const CalculatorBody: React.FC<{ initial: CalculatorState; exampleName: string }> = ({ initial, exampleName }) => {
  const [state, setState] = useState<CalculatorState>(initial);
  const reduceMotion = useReducedMotion();

  const update = (key: keyof CalculatorState) => (value: number) => setState((current) => ({ ...current, [key]: value }));

  const result = useMemo(() => {
    const platform = (state.price * state.platformFee) / 100;
    const ads = (state.price * state.adsFee) / 100;
    const profit = state.price - state.cost - platform - ads - state.handling;
    const margin = state.price > 0 ? (profit / state.price) * 100 : 0;
    const denominator = 1 - (state.platformFee + state.adsFee + state.targetMargin) / 100;
    const suggested = denominator > 0 ? Math.ceil((state.cost + state.handling) / denominator / 1000) * 1000 : null;
    const parts = [
      { label: 'Giá vốn', value: state.cost, className: 'bg-brand-ink' },
      { label: 'Phí sàn', value: platform, className: 'bg-brand-kraft' },
      { label: 'Quảng cáo', value: ads, className: 'bg-[#8C7A68]' },
      { label: 'Vận hành', value: state.handling, className: 'bg-brand-line' },
    ];
    return { profit, margin, suggested, parts };
  }, [state]);

  const isLoss = result.profit < 0;
  const barTotal = Math.max(state.price, result.parts.reduce((sum, part) => sum + part.value, 0));

  return (
    <div className="rounded-[28px] bg-white border border-brand-line shadow-[0_40px_80px_-50px_rgba(20,20,20,0.5)] overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className="p-6 sm:p-8 flex flex-col gap-6">
          <SliderField label="Giá bán" value={state.price} min={50000} max={2000000} step={1000} display={formatVnd(state.price)} onChange={update('price')} />
          <SliderField label="Giá vốn" value={state.cost} min={10000} max={1500000} step={1000} display={formatVnd(state.cost)} onChange={update('cost')} />
          <SliderField label="Phí sàn và thanh toán" value={state.platformFee} min={0} max={35} step={0.5} display={`${state.platformFee}%`} onChange={update('platformFee')} />
          <SliderField label="Chi phí quảng cáo" value={state.adsFee} min={0} max={40} step={0.5} display={`${state.adsFee}%`} onChange={update('adsFee')} />
          <SliderField label="Đóng gói và vận hành" value={state.handling} min={0} max={150000} step={500} display={formatVnd(state.handling)} onChange={update('handling')} />
          <button
            type="button"
            onClick={() => setState(initial)}
            className="self-start text-[13px] font-medium text-brand-muted underline underline-offset-4 decoration-brand-line hover:text-brand-ink hover:decoration-brand-ink cursor-pointer"
          >
            Đặt lại ví dụ {exampleName}
          </button>
        </div>

        <div className={`p-6 sm:p-8 flex flex-col transition-colors duration-500 ${isLoss ? 'bg-[#FBEDEB]' : 'bg-brand-paper'}`}>
          <p className="text-[14px] text-brand-muted">Lãi thật mỗi đơn</p>
          <p className={`mt-1 font-display font-extrabold text-[44px] sm:text-[52px] leading-none tabular-nums tracking-tight ${isLoss ? 'text-brand-accent' : 'text-brand-ink'}`}>
            <AnimatedNumber value={result.profit} from={result.profit} format={formatVnd} duration={0.45} />
          </p>
          <p className="mt-2 text-[14px] text-brand-muted">
            Tỷ suất lãi <span className={`font-semibold tabular-nums ${isLoss ? 'text-brand-accent' : 'text-brand-ink'}`}>{formatPercent(result.margin)}</span> trên giá bán
          </p>

          <div className="mt-6 flex h-4 w-full overflow-hidden rounded-full bg-brand-sand" role="img" aria-label={`Cơ cấu giá bán ${formatVnd(state.price)}`}>
            {result.parts.map((part) => (
              <motion.span
                key={part.label}
                className={`${part.className} h-full`}
                animate={{ width: `${(part.value / barTotal) * 100}%` }}
                transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 32 }}
              />
            ))}
            <motion.span
              className="bg-brand-accent h-full"
              animate={{ width: `${(Math.max(0, result.profit) / barTotal) * 100}%` }}
              transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 32 }}
            />
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px] text-brand-muted">
            {result.parts.map((part) => (
              <li key={part.label} className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${part.className}`} aria-hidden="true" />
                {part.label}
              </li>
            ))}
            <li className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-brand-accent" aria-hidden="true" />
              Lãi
            </li>
          </ul>

          <AnimatePresence initial={false} mode="wait">
            {isLoss && (
              <motion.p
                key="loss"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                role="status"
                className="mt-4 text-[14px] font-medium text-brand-accent"
              >
                Bán giá này đang lỗ {formatVnd(-result.profit)} mỗi đơn.
              </motion.p>
            )}
          </AnimatePresence>

          <div className="mt-auto pt-6">
            <div className="rounded-[18px] border border-brand-line bg-white p-4">
              <SliderField
                label="Muốn lãi"
                value={state.targetMargin}
                min={0}
                max={45}
                step={1}
                display={`${state.targetMargin}%`}
                onChange={update('targetMargin')}
              />
              {result.suggested !== null ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[14px] text-brand-muted">
                    Giá nên bán <span className="block font-display font-extrabold text-[24px] text-brand-ink tabular-nums">{formatVnd(result.suggested)}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => result.suggested !== null && update('price')(Math.min(2000000, result.suggested))}
                    disabled={result.suggested === state.price}
                    className="h-10 px-4 rounded-full bg-brand-ink text-brand-paper text-[13px] font-semibold hover:bg-black transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
                  >
                    {result.suggested === state.price ? 'Đang dùng giá này' : 'Dùng giá này'}
                  </button>
                </div>
              ) : (
                <p className="mt-4 text-[13px] leading-[1.5] text-brand-accent">
                  Phí sàn, quảng cáo và mức lãi mong muốn đã vượt 100% giá bán. Giảm bớt một trong ba mục để có giá gợi ý.
                </p>
              )}
            </div>
            <ELink
              slot="calc.cta"
              label="Nút dưới máy tính lãi"
              text="Tính cho cả cửa hàng"
              href="/register"
              className="mt-4 inline-flex w-full items-center justify-center h-12 rounded-full bg-brand-accent text-white font-semibold text-[15px] hover:bg-brand-accent-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
