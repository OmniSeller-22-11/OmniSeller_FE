import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, CornerLeftUp, PanelLeft, PanelRight, Plus, Trash2, X } from 'lucide-react';
import { useSiteEditor, useSiteRender } from '../../../contexts/SiteContentContext';
import { fillPlaceholders, resolveImageSrc } from '../../../services/siteContent';
import { CONTACT_DEFAULTS, phoneHref } from '../../../config/sharedSlots';
import { LinkField, type LinkChoice } from './LinkField';
import { parseColor, type Rgba } from './colorMath';
import type { FieldDef, SlotFieldValue, SlotOverride, SlotRecord, SlotStyle, SlotStyleKey } from '../../../types/site';
import {
  ColorField,
  DateTimeField,
  FieldShell,
  ImageField,
  NumberField,
  ResetButton,
  SegmentedField,
  SelectField,
  TextField,
  ToggleField,
  UrlField,
  inputClass,
  smallButtonClass,
  type TextToken,
} from './fields';

const TOKENS: TextToken[] = [
  { token: '{ngay}', label: 'Số ngày còn lại' },
  { token: '{su_kien}', label: 'Tên sự kiện' },
  { token: '{nam}', label: 'Năm nay' },
];

const SIZE_PRESETS = [
  { value: 12, label: 'Rất nhỏ' },
  { value: 14, label: 'Nhỏ' },
  { value: 16, label: 'Vừa' },
  { value: 18, label: 'Lớn' },
  { value: 24, label: 'Tiêu đề nhỏ' },
  { value: 32, label: 'Tiêu đề' },
  { value: 48, label: 'Tiêu đề lớn' },
  { value: 64, label: 'Rất lớn' },
  { value: 88, label: 'Khổng lồ' },
];

const COLLAPSED_KEY = 'site-editor:collapsed-sections';
const DOCK_KEY = 'site-editor:dock';

type Dock = 'left' | 'right';

function readCollapsed(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(COLLAPSED_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function writeCollapsed(value: string[]): void {
  try {
    window.localStorage.setItem(COLLAPSED_KEY, JSON.stringify(value));
  } catch {
    return;
  }
}

function readDock(): Dock | null {
  try {
    const value = window.localStorage.getItem(DOCK_KEY);
    return value === 'left' || value === 'right' ? value : null;
  } catch {
    return null;
  }
}

function writeDock(value: Dock): void {
  try {
    window.localStorage.setItem(DOCK_KEY, value);
  } catch {
    return;
  }
}

function slotElement(key: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-slot="${CSS.escape(key)}"]`);
}

function opaqueBackground(element: HTMLElement | null): Rgba | null {
  let current: HTMLElement | null = element;
  while (current) {
    const parsed = parseColor(getComputedStyle(current).backgroundColor);
    if (parsed && parsed.a > 0.05) return parsed;
    current = current.parentElement;
  }
  return { r: 248, g: 243, b: 235, a: 1 };
}

function readSlotColors(key: string): { text: Rgba | null; background: Rgba | null } {
  const element = slotElement(key);
  if (!element) return { text: null, background: null };
  return { text: parseColor(getComputedStyle(element).color), background: opaqueBackground(element) };
}

const WEIGHT_OPTIONS = [
  { value: '', label: 'Mặc định' },
  { value: '400', label: 'Thường' },
  { value: '500', label: 'Vừa' },
  { value: '600', label: 'Đậm vừa' },
  { value: '700', label: 'Đậm' },
  { value: '800', label: 'Rất đậm' },
];

interface FieldEditorProps {
  field: FieldDef;
  value: SlotFieldValue | undefined;
  onChange: (value: SlotFieldValue) => void;
  onUpload: (file: File) => Promise<string | null>;
  apiBaseUrl: string;
  contactChoices?: LinkChoice[];
}

const FieldEditor: React.FC<FieldEditorProps> = ({ field, value, onChange, onUpload, apiBaseUrl, contactChoices }) => {
  const stringValue = typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';
  switch (field.type) {
    case 'textarea':
      return <TextField label={field.label} value={stringValue} onChange={onChange} multiline help={field.help} />;
    case 'number':
      return (
        <NumberField
          label={field.label}
          value={typeof value === 'number' ? value : stringValue === '' ? '' : Number(stringValue)}
          onChange={onChange}
          min={field.min}
          max={field.max}
          help={field.help}
        />
      );
    case 'datetime':
      return <DateTimeField label={field.label} value={stringValue} onChange={onChange} help={field.help} />;
    case 'select':
      return <SelectField label={field.label} value={stringValue} options={field.options ?? []} onChange={onChange} help={field.help} />;
    case 'toggle':
      return <ToggleField label={field.label} checked={value === true || value === 'true'} onChange={onChange} help={field.help} />;
    case 'url':
      if (field.key === 'href' && contactChoices) {
        return <LinkField label={field.label} value={stringValue} contactChoices={contactChoices} onChange={onChange} />;
      }
      return <UrlField label={field.label} value={stringValue} onChange={onChange} help={field.help} />;
    case 'image':
      return (
        <ImageField
          label={field.label}
          value={stringValue}
          previewSrc={resolveImageSrc(stringValue, apiBaseUrl)}
          onChange={onChange}
          onUpload={onUpload}
        />
      );
    case 'color':
      return <ColorField label={field.label} value={stringValue || undefined} onChange={onChange} onReset={() => onChange('')} />;
    default:
      return <TextField label={field.label} value={stringValue} onChange={onChange} help={field.help} />;
  }
};

function itemTitle(item: SlotRecord, fields: FieldDef[], index: number, itemLabel: string): string {
  const first = fields.find((field) => field.type === 'text' || field.type === 'textarea');
  const value = first ? item[first.key] : undefined;
  return typeof value === 'string' && value.trim() ? value : `${itemLabel} ${index + 1}`;
}

function emptyItem(fields: FieldDef[]): SlotRecord {
  return fields.reduce<SlotRecord>((item, field) => {
    if (field.type === 'number') item[field.key] = 0;
    else if (field.type === 'toggle') item[field.key] = false;
    else if (field.type === 'select') item[field.key] = field.options?.[0]?.value ?? '';
    else item[field.key] = '';
    return item;
  }, {});
}

interface ListEditorProps {
  items: SlotRecord[];
  fields: FieldDef[];
  itemLabel: string;
  maxItems?: number;
  onChange: (items: SlotRecord[]) => void;
  onUpload: (file: File) => Promise<string | null>;
  apiBaseUrl: string;
}

const ListEditor: React.FC<ListEditorProps> = ({ items, fields, itemLabel, maxItems, onChange, onUpload, apiBaseUrl }) => {
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  const canAdd = maxItems === undefined || items.length < maxItems;
  return (
    <div className="flex flex-col gap-3">
      {items.map((item, index) => (
        <details key={index} className="group rounded-[12px] border border-brand-line bg-white" open={items.length <= 3}>
          <summary className="flex items-center gap-2 px-3 py-2.5 cursor-pointer list-none">
            <span className="flex-1 truncate text-[13px] font-semibold text-brand-ink">{itemTitle(item, fields, index, itemLabel)}</span>
            <button type="button" aria-label="Đưa lên" className="p-1 rounded-md text-brand-muted hover:bg-brand-sand hover:text-brand-ink disabled:opacity-30 cursor-pointer" disabled={index === 0} onClick={(event) => { event.preventDefault(); move(index, -1); }}>
              <ArrowUp className="w-4 h-4" />
            </button>
            <button type="button" aria-label="Đưa xuống" className="p-1 rounded-md text-brand-muted hover:bg-brand-sand hover:text-brand-ink disabled:opacity-30 cursor-pointer" disabled={index === items.length - 1} onClick={(event) => { event.preventDefault(); move(index, 1); }}>
              <ArrowDown className="w-4 h-4" />
            </button>
            <button type="button" aria-label={`Xoá ${itemLabel.toLowerCase()} này`} className="p-1 rounded-md text-brand-muted hover:bg-[#FBEDEB] hover:text-brand-accent cursor-pointer" onClick={(event) => { event.preventDefault(); onChange(items.filter((_, position) => position !== index)); }}>
              <Trash2 className="w-4 h-4" />
            </button>
          </summary>
          <div className="flex flex-col gap-3 px-3 pb-3">
            {fields.map((field) => (
              <FieldEditor
                key={field.key}
                field={field}
                value={item[field.key]}
                apiBaseUrl={apiBaseUrl}
                onUpload={onUpload}
                onChange={(value) => onChange(items.map((current, position) => (position === index ? { ...current, [field.key]: value } : current)))}
              />
            ))}
          </div>
        </details>
      ))}
      <button type="button" className={smallButtonClass} disabled={!canAdd} onClick={() => onChange([...items, emptyItem(fields)])}>
        <Plus className="w-4 h-4" aria-hidden="true" />
        Thêm {itemLabel.toLowerCase()}
      </button>
    </div>
  );
};

interface StyleEditorProps {
  styles: SlotStyleKey[];
  value: SlotStyle;
  colors: { text: Rgba | null; background: Rgba | null };
  onChange: (style: SlotStyle) => void;
  onClear: (key: SlotStyleKey) => void;
}

const FontSizeField: React.FC<{ value: number | undefined; onChange: (value: number) => void; onClear: () => void }> = ({ value, onChange, onClear }) => {
  const preset = SIZE_PRESETS.find((item) => item.value === value);
  const [custom, setCustom] = useState(value !== undefined && !preset);
  return (
    <FieldShell label="Cỡ chữ" action={value ? <ResetButton onClick={() => { setCustom(false); onClear(); }} label="Về mặc định" /> : undefined}>
      <select
        aria-label="Cỡ chữ"
        value={custom ? 'custom' : value === undefined ? '' : String(value)}
        onChange={(event) => {
          if (event.target.value === 'custom') {
            setCustom(true);
            if (value === undefined) onChange(20);
            return;
          }
          setCustom(false);
          if (event.target.value === '') onClear();
          else onChange(Number(event.target.value));
        }}
        className={`${inputClass} cursor-pointer`}
      >
        <option value="">Theo thiết kế</option>
        {SIZE_PRESETS.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label} ({item.value}px)
          </option>
        ))}
        <option value="custom">Tự chọn cỡ khác...</option>
      </select>
      {custom && (
        <div className="mt-2.5 flex items-center gap-3">
          <input
            type="range"
            min={10}
            max={140}
            value={value ?? 20}
            onChange={(event) => onChange(Number(event.target.value))}
            className="flex-1 accent-brand-ink cursor-pointer"
            aria-label="Kéo để đổi cỡ chữ"
          />
          <div className="relative w-[84px]">
            <input
              type="number"
              min={10}
              max={160}
              className={`${inputClass} pr-8 tabular-nums`}
              value={value ?? ''}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (Number.isFinite(next) && next >= 8 && next <= 200) onChange(next);
              }}
              aria-label="Cỡ chữ theo px"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-brand-muted">px</span>
          </div>
        </div>
      )}
    </FieldShell>
  );
};

const StyleEditor: React.FC<StyleEditorProps> = ({ styles, value, colors, onChange, onClear }) => (
  <div className="flex flex-col gap-5">
    {styles.includes('color') && (
      <ColorField
        label="Màu chữ"
        value={value.color}
        fallback={colors.text}
        contrast={colors.background ? { against: colors.background, role: 'text' } : null}
        onChange={(color) => onChange({ color })}
        onReset={() => onClear('color')}
      />
    )}
    {styles.includes('backgroundColor') && (
      <ColorField
        label="Màu nền"
        value={value.backgroundColor}
        fallback={colors.background}
        contrast={colors.text ? { against: colors.text, role: 'background' } : null}
        onChange={(backgroundColor) => onChange({ backgroundColor })}
        onReset={() => onClear('backgroundColor')}
      />
    )}
    {styles.includes('fontSize') && <FontSizeField value={value.fontSize} onChange={(fontSize) => onChange({ fontSize })} onClear={() => onClear('fontSize')} />}
    {styles.includes('fontWeight') && (
      <SelectField
        label="Độ đậm"
        value={value.fontWeight ? String(value.fontWeight) : ''}
        options={WEIGHT_OPTIONS}
        onChange={(weight) => (weight ? onChange({ fontWeight: Number(weight) as SlotStyle['fontWeight'] }) : onClear('fontWeight'))}
      />
    )}
    {styles.includes('fontFamily') && (
      <SegmentedField
        label="Phông chữ"
        value={value.fontFamily ?? ''}
        options={[
          { value: '', label: 'Mặc định' },
          { value: 'display', label: 'Tiêu đề' },
          { value: 'brand', label: 'Nội dung' },
        ]}
        onChange={(family) => (family ? onChange({ fontFamily: family }) : onClear('fontFamily'))}
      />
    )}
    {styles.includes('textAlign') && (
      <SegmentedField
        label="Căn lề"
        value={value.textAlign ?? ''}
        options={[
          { value: '', label: 'Mặc định' },
          { value: 'left', label: 'Trái' },
          { value: 'center', label: 'Giữa' },
          { value: 'right', label: 'Phải' },
        ]}
        onChange={(align) => (align ? onChange({ textAlign: align }) : onClear('textAlign'))}
      />
    )}
  </div>
);

interface SectionProps {
  id: string;
  title: string;
  collapsed: boolean;
  onToggle: (id: string) => void;
  children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({ id, title, collapsed, onToggle, children }) => (
  <section className="border-b border-brand-line last:border-b-0">
    <button
      type="button"
      onClick={() => onToggle(id)}
      aria-expanded={!collapsed}
      className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left cursor-pointer hover:bg-white/60"
    >
      <span className="text-[13px] font-semibold text-brand-ink">{title}</span>
      <ChevronDown className={`w-4 h-4 text-brand-muted transition-transform ${collapsed ? '-rotate-90' : ''}`} aria-hidden="true" />
    </button>
    {!collapsed && <div className="flex flex-col gap-5 px-5 pb-5">{children}</div>}
  </section>
);

interface SlotPanelProps {
  slotKey: string;
  layerLabel: string;
  onClose: () => void;
  onSelectParent: () => void;
  hasParent: boolean;
}

export const SlotPanel: React.FC<SlotPanelProps> = ({ slotKey, layerLabel, onClose, onSelectParent, hasParent }) => {
  const editor = useSiteEditor();
  const { apiBaseUrl, variables } = useSiteRender();
  const entry = editor.getEntry(slotKey);
  const [collapsed, setCollapsed] = useState<string[]>(() => readCollapsed());
  const [dock, setDock] = useState<Dock>(() => readDock() ?? 'right');
  const [colors, setColors] = useState<{ text: Rgba | null; background: Rgba | null }>({ text: null, background: null });
  const styleSignature = JSON.stringify(entry ? editor.resolveForLayer(slotKey).style ?? {} : {});
  const contactData = entry ? editor.resolveForLayer('brand.contact').data : undefined;
  const contactSignature = JSON.stringify(contactData ?? {});
  const contactChoices = useMemo<LinkChoice[]>(() => {
    const data = { ...(CONTACT_DEFAULTS.data ?? {}), ...(JSON.parse(contactSignature) as Record<string, unknown>) };
    const pick = (key: string) => (typeof data[key] === 'string' ? (data[key] as string) : '');
    const choices: LinkChoice[] = [];
    if (pick('messenger')) choices.push({ value: pick('messenger'), label: 'Messenger của 22.11' });
    if (pick('facebook')) choices.push({ value: pick('facebook'), label: 'Fanpage Facebook 22.11' });
    if (pick('tiktok')) choices.push({ value: pick('tiktok'), label: 'Kênh TikTok 22.11' });
    if (pick('phone')) choices.push({ value: phoneHref(pick('phone')), label: `Gọi hotline ${pick('phone')}` });
    return choices;
  }, [contactSignature]);
  const defaultPhone = typeof contactData?.phone === 'string' ? contactData.phone : typeof CONTACT_DEFAULTS.data?.phone === 'string' ? CONTACT_DEFAULTS.data.phone : undefined;

  useLayoutEffect(() => {
    if (readDock()) return;
    const rect = slotElement(slotKey)?.getBoundingClientRect();
    if (rect) setDock(rect.left + rect.width / 2 > window.innerWidth * 0.55 ? 'left' : 'right');
  }, [slotKey]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setColors(readSlotColors(slotKey)));
    return () => cancelAnimationFrame(frame);
  }, [slotKey, styleSignature]);

  if (!entry) return null;
  const toggleSection = (id: string) => {
    setCollapsed((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      writeCollapsed(next);
      return next;
    });
  };
  const sectionProps = (id: string) => ({ id, collapsed: collapsed.includes(id), onToggle: toggleSection });
  const switchDock = () => {
    const next: Dock = dock === 'right' ? 'left' : 'right';
    setDock(next);
    writeDock(next);
  };
  const { meta } = entry;
  const resolved: SlotOverride = editor.resolveForLayer(slotKey);
  const override = editor.overrideInLayer(slotKey);
  const update = (patch: SlotOverride) => editor.updateSlot(slotKey, patch);
  const fields = meta.fields ?? [];
  const styles = meta.styles ?? [];
  const data = resolved.data ?? {};
  const maskingCampaign =
    editor.layer.type === 'base' && editor.runningCampaign?.slots[slotKey] ? editor.runningCampaign : null;

  return (
    <aside
      data-site-editor=""
      aria-label={`Chỉnh sửa: ${meta.label}`}
      className={`fixed z-[90] top-4 bottom-[96px] w-[400px] max-w-[calc(100vw-32px)] flex flex-col rounded-[22px] bg-brand-paper border border-brand-line shadow-[0_30px_80px_-30px_rgba(20,20,20,0.55)] font-brand text-brand-ink overflow-hidden ${
        dock === 'right' ? 'right-4' : 'left-4'
      }`}
    >
      <header className="flex items-start gap-3 px-5 pt-5 pb-4 border-b border-brand-line bg-white">
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-semibold leading-tight">{meta.label}</p>
          <p className="mt-1 text-[12px] text-brand-muted">
            Đang sửa ở lớp <span className="font-semibold text-brand-accent">{layerLabel}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={switchDock}
          aria-label={dock === 'right' ? 'Chuyển bảng sang bên trái' : 'Chuyển bảng sang bên phải'}
          title={dock === 'right' ? 'Chuyển bảng sang trái để thấy phần bị che' : 'Chuyển bảng sang phải'}
          className="p-1.5 rounded-full text-brand-muted hover:bg-brand-sand hover:text-brand-ink cursor-pointer"
        >
          {dock === 'right' ? <PanelLeft className="w-5 h-5" /> : <PanelRight className="w-5 h-5" />}
        </button>
        <button type="button" onClick={onClose} aria-label="Đóng bảng chỉnh sửa" title="Đóng (Esc)" className="p-1.5 rounded-full text-brand-muted hover:bg-brand-sand hover:text-brand-ink cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto editor-scroll">
        {maskingCampaign && (
          <div className="mx-5 mt-4 rounded-[12px] border border-[#F0C9A0] bg-[#FFF3E0] px-4 py-3 text-[12px] leading-[1.55] text-[#6B4200]">
            Chiến dịch <strong>{maskingCampaign.name}</strong> đang thay phần này trên trang. Thay đổi ở đây là nội dung lâu dài, sẽ hiện khi chiến dịch kết thúc.
            <button
              type="button"
              onClick={() => editor.setLayer({ type: 'campaign', campaignId: maskingCampaign.id })}
              className="mt-2 block font-semibold underline underline-offset-4 cursor-pointer"
            >
              Sửa trong chiến dịch này
            </button>
          </div>
        )}
        {meta.help && <p className="px-5 pt-4 text-[12px] leading-[1.5] text-brand-muted">{meta.help}</p>}

        {(meta.kind === 'text' || meta.kind === 'link') && (
          <Section title="Nội dung" {...sectionProps('content')}>
            <TextField
              label={meta.kind === 'link' ? 'Chữ trên nút' : 'Chữ hiển thị'}
              value={resolved.text ?? ''}
              onChange={(text) => update({ text })}
              multiline={meta.multiline || (resolved.text ?? '').length > 60}
              tokens={TOKENS}
              preview={fillPlaceholders(resolved.text ?? '', variables)}
              maxLength={meta.kind === 'link' ? 40 : undefined}
            />
            {meta.kind === 'link' && (
              <LinkField label="Khi bấm vào nút" value={resolved.href ?? ''} contactChoices={contactChoices} defaultPhone={defaultPhone} onChange={(href) => update({ href })} />
            )}
          </Section>
        )}

        {(meta.kind === 'text' || meta.kind === 'link' || meta.kind === 'box') && fields.length > 0 && (
          <Section title="Thông tin thêm" {...sectionProps('extra')}>
            {fields.map((field) => (
              <FieldEditor
                key={field.key}
                field={field}
                value={data[field.key]}
                apiBaseUrl={apiBaseUrl}
                onUpload={editor.uploadImage}
                contactChoices={contactChoices}
                onChange={(value) => update({ data: { [field.key]: value } })}
              />
            ))}
          </Section>
        )}

        {meta.kind === 'image' && (
          <Section title="Ảnh" {...sectionProps('image')}>
            <ImageField
              label="Ảnh"
              value={resolved.src ?? ''}
              previewSrc={resolveImageSrc(resolved.src, apiBaseUrl)}
              onChange={(src) => update({ src })}
              onUpload={editor.uploadImage}
            />
            <TextField label="Mô tả ảnh cho người dùng trình đọc màn hình" value={resolved.alt ?? ''} onChange={(alt) => update({ alt })} />
            {fields.map((field) => (
              <FieldEditor
                key={field.key}
                field={field}
                value={data[field.key]}
                apiBaseUrl={apiBaseUrl}
                onUpload={editor.uploadImage}
                contactChoices={contactChoices}
                onChange={(value) => update({ data: { [field.key]: value } })}
              />
            ))}
          </Section>
        )}

        {meta.kind === 'fields' && (
          <Section title="Nội dung" {...sectionProps('content')}>
            {fields.map((field) => (
              <FieldEditor
                key={field.key}
                field={field}
                value={data[field.key]}
                apiBaseUrl={apiBaseUrl}
                onUpload={editor.uploadImage}
                contactChoices={contactChoices}
                onChange={(value) => update({ data: { [field.key]: value } })}
              />
            ))}
          </Section>
        )}

        {meta.kind === 'list' && (
          <Section title={`Danh sách ${(meta.itemLabel ?? 'mục').toLowerCase()}`} {...sectionProps('list')}>
            <ListEditor
              items={resolved.items ?? []}
              fields={fields}
              itemLabel={meta.itemLabel ?? 'Mục'}
              maxItems={meta.maxItems}
              onChange={(items) => update({ items })}
              onUpload={editor.uploadImage}
              apiBaseUrl={apiBaseUrl}
            />
          </Section>
        )}

        {styles.length > 0 && (
          <Section title="Kiểu dáng" {...sectionProps('style')}>
            <StyleEditor
              styles={styles}
              value={resolved.style ?? {}}
              colors={colors}
              onChange={(style) => update({ style })}
              onClear={(key) => editor.clearStyle(slotKey, key)}
            />
          </Section>
        )}

        <Section title="Hiển thị" {...sectionProps('visibility')}>
          <ToggleField
            label="Hiện trên trang"
            checked={resolved.hidden !== true}
            onChange={(checked) => update({ hidden: !checked })}
            help="Phần bị ẩn vẫn thấy mờ khi chỉnh sửa để bạn bật lại được."
          />
        </Section>
      </div>

      <footer className="flex items-center justify-between gap-2 px-5 py-3 border-t border-brand-line bg-white">
        <button type="button" className={smallButtonClass} onClick={onSelectParent} disabled={!hasParent}>
          <CornerLeftUp className="w-4 h-4" aria-hidden="true" />
          Khối bao ngoài
        </button>
        <button type="button" className={smallButtonClass} onClick={() => editor.resetSlotInLayer(slotKey)} disabled={!override}>
          Khôi phục mặc định
        </button>
      </footer>
    </aside>
  );
};
