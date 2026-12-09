import type { CSSProperties } from 'react';
import { useSiteRender } from '../contexts/SiteContentContext';
import { fillPlaceholders, resolveImageSrc, safeHref, toCssStyle } from '../services/siteContent';
import type { SlotDefaults, SlotMeta, SlotRecord } from '../types/site';

export interface ResolvedSlot {
  key: string;
  text: string;
  href: string;
  src: string | undefined;
  alt: string;
  data: SlotRecord;
  items: SlotRecord[];
  style: CSSProperties;
  isHidden: boolean;
  shouldRender: boolean;
  bind: Record<string, string>;
  fill: (value: string) => string;
}

export function useSlot(
  key: string,
  meta: SlotMeta,
  defaults: SlotDefaults = {},
  variables: Record<string, string> = {}
): ResolvedSlot {
  const site = useSiteRender();
  site.register(key, { meta, defaults });
  const merged = site.resolve(key, defaults);
  const allVariables = { ...site.variables, ...variables };
  const fill = (value: string) => fillPlaceholders(value, allVariables);
  const isHidden = merged.hidden === true;
  const bind: Record<string, string> = site.isEditing ? { 'data-slot': key } : {};
  if (site.isEditing && isHidden) bind['data-slot-hidden'] = 'true';
  return {
    key,
    text: fill(merged.text ?? ''),
    href: safeHref(merged.href, defaults.href ?? '#'),
    src: resolveImageSrc(merged.src, site.apiBaseUrl),
    alt: merged.alt ?? defaults.alt ?? '',
    data: merged.data ?? {},
    items: merged.items ?? [],
    style: toCssStyle(merged.style),
    isHidden,
    shouldRender: !isHidden || site.isEditing,
    bind,
    fill,
  };
}

export function slotString(record: SlotRecord, key: string, fallback = ''): string {
  const value = record[key];
  return typeof value === 'string' ? value : typeof value === 'number' ? String(value) : fallback;
}

export function slotNumber(record: SlotRecord, key: string, fallback = 0): number {
  const value = record[key];
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function slotBoolean(record: SlotRecord, key: string, fallback = false): boolean {
  const value = record[key];
  return typeof value === 'boolean' ? value : value === 'true' ? true : value === 'false' ? false : fallback;
}
