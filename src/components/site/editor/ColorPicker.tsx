import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, Pipette, RotateCcw } from 'lucide-react';
import { BRAND_SWATCHES } from '../../../config/siteDefaults';
import { contrastRatio, formatColor, hsvaToRgba, paletteRows, parseColor, rgbaToHsva, toHex, type Hsva, type Rgba } from './colorMath';

const RECENT_KEY = 'site-editor:recent-colors';
const RECENT_LIMIT = 10;
const CHECKERBOARD =
  'conic-gradient(#E2D6C4 25%, #FFFFFF 0 50%, #E2D6C4 0 75%, #FFFFFF 0) 0 0 / 10px 10px';

interface EyeDropperResult {
  sRGBHex: string;
}

type EyeDropperConstructor = new () => { open: () => Promise<EyeDropperResult> };

function eyeDropper(): EyeDropperConstructor | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { EyeDropper?: EyeDropperConstructor }).EyeDropper ?? null;
}

function readRecent(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string' && parseColor(item) !== null).slice(0, RECENT_LIMIT) : [];
  } catch {
    return [];
  }
}

function writeRecent(colors: string[]): void {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(colors.slice(0, RECENT_LIMIT)));
  } catch {
    return;
  }
}

const PALETTE = paletteRows();

interface Contrast {
  against: Rgba;
  role: 'text' | 'background';
}

interface ColorPickerFieldProps {
  label: string;
  value: string | undefined;
  fallback?: Rgba | null;
  contrast?: Contrast | null;
  onChange: (value: string) => void;
  onReset: () => void;
}

const Swatch: React.FC<{ color: string; selected: boolean; title: string; onPick: (color: string) => void; size?: string }> = ({ color, selected, title, onPick, size = 'w-full aspect-square' }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    aria-pressed={selected}
    onClick={() => onPick(color)}
    className={`${size} rounded-full cursor-pointer transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink ${
      selected ? 'ring-2 ring-brand-ink ring-offset-2 ring-offset-white' : 'ring-1 ring-inset ring-black/10'
    }`}
    style={{ background: color }}
  />
);

function contrastVerdict(ratio: number): { label: string; className: string } {
  if (ratio >= 4.5) return { label: 'Dễ đọc', className: 'bg-success-container text-success' };
  if (ratio >= 3) return { label: 'Chỉ hợp chữ lớn', className: 'bg-warning-container text-warning' };
  return { label: 'Khó đọc', className: 'bg-error-container text-on-error-container' };
}

export const ColorPickerField: React.FC<ColorPickerFieldProps> = ({ label, value, fallback, contrast, onChange, onReset }) => {
  const id = useId();
  const parsedValue = useMemo(() => parseColor(value), [value]);
  const base = parsedValue ?? fallback ?? { r: 20, g: 20, b: 20, a: 1 };
  const [hsva, setHsva] = useState<Hsva>(() => rgbaToHsva(base));
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'custom' | 'palette'>('custom');
  const [hexDraft, setHexDraft] = useState(value ? toHex(base) : '');
  const [hovered, setHovered] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>(() => readRecent());
  const dragging = useRef(false);
  const frame = useRef<number | null>(null);
  const pending = useRef<string | null>(null);
  const hsvaRef = useRef(hsva);

  useEffect(() => {
    if (dragging.current) return;
    const next = parseColor(value) ?? fallback;
    if (!next) return;
    const nextHsva = rgbaToHsva(next);
    const merged = { ...nextHsva, h: nextHsva.s === 0 || nextHsva.v === 0 ? hsvaRef.current.h : nextHsva.h };
    hsvaRef.current = merged;
    setHsva(merged);
    setHexDraft(value ? toHex(next) : '');
  }, [value, fallback]);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const flush = () => {
    if (pending.current !== null) onChange(pending.current);
    pending.current = null;
    frame.current = null;
  };

  const emit = (next: Hsva, immediate = false) => {
    hsvaRef.current = next;
    setHsva(next);
    const rgba = hsvaToRgba(next);
    setHexDraft(toHex(rgba));
    pending.current = formatColor(rgba);
    if (immediate) {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      flush();
    } else if (frame.current === null) {
      frame.current = requestAnimationFrame(flush);
    }
  };

  const remember = (color: string) => {
    const normalized = formatColor(parseColor(color) ?? base);
    const next = [normalized, ...recent.filter((item) => item.toLowerCase() !== normalized.toLowerCase())].slice(0, RECENT_LIMIT);
    setRecent(next);
    writeRecent(next);
  };

  const pick = (color: string) => {
    const rgba = parseColor(color);
    if (!rgba) return;
    emit(rgbaToHsva({ ...rgba, a: rgba.a }), true);
    remember(color);
  };

  const commitDrag = () => {
    dragging.current = false;
    remember(formatColor(hsvaToRgba(hsvaRef.current)));
  };

  const fromSquare = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const s = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const v = Math.min(1, Math.max(0, 1 - (event.clientY - rect.top) / rect.height));
    emit({ ...hsvaRef.current, s, v });
  };

  const squareKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.1 : 0.01;
    const current = hsvaRef.current;
    const moves: Record<string, Partial<Hsva>> = {
      ArrowLeft: { s: Math.max(0, current.s - step) },
      ArrowRight: { s: Math.min(1, current.s + step) },
      ArrowUp: { v: Math.min(1, current.v + step) },
      ArrowDown: { v: Math.max(0, current.v - step) },
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    emit({ ...current, ...move }, true);
  };

  const pickFromScreen = async () => {
    const Ctor = eyeDropper();
    if (!Ctor) return;
    try {
      const result = await new Ctor().open();
      pick(result.sRGBHex);
    } catch {
      return;
    }
  };

  const rgba = hsvaToRgba(hsva);
  const pureHue = formatColor(hsvaToRgba({ h: hsva.h, s: 1, v: 1, a: 1 }));
  const solid = toHex(rgba);
  const displayColor = value ? formatColor(rgba) : undefined;
  const ratio = contrast && value ? (contrast.role === 'text' ? contrastRatio(rgba, contrast.against) : contrastRatio(contrast.against, rgba)) : null;
  const verdict = ratio !== null ? contrastVerdict(ratio) : null;
  const canPickScreen = eyeDropper() !== null;
  const selectedHex = value ? solid.toLowerCase() : '';

  return (
    <div
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-semibold text-brand-ink">
          {label}
        </label>
        {value && (
          <button type="button" onClick={onReset} className="inline-flex items-center gap-1 text-[12px] text-brand-muted hover:text-brand-ink cursor-pointer">
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Về mặc định
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-label={open ? 'Thu gọn bảng chọn màu' : 'Mở bảng chọn màu'}
          className="relative w-10 h-10 shrink-0 rounded-[10px] overflow-hidden ring-1 ring-inset ring-black/10 cursor-pointer"
          style={{ background: CHECKERBOARD }}
        >
          <span className="absolute inset-0" style={{ background: displayColor ?? 'transparent' }} />
          {!value && <span className="absolute inset-0 m-auto w-[140%] h-[2px] bg-brand-accent rotate-45 -translate-x-[15%]" aria-hidden="true" />}
        </button>
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-brand-muted">#</span>
          <input
            id={id}
            value={hexDraft.replace('#', '')}
            placeholder={fallback ? toHex(fallback).slice(1) : 'Mặc định'}
            title={value ? undefined : 'Đang dùng màu theo thiết kế. Gõ mã màu hoặc chọn màu để thay.'}
            maxLength={8}
            spellCheck={false}
            autoComplete="off"
            onChange={(event) => {
              const raw = event.target.value.replace(/[^0-9a-f]/gi, '').slice(0, 8);
              setHexDraft(`#${raw}`);
              if (raw.length === 6 || raw.length === 8) {
                const parsed = parseColor(`#${raw}`);
                if (parsed) emit(rgbaToHsva(parsed), true);
              }
            }}
            onBlur={() => {
              const parsed = parseColor(hexDraft);
              if (parsed) remember(formatColor(parsed));
              else setHexDraft(value ? toHex(rgba) : '');
            }}
            className={`w-full h-10 pl-6 pr-3 rounded-[10px] border border-brand-line bg-white text-[14px] font-medium uppercase tracking-wide text-brand-ink tabular-nums placeholder:font-normal placeholder:text-brand-muted/60 outline-none focus:border-brand-ink focus:shadow-[0_0_0_3px_rgba(20,20,20,0.08)]`}
          />
        </div>
        {canPickScreen && (
          <button
            type="button"
            onClick={pickFromScreen}
            title="Lấy màu bất kỳ trên màn hình"
            aria-label="Lấy màu trên màn hình"
            className="w-10 h-10 shrink-0 rounded-[10px] border border-brand-line bg-white flex items-center justify-center text-brand-ink hover:border-brand-ink cursor-pointer"
          >
            <Pipette className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          className={`h-10 shrink-0 pl-3 pr-2 rounded-[10px] border text-[13px] font-medium flex items-center gap-1 cursor-pointer transition-colors ${
            open ? 'border-brand-ink bg-brand-ink text-brand-paper' : 'border-brand-line bg-white text-brand-ink hover:border-brand-ink'
          }`}
        >
          Chọn màu
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2.5 grid grid-cols-10 gap-1.5" role="group" aria-label={`${label}: màu thương hiệu`}>
        {BRAND_SWATCHES.map((swatch) => (
          <Swatch key={swatch.value} color={swatch.value} title={`${swatch.label} ${swatch.value}`} selected={selectedHex === swatch.value.toLowerCase()} onPick={pick} />
        ))}
      </div>

      {!value && <p className="mt-2 text-[12px] text-brand-muted">Đang dùng màu theo thiết kế. Chọn một màu để thay.</p>}

      {verdict && ratio !== null && (
        <p className="mt-2.5 flex items-center gap-2 text-[12px] text-brand-muted">
          <span className={`inline-flex items-center h-6 px-2 rounded-full font-semibold ${verdict.className}`}>{verdict.label}</span>
          Tương phản {ratio.toFixed(1).replace('.', ',')}:1 so với {contrast?.role === 'text' ? 'màu nền' : 'màu chữ'} hiện tại
        </p>
      )}

      {open && (
        <div className="mt-3 rounded-[16px] border border-brand-line bg-white p-3 shadow-[0_12px_30px_-24px_rgba(20,20,20,0.5)]">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-[11px] bg-brand-sand" role="tablist" aria-label="Cách chọn màu">
            {(
              [
                { key: 'custom', label: 'Kéo để chọn' },
                { key: 'palette', label: 'Bảng màu' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={tab === item.key}
                onClick={() => setTab(item.key)}
                className={`h-8 rounded-[8px] text-[12px] font-semibold cursor-pointer ${tab === item.key ? 'bg-white text-brand-ink shadow-sm' : 'text-brand-muted hover:text-brand-ink'}`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'custom' ? (
            <div className="mt-3 flex flex-col gap-3">
              <div
                role="slider"
                tabIndex={0}
                aria-label="Độ đậm nhạt và độ tươi của màu"
                aria-valuetext={`Độ tươi ${Math.round(hsva.s * 100)}%, độ sáng ${Math.round(hsva.v * 100)}%`}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  dragging.current = true;
                  fromSquare(event);
                }}
                onPointerMove={(event) => dragging.current && fromSquare(event)}
                onPointerUp={commitDrag}
                onPointerCancel={commitDrag}
                onKeyDown={squareKey}
                className="relative h-40 w-full rounded-[12px] cursor-crosshair touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2"
                style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pureHue})` }}
              >
                <span
                  className="pointer-events-none absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-[3px] border-white shadow-[0_0_0_1px_rgba(0,0,0,0.25),0_2px_6px_rgba(0,0,0,0.35)]"
                  style={{ left: `${hsva.s * 100}%`, top: `${(1 - hsva.v) * 100}%`, background: solid }}
                />
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-1 flex flex-col gap-2.5">
                  <input
                    type="range"
                    min={0}
                    max={359}
                    value={Math.round(hsva.h)}
                    aria-label="Sắc màu"
                    onChange={(event) => emit({ ...hsvaRef.current, h: Number(event.target.value), s: hsvaRef.current.s === 0 ? 1 : hsvaRef.current.s, v: hsvaRef.current.v === 0 ? 1 : hsvaRef.current.v })}
                    onPointerUp={commitDrag}
                    className="cp-range"
                    style={{ background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)' }}
                  />
                  <div className="rounded-full" style={{ background: CHECKERBOARD }}>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(hsva.a * 100)}
                      aria-label="Độ trong suốt"
                      onChange={(event) => emit({ ...hsvaRef.current, a: Number(event.target.value) / 100 })}
                      onPointerUp={commitDrag}
                      className="cp-range"
                      style={{ background: `linear-gradient(to right, transparent, ${solid})` }}
                    />
                  </div>
                </div>
                <span className="relative w-11 h-11 shrink-0 rounded-full overflow-hidden ring-1 ring-inset ring-black/10" style={{ background: CHECKERBOARD }}>
                  <span className="absolute inset-0" style={{ background: formatColor(rgba) }} />
                </span>
              </div>
              <div className="grid grid-cols-[1fr_1fr_1fr_1.1fr] gap-1.5">
                {(['r', 'g', 'b'] as const).map((channel) => (
                  <label key={channel} className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-brand-muted text-center uppercase">{channel}</span>
                    <input
                      type="number"
                      min={0}
                      max={255}
                      value={Math.round(rgba[channel])}
                      onChange={(event) => {
                        const next = Math.min(255, Math.max(0, Number(event.target.value) || 0));
                        emit(rgbaToHsva({ ...rgba, [channel]: next }), true);
                      }}
                      className="h-9 w-full px-1 rounded-[9px] border border-brand-line text-center text-[13px] tabular-nums outline-none focus:border-brand-ink"
                    />
                  </label>
                ))}
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-brand-muted text-center">Đậm %</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={Math.round(hsva.a * 100)}
                    onChange={(event) => emit({ ...hsvaRef.current, a: Math.min(100, Math.max(0, Number(event.target.value) || 0)) / 100 }, true)}
                    className="h-9 w-full px-1 rounded-[9px] border border-brand-line text-center text-[13px] tabular-nums outline-none focus:border-brand-ink"
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="mt-3">
              <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${PALETTE[0].length}, minmax(0, 1fr))` }} role="group" aria-label="Bảng màu đầy đủ" onMouseLeave={() => setHovered(null)}>
                {PALETTE.flat().map((color) => (
                  <button
                    key={color}
                    type="button"
                    title={color}
                    aria-label={color}
                    onMouseEnter={() => setHovered(color)}
                    onFocus={() => setHovered(color)}
                    onClick={() => pick(color)}
                    className={`aspect-square rounded-[4px] cursor-pointer transition-transform hover:scale-125 hover:z-10 hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-ink ${
                      selectedHex === color.toLowerCase() ? 'ring-2 ring-brand-ink ring-offset-1 z-10' : ''
                    }`}
                    style={{ background: color }}
                  />
                ))}
              </div>
              <p className="mt-2.5 flex items-center gap-2 h-6 text-[12px] text-brand-muted">
                {hovered ? (
                  <>
                    <span className="w-4 h-4 rounded-full ring-1 ring-inset ring-black/10" style={{ background: hovered }} />
                    <span className="font-semibold text-brand-ink tabular-nums">{hovered}</span>
                    Bấm để dùng màu này
                  </>
                ) : (
                  'Rê chuột lên ô màu để xem mã, bấm để chọn'
                )}
              </p>
            </div>
          )}

          {recent.length > 0 && (
            <div className="mt-3 pt-3 border-t border-brand-line">
              <p className="mb-2 text-[12px] font-semibold text-brand-muted">Dùng gần đây</p>
              <div className="grid grid-cols-10 gap-1.5">
                {recent.map((color) => (
                  <Swatch key={color} color={color} title={color} selected={displayColor?.toLowerCase() === color.toLowerCase()} onPick={pick} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
