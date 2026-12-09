import React, { useEffect, useId, useState } from 'react';
import { ExternalLink, Link2 } from 'lucide-react';
import { inputClass } from './fields';

export interface LinkChoice {
  value: string;
  label: string;
}

type LinkKind = 'default' | 'page' | 'section' | 'contact' | 'phone' | 'email' | 'external';

const PAGE_CHOICES: LinkChoice[] = [
  { value: '/register', label: 'Trang đăng ký tài khoản' },
  { value: '/login', label: 'Trang đăng nhập' },
  { value: '/overview', label: 'Bảng điều khiển (sau đăng nhập)' },
  { value: '/', label: 'Trang chủ' },
];

const SECTION_CHOICES: LinkChoice[] = [
  { value: '#noi-dung', label: 'Đầu trang' },
  { value: '#giai-phap', label: 'Phần Giải pháp' },
  { value: '#tinh-lai', label: 'Phần Tính lãi' },
  { value: '#bang-gia', label: 'Phần Bảng giá' },
  { value: '#tet', label: 'Phần chiến dịch đang chạy' },
  { value: '#ve-2211', label: 'Phần Về 22.11' },
];

const KIND_OPTIONS: Array<{ value: LinkKind; label: string }> = [
  { value: 'default', label: 'Theo thiết kế ban đầu' },
  { value: 'page', label: 'Một trang trong website' },
  { value: 'section', label: 'Cuộn tới một phần trên trang chủ' },
  { value: 'contact', label: 'Kênh liên hệ của 22.11' },
  { value: 'phone', label: 'Gọi điện thoại' },
  { value: 'email', label: 'Gửi email' },
  { value: 'external', label: 'Link bên ngoài (https://...)' },
];

const CUSTOM = '__custom__';

function detectKind(value: string, contactChoices: LinkChoice[]): LinkKind {
  const trimmed = value.trim();
  if (!trimmed) return 'default';
  if (contactChoices.some((choice) => choice.value === trimmed)) return 'contact';
  if (trimmed.startsWith('#')) return 'section';
  if (trimmed.startsWith('/')) return 'page';
  if (/^tel:/i.test(trimmed)) return 'phone';
  if (/^mailto:/i.test(trimmed)) return 'email';
  return 'external';
}

function describe(kind: LinkKind, value: string, contactChoices: LinkChoice[]): string {
  if (kind === 'default') return 'Dùng đường dẫn có sẵn trong thiết kế';
  if (kind === 'page') return `Mở ${PAGE_CHOICES.find((choice) => choice.value === value)?.label.toLowerCase() ?? `trang ${value}`}`;
  if (kind === 'section') return `Cuộn tới ${SECTION_CHOICES.find((choice) => choice.value === value)?.label.toLowerCase() ?? value}`;
  if (kind === 'contact') return `Mở ${contactChoices.find((choice) => choice.value === value)?.label ?? 'kênh liên hệ'}`;
  if (kind === 'phone') return `Gọi số ${value.replace(/^tel:/i, '')}`;
  if (kind === 'email') return `Soạn email tới ${value.replace(/^mailto:/i, '')}`;
  return `Mở ${value} trong tab mới`;
}

interface LinkFieldProps {
  label: string;
  value: string;
  contactChoices: LinkChoice[];
  defaultPhone?: string;
  onChange: (value: string) => void;
}

export const LinkField: React.FC<LinkFieldProps> = ({ label, value, contactChoices, defaultPhone, onChange }) => {
  const id = useId();
  const [kind, setKind] = useState<LinkKind>(() => detectKind(value, contactChoices));
  const [draft, setDraft] = useState(value);
  const [touched, setTouched] = useState(false);

  const choicesRef = React.useRef(contactChoices);
  choicesRef.current = contactChoices;

  useEffect(() => {
    setDraft(value);
    if (value) setKind(detectKind(value, choicesRef.current));
  }, [value]);

  const changeKind = (next: LinkKind) => {
    setKind(next);
    setTouched(false);
    if (next === 'default') onChange('');
    else if (next === 'page') onChange(PAGE_CHOICES[0].value);
    else if (next === 'section') onChange('#bang-gia');
    else if (next === 'contact' && contactChoices[0]) onChange(contactChoices[0].value);
    else if (next === 'phone' && defaultPhone) onChange(`tel:${defaultPhone.replace(/[^\d+]/g, '')}`);
    else setDraft('');
  };

  const pageIsPreset = PAGE_CHOICES.some((choice) => choice.value === value);
  const [customPage, setCustomPage] = useState(kind === 'page' && !pageIsPreset);
  const externalError = kind === 'external' && touched && draft.trim() !== '' && !/^https?:\/\/[^\s.]+\.[^\s]{2,}/i.test(draft.trim()) ? 'Link cần bắt đầu bằng https:// và có tên miền, ví dụ https://shopee.vn/2211' : null;
  const emailError = kind === 'email' && touched && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.replace(/^mailto:/i, '')) ? 'Email chưa đúng định dạng.' : null;
  const phoneError = kind === 'phone' && touched && draft.replace(/^tel:/i, '').replace(/[^\d]/g, '').length < 8 ? 'Số điện thoại cần ít nhất 8 chữ số.' : null;
  const canPreview = value && (kind === 'page' || kind === 'external' || kind === 'contact');

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-brand-ink">
        {label}
      </label>
      <select id={id} value={kind} onChange={(event) => changeKind(event.target.value as LinkKind)} className={`${inputClass} cursor-pointer`}>
        {KIND_OPTIONS.filter((option) => option.value !== 'contact' || contactChoices.length > 0).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {kind === 'page' && (
        <div className="mt-2 flex flex-col gap-2">
          <select
            aria-label="Chọn trang"
            value={customPage ? CUSTOM : value}
            onChange={(event) => {
              if (event.target.value === CUSTOM) {
                setCustomPage(true);
                setDraft(value.startsWith('/') ? value : '/');
                return;
              }
              setCustomPage(false);
              onChange(event.target.value);
            }}
            className={`${inputClass} cursor-pointer`}
          >
            {PAGE_CHOICES.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            ))}
            <option value={CUSTOM}>Đường dẫn khác...</option>
          </select>
          {customPage && (
            <input
              aria-label="Đường dẫn trang"
              value={draft}
              placeholder="/ten-trang"
              onChange={(event) => {
                const next = `/${event.target.value.replace(/^\/+/, '').replace(/\s/g, '-')}`;
                setDraft(next);
                onChange(next);
              }}
              className={inputClass}
            />
          )}
        </div>
      )}

      {kind === 'section' && (
        <select aria-label="Chọn phần trên trang chủ" value={value || '#bang-gia'} onChange={(event) => onChange(event.target.value)} className={`${inputClass} mt-2 cursor-pointer`}>
          {SECTION_CHOICES.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
          {value && !SECTION_CHOICES.some((choice) => choice.value === value) && <option value={value}>{value}</option>}
        </select>
      )}

      {kind === 'contact' && (
        <select aria-label="Chọn kênh liên hệ" value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClass} mt-2 cursor-pointer`}>
          {contactChoices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </select>
      )}

      {kind === 'phone' && (
        <input
          aria-label="Số điện thoại"
          inputMode="tel"
          value={draft.replace(/^tel:/i, '')}
          placeholder="0327 590 979"
          onChange={(event) => {
            const digits = event.target.value.replace(/[^\d+\s]/g, '');
            setDraft(`tel:${digits}`);
            if (digits.replace(/[^\d]/g, '').length >= 8) onChange(`tel:${digits.replace(/\s/g, '')}`);
          }}
          onBlur={() => setTouched(true)}
          className={`${inputClass} mt-2 ${phoneError ? 'border-brand-accent' : ''}`}
        />
      )}

      {kind === 'email' && (
        <input
          aria-label="Địa chỉ email"
          type="email"
          value={draft.replace(/^mailto:/i, '')}
          placeholder="hello@2211creative.vn"
          onChange={(event) => {
            const email = event.target.value.trim();
            setDraft(`mailto:${email}`);
            if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) onChange(`mailto:${email}`);
          }}
          onBlur={() => setTouched(true)}
          className={`${inputClass} mt-2 ${emailError ? 'border-brand-accent' : ''}`}
        />
      )}

      {kind === 'external' && (
        <input
          aria-label="Link bên ngoài"
          type="url"
          value={draft}
          placeholder="https://"
          onChange={(event) => {
            const next = event.target.value.trim();
            setDraft(next);
            if (/^https?:\/\/[^\s.]+\.[^\s]{2,}/i.test(next)) onChange(next);
          }}
          onBlur={() => {
            setTouched(true);
            if (draft && !/^https?:\/\//i.test(draft)) {
              const fixed = `https://${draft}`;
              setDraft(fixed);
              if (/^https:\/\/[^\s.]+\.[^\s]{2,}/i.test(fixed)) onChange(fixed);
            }
          }}
          className={`${inputClass} mt-2 ${externalError ? 'border-brand-accent' : ''}`}
        />
      )}

      {externalError || emailError || phoneError ? (
        <p className="mt-1.5 text-[12px] text-brand-accent">{externalError ?? emailError ?? phoneError}</p>
      ) : (
        <div className="mt-2 flex items-center gap-2 rounded-[10px] bg-brand-sand/60 px-3 py-2 text-[12px] text-brand-ink">
          <Link2 className="w-3.5 h-3.5 shrink-0 text-brand-muted" aria-hidden="true" />
          <span className="flex-1 min-w-0 truncate">{describe(kind, value, contactChoices)}</span>
          {canPreview && (
            <a href={value} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:underline shrink-0">
              Mở thử
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          )}
        </div>
      )}
    </div>
  );
};
