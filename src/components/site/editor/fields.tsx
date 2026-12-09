import React, { useEffect, useId, useRef, useState } from 'react';
import { ImagePlus, Loader2, RotateCcw } from 'lucide-react';
import { ColorPickerField } from './ColorPicker';
import type { Rgba } from './colorMath';
import { isSafeHref, safeColor } from '../../../services/siteContent';
import type { FieldOption } from '../../../types/site';

export const inputClass =
  'w-full h-10 px-3 rounded-[10px] border border-brand-line bg-white text-[14px] text-brand-ink outline-none focus:border-brand-ink focus:shadow-[0_0_0_3px_rgba(20,20,20,0.08)]';

export const textareaClass =
  'w-full px-3 py-2.5 rounded-[10px] border border-brand-line bg-white text-[14px] leading-[1.55] text-brand-ink outline-none resize-y focus:border-brand-ink focus:shadow-[0_0_0_3px_rgba(20,20,20,0.08)]';

export const smallButtonClass =
  'inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-[10px] border border-brand-line bg-white text-[13px] font-medium text-brand-ink hover:border-brand-ink transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default focus-visible:outline-2 focus-visible:outline-brand-ink';

interface FieldShellProps {
  label: string;
  help?: string;
  error?: string;
  htmlFor?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export const FieldShell: React.FC<FieldShellProps> = ({ label, help, error, htmlFor, action, children }) => (
  <div>
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-brand-ink">{label}</label>
      {action}
    </div>
    {children}
    {error ? (
      <p className="mt-1.5 text-[12px] text-brand-accent">{error}</p>
    ) : help ? (
      <p className="mt-1.5 text-[12px] leading-[1.5] text-brand-muted">{help}</p>
    ) : null}
  </div>
);

export const ResetButton: React.FC<{ onClick: () => void; label?: string }> = ({ onClick, label = 'Mặc định' }) => (
  <button type="button" onClick={onClick} className="inline-flex items-center gap-1 text-[12px] text-brand-muted hover:text-brand-ink cursor-pointer">
    <RotateCcw className="w-3 h-3" aria-hidden="true" />
    {label}
  </button>
);

export interface TextToken {
  token: string;
  label: string;
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  help?: string;
  placeholder?: string;
  tokens?: TextToken[];
  preview?: string;
  maxLength?: number;
}

export const TextField: React.FC<TextFieldProps> = ({ label, value, onChange, multiline, help, placeholder, tokens, preview, maxLength }) => {
  const id = useId();
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const insert = (token: string) => {
    const element = ref.current;
    const start = element?.selectionStart ?? value.length;
    const end = element?.selectionEnd ?? value.length;
    const next = `${value.slice(0, start)}${token}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      if (!element) return;
      element.focus();
      element.setSelectionRange(start + token.length, start + token.length);
    });
  };
  const showPreview = preview !== undefined && preview !== value && value.includes('{');
  return (
    <FieldShell
      label={label}
      help={tokens ? undefined : help}
      htmlFor={id}
      action={maxLength ? <span className={`text-[11px] tabular-nums ${value.length > maxLength ? 'text-brand-accent font-semibold' : 'text-brand-muted'}`}>{value.length}/{maxLength}</span> : undefined}
    >
      {multiline ? (
        <textarea ref={ref} id={id} rows={4} className={textareaClass} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input ref={ref} id={id} className={inputClass} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      )}
      {tokens && tokens.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[12px] text-brand-muted">Chèn:</span>
          {tokens.map((item) => (
            <button
              key={item.token}
              type="button"
              onClick={() => insert(item.token)}
              title={`Chèn ${item.token}`}
              className="h-7 px-2.5 rounded-full border border-dashed border-brand-kraft bg-brand-sand/50 text-[12px] font-medium whitespace-nowrap text-brand-ink hover:border-brand-ink hover:bg-white cursor-pointer"
            >
              + {item.label}
            </button>
          ))}
        </div>
      )}
      {showPreview && (
        <p className="mt-2 rounded-[10px] bg-brand-sand/60 px-3 py-2 text-[12px] leading-[1.5] text-brand-ink">
          <span className="text-brand-muted">Khách sẽ thấy: </span>
          {preview}
        </p>
      )}
    </FieldShell>
  );
};

interface NumberFieldProps {
  label: string;
  value: number | '';
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  help?: string;
}

export const NumberField: React.FC<NumberFieldProps> = ({ label, value, onChange, min, max, help }) => {
  const id = useId();
  return (
    <FieldShell label={label} help={help} htmlFor={id}>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        className={`${inputClass} tabular-nums`}
        value={value}
        min={min}
        max={max}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (event.target.value !== '' && Number.isFinite(next)) onChange(next);
        }}
      />
    </FieldShell>
  );
};

export function toLocalInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

interface DateTimeFieldProps {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  help?: string;
  error?: string;
}

export const DateTimeField: React.FC<DateTimeFieldProps> = ({ label, value, onChange, help, error }) => {
  const id = useId();
  return (
    <FieldShell label={label} help={help} error={error} htmlFor={id}>
      <input
        id={id}
        type="datetime-local"
        className={inputClass}
        value={toLocalInput(value)}
        onChange={(event) => {
          const iso = fromLocalInput(event.target.value);
          if (iso) onChange(iso);
        }}
      />
    </FieldShell>
  );
};

interface SelectFieldProps {
  label: string;
  value: string;
  options: FieldOption[];
  onChange: (value: string) => void;
  help?: string;
}

export const SelectField: React.FC<SelectFieldProps> = ({ label, value, options, onChange, help }) => {
  const id = useId();
  return (
    <FieldShell label={label} help={help} htmlFor={id}>
      <select id={id} className={`${inputClass} cursor-pointer`} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </FieldShell>
  );
};

interface ToggleFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  help?: string;
}

export const ToggleField: React.FC<ToggleFieldProps> = ({ label, checked, onChange, help }) => (
  <div>
    <label className="flex items-center justify-between gap-3 cursor-pointer">
      <span className="text-[13px] font-semibold text-brand-ink">{label}</span>
      <span className="relative inline-flex">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(event) => onChange(event.target.checked)} />
        <span className="w-10 h-6 rounded-full bg-brand-line transition-colors peer-checked:bg-brand-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-ink" />
        <span className="absolute left-1 top-1 w-4 h-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
      </span>
    </label>
    {help && <p className="mt-1.5 text-[12px] leading-[1.5] text-brand-muted">{help}</p>}
  </div>
);

interface UrlFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  help?: string;
}

export const UrlField: React.FC<UrlFieldProps> = ({ label, value, onChange, help }) => {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const [touched, setTouched] = useState(false);
  useEffect(() => setDraft(value), [value]);
  const isValid = !touched || draft.trim() === '' || isSafeHref(draft);
  return (
    <FieldShell
      label={label}
      htmlFor={id}
      error={isValid ? undefined : 'Đường dẫn phải bắt đầu bằng https://, /, #, tel: hoặc mailto:'}
      help={help ?? 'Ví dụ: /register, #bang-gia, https://m.me/2211creativespace, tel:0327590979'}
    >
      <input
        id={id}
        className={`${inputClass} ${isValid ? '' : 'border-brand-accent'}`}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setTouched(false);
          if (event.target.value.trim() === '' || isSafeHref(event.target.value)) onChange(event.target.value.trim());
        }}
        onBlur={() => setTouched(true)}
      />
    </FieldShell>
  );
};

interface ColorFieldProps {
  label: string;
  value: string | undefined;
  onChange: (value: string) => void;
  onReset: () => void;
  fallback?: Rgba | null;
  contrast?: { against: Rgba; role: 'text' | 'background' } | null;
}

export const ColorField: React.FC<ColorFieldProps> = ({ label, value, onChange, onReset, fallback, contrast }) => (
  <ColorPickerField label={label} value={safeColor(value)} onChange={onChange} onReset={onReset} fallback={fallback} contrast={contrast} />
);

interface SegmentedFieldProps<T extends string> {
  label: string;
  value: T | '';
  options: { value: T | ''; label: string }[];
  onChange: (value: T | '') => void;
}

export function SegmentedField<T extends string>({ label, value, options, onChange }: SegmentedFieldProps<T>) {
  return (
    <FieldShell label={label}>
      <div className="grid gap-1 p-1 rounded-[12px] bg-brand-sand" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value || 'default'}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            onClick={() => onChange(option.value)}
            className={`h-8 rounded-[9px] text-[12px] font-medium cursor-pointer transition-colors ${
              value === option.value ? 'bg-white text-brand-ink shadow-sm' : 'text-brand-muted hover:text-brand-ink'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </FieldShell>
  );
}

interface ImageFieldProps {
  label: string;
  value: string;
  previewSrc: string | undefined;
  onChange: (value: string) => void;
  onUpload: (file: File) => Promise<string | null>;
}

export const ImageField: React.FC<ImageFieldProps> = ({ label, value, previewSrc, onChange, onUpload }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setIsUploading(true);
    const url = await onUpload(file);
    setIsUploading(false);
    if (url) onChange(url);
  };
  return (
    <FieldShell label={label} help="PNG, JPG, WEBP hoặc GIF. Ảnh lớn sẽ được thu nhỏ còn tối đa 1920px trước khi tải lên.">
      {previewSrc ? (
        <img src={previewSrc} alt="" className="mb-2 w-full max-h-40 object-contain rounded-[10px] border border-brand-line bg-brand-sand/50" />
      ) : (
        <div className="mb-2 flex h-24 items-center justify-center rounded-[10px] border border-dashed border-brand-kraft bg-brand-sand/40 text-[12px] text-brand-muted">
          Chưa có ảnh
        </div>
      )}
      <div className="flex gap-2">
        <button type="button" className={smallButtonClass} onClick={() => inputRef.current?.click()} disabled={isUploading}>
          {isUploading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="w-4 h-4" aria-hidden="true" />}
          {isUploading ? 'Đang tải lên' : 'Tải ảnh lên'}
        </button>
        {value && (
          <button type="button" className={smallButtonClass} onClick={() => onChange('')}>
            Bỏ ảnh
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          handleFile(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <input
        className={`${inputClass} mt-2`}
        placeholder="Hoặc dán link ảnh https://..."
        value={value}
        onChange={(event) => onChange(event.target.value.trim())}
        aria-label={`${label}: link ảnh`}
      />
    </FieldShell>
  );
};
