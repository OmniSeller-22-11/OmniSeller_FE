import type { CSSProperties } from 'react';
import type {
  CampaignStatus,
  EditLayer,
  SiteCampaign,
  SiteContent,
  SlotDefaults,
  SlotFieldValue,
  SlotMap,
  SlotOverride,
  SlotRecord,
  SlotStyle,
} from '../types/site';

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_COLOR = /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*(?:0|1|0?\.\d+)\s*)?\)$/i;
const SAFE_HREF = /^(?:https?:\/\/|\/(?!\/)|#|tel:|mailto:)/i;
const FONT_SIZE_MIN = 10;
const FONT_SIZE_MAX = 160;
const FONT_FAMILY_VAR = { display: 'var(--font-display)', brand: 'var(--font-brand)' } as const;
const FONT_WEIGHTS = [400, 500, 600, 700, 800];
const TEXT_ALIGNS = ['left', 'center', 'right'];

export const SITE_ASSET_PREFIX = '/site/assets/';

export const EMPTY_SITE_CONTENT: SiteContent = { version: 1, slots: {}, campaigns: [] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function asFieldValue(value: unknown): SlotFieldValue | undefined {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : undefined;
}

function normalizeRecord(value: unknown): SlotRecord | undefined {
  if (!isRecord(value)) return undefined;
  const result: SlotRecord = {};
  Object.entries(value).forEach(([key, raw]) => {
    const field = asFieldValue(raw);
    if (field !== undefined) result[key] = field;
  });
  return result;
}

function normalizeStyle(value: unknown): SlotStyle | undefined {
  if (!isRecord(value)) return undefined;
  const style: SlotStyle = {};
  const color = asString(value.color);
  const background = asString(value.backgroundColor);
  if (color && safeColor(color)) style.color = color;
  if (background && safeColor(background)) style.backgroundColor = background;
  if (typeof value.fontSize === 'number' && Number.isFinite(value.fontSize)) style.fontSize = value.fontSize;
  if (typeof value.fontWeight === 'number' && FONT_WEIGHTS.includes(value.fontWeight)) {
    style.fontWeight = value.fontWeight as SlotStyle['fontWeight'];
  }
  if (value.fontFamily === 'display' || value.fontFamily === 'brand') style.fontFamily = value.fontFamily;
  if (typeof value.textAlign === 'string' && TEXT_ALIGNS.includes(value.textAlign)) {
    style.textAlign = value.textAlign as SlotStyle['textAlign'];
  }
  return style;
}

function normalizeOverride(value: unknown): SlotOverride | undefined {
  if (!isRecord(value)) return undefined;
  const override: SlotOverride = {};
  const text = asString(value.text);
  const href = asString(value.href);
  const src = asString(value.src);
  const alt = asString(value.alt);
  if (text !== undefined) override.text = text;
  if (href !== undefined) override.href = href;
  if (src !== undefined) override.src = src;
  if (alt !== undefined) override.alt = alt;
  if (typeof value.hidden === 'boolean') override.hidden = value.hidden;
  const style = normalizeStyle(value.style);
  if (style && Object.keys(style).length > 0) override.style = style;
  const data = normalizeRecord(value.data);
  if (data) override.data = data;
  if (Array.isArray(value.items)) {
    override.items = value.items.map(normalizeRecord).filter((item): item is SlotRecord => item !== undefined);
  }
  return override;
}

function normalizeSlotMap(value: unknown): SlotMap {
  if (!isRecord(value)) return {};
  const result: SlotMap = {};
  Object.entries(value).forEach(([key, raw]) => {
    const override = normalizeOverride(raw);
    if (override) result[key] = override;
  });
  return result;
}

function normalizeCampaign(value: unknown): SiteCampaign | undefined {
  if (!isRecord(value)) return undefined;
  const id = asString(value.id);
  const name = asString(value.name);
  const startAt = asString(value.startAt);
  const endAt = asString(value.endAt);
  if (!id || !name || !startAt || !endAt) return undefined;
  return { id, name, startAt, endAt, enabled: value.enabled !== false, slots: normalizeSlotMap(value.slots) };
}

export function normalizeContent(raw: unknown): SiteContent | null {
  if (!isRecord(raw)) return null;
  const campaigns = Array.isArray(raw.campaigns)
    ? raw.campaigns.map(normalizeCampaign).filter((item): item is SiteCampaign => item !== undefined)
    : [];
  return { version: 1, slots: normalizeSlotMap(raw.slots), campaigns };
}

export function campaignStatus(campaign: SiteCampaign, at: Date): CampaignStatus {
  if (!campaign.enabled) return 'disabled';
  const time = at.getTime();
  if (time < new Date(campaign.startAt).getTime()) return 'upcoming';
  if (time >= new Date(campaign.endAt).getTime()) return 'ended';
  return 'running';
}

export function activeCampaign(content: SiteContent, at: Date): SiteCampaign | null {
  const running = content.campaigns.filter((campaign) => campaignStatus(campaign, at) === 'running');
  if (running.length === 0) return null;
  return running.reduce((latest, campaign) =>
    new Date(campaign.startAt).getTime() > new Date(latest.startAt).getTime() ? campaign : latest
  );
}

export function mergeSlot(defaults: SlotDefaults, layers: (SlotOverride | undefined)[]): SlotOverride {
  return layers.reduce<SlotOverride>((merged, layer) => {
    if (!layer) return merged;
    return {
      ...merged,
      ...layer,
      style: { ...merged.style, ...layer.style },
      data: { ...merged.data, ...layer.data },
      items: layer.items ?? merged.items,
    };
  }, { ...defaults, style: { ...defaults.style }, data: { ...defaults.data } });
}

export function safeColor(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return HEX_COLOR.test(trimmed) || RGB_COLOR.test(trimmed) ? trimmed : undefined;
}

export function safeHref(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return SAFE_HREF.test(trimmed) ? trimmed : fallback;
}

export function isSafeHref(value: string): boolean {
  return SAFE_HREF.test(value.trim());
}

export function resolveImageSrc(value: string | undefined, apiBaseUrl: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (trimmed.startsWith(SITE_ASSET_PREFIX)) return `${apiBaseUrl}${trimmed}`;
  if (/^https:\/\//i.test(trimmed) || /^\/(?!\/)/.test(trimmed)) return trimmed;
  return undefined;
}

export function toCssStyle(style: SlotStyle | undefined): CSSProperties {
  if (!style) return {};
  const css: CSSProperties = {};
  const color = safeColor(style.color);
  const background = safeColor(style.backgroundColor);
  if (color) css.color = color;
  if (background) css.backgroundColor = background;
  if (typeof style.fontSize === 'number') {
    css.fontSize = `${Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, style.fontSize))}px`;
  }
  if (style.fontWeight) css.fontWeight = style.fontWeight;
  if (style.fontFamily) css.fontFamily = FONT_FAMILY_VAR[style.fontFamily];
  if (style.textAlign) css.textAlign = style.textAlign;
  return css;
}

export function fillPlaceholders(text: string, variables: Record<string, string>): string {
  return text.replace(/\{([a-z_]+)\}/g, (match, key: string) => variables[key] ?? match);
}

function layerSlots(content: SiteContent, layer: EditLayer): SlotMap {
  if (layer.type === 'base') return content.slots;
  return content.campaigns.find((campaign) => campaign.id === layer.campaignId)?.slots ?? {};
}

function withLayerSlots(content: SiteContent, layer: EditLayer, slots: SlotMap): SiteContent {
  if (layer.type === 'base') return { ...content, slots };
  return {
    ...content,
    campaigns: content.campaigns.map((campaign) => (campaign.id === layer.campaignId ? { ...campaign, slots } : campaign)),
  };
}

export function layerOverride(content: SiteContent, layer: EditLayer, key: string): SlotOverride | undefined {
  return layerSlots(content, layer)[key];
}

export function patchSlot(content: SiteContent, layer: EditLayer, key: string, patch: SlotOverride): SiteContent {
  const slots = layerSlots(content, layer);
  const current = slots[key] ?? {};
  const next: SlotOverride = {
    ...current,
    ...patch,
    style: patch.style ? { ...current.style, ...patch.style } : current.style,
    data: patch.data ? { ...current.data, ...patch.data } : current.data,
  };
  return withLayerSlots(content, layer, { ...slots, [key]: next });
}

export function removeStyleKey(content: SiteContent, layer: EditLayer, key: string, styleKey: keyof SlotStyle): SiteContent {
  const slots = layerSlots(content, layer);
  const current = slots[key];
  if (!current?.style) return content;
  const style = { ...current.style };
  delete style[styleKey];
  return withLayerSlots(content, layer, { ...slots, [key]: { ...current, style } });
}

export function resetSlot(content: SiteContent, layer: EditLayer, key: string): SiteContent {
  const slots = { ...layerSlots(content, layer) };
  delete slots[key];
  return withLayerSlots(content, layer, slots);
}

export function createCampaignId(): string {
  return `cd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function daysUntil(target: string | undefined, at: Date): number | null {
  if (!target) return null;
  const time = new Date(target).getTime();
  if (Number.isNaN(time) || time <= at.getTime()) return null;
  return Math.floor((time - at.getTime()) / 86_400_000);
}
