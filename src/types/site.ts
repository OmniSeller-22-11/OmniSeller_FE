export type SlotFontFamily = 'display' | 'brand';
export type SlotFontWeight = 400 | 500 | 600 | 700 | 800;
export type SlotAlign = 'left' | 'center' | 'right';

export interface SlotStyle {
  color?: string;
  backgroundColor?: string;
  fontSize?: number;
  fontWeight?: SlotFontWeight;
  fontFamily?: SlotFontFamily;
  textAlign?: SlotAlign;
}

export type SlotStyleKey = keyof SlotStyle;
export type SlotFieldValue = string | number | boolean;
export type SlotRecord = Record<string, SlotFieldValue>;

export interface SlotOverride {
  text?: string;
  href?: string;
  src?: string;
  alt?: string;
  hidden?: boolean;
  style?: SlotStyle;
  data?: SlotRecord;
  items?: SlotRecord[];
}

export type SlotMap = Record<string, SlotOverride>;

export interface SiteCampaign {
  id: string;
  name: string;
  startAt: string;
  endAt: string;
  enabled: boolean;
  slots: SlotMap;
}

export interface SiteContent {
  version: 1;
  slots: SlotMap;
  campaigns: SiteCampaign[];
}

export type SlotKind = 'text' | 'link' | 'image' | 'box' | 'fields' | 'list';
export type FieldType = 'text' | 'textarea' | 'number' | 'datetime' | 'select' | 'toggle' | 'image' | 'url' | 'color';

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: FieldOption[];
  help?: string;
  min?: number;
  max?: number;
}

export interface SlotMeta {
  label: string;
  kind: SlotKind;
  styles?: SlotStyleKey[];
  fields?: FieldDef[];
  itemLabel?: string;
  maxItems?: number;
  help?: string;
  multiline?: boolean;
}

export type SlotDefaults = SlotOverride;

export type CampaignStatus = 'running' | 'upcoming' | 'ended' | 'disabled';

export type EditLayer = { type: 'base' } | { type: 'campaign'; campaignId: string };

export interface SiteContentPayload {
  revisionId: string | null;
  content: Record<string, unknown> | null;
  updatedAt: string | null;
  publishedAt: string | null;
}

export interface SiteRevisionSummary {
  id: string;
  status: 'published' | 'archived';
  note: string | null;
  publishedByName: string | null;
  publishedAt: string;
}

export interface SiteAssetPayload {
  id: string;
  url: string;
  contentType: string;
  sizeBytes: number;
}
