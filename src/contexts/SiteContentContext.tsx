import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/ui/Toast';
import { siteApi, siteApiBaseUrl } from '../api/siteApi';
import { DEFAULT_SITE_CONTENT } from '../config/siteDefaults';
import { COUNTDOWN_DEFAULTS } from '../config/sharedSlots';
import {
  activeCampaign,
  createCampaignId,
  daysUntil,
  layerOverride,
  mergeSlot,
  normalizeContent,
  patchSlot,
  removeStyleKey,
  resetSlot,
} from '../services/siteContent';
import { prepareImageForUpload } from '../utils/imageCompression';
import type {
  EditLayer,
  SiteCampaign,
  SiteContent,
  SiteRevisionSummary,
  SlotDefaults,
  SlotMeta,
  SlotOverride,
  SlotStyleKey,
} from '../types/site';

export interface SlotRegistryEntry {
  meta: SlotMeta;
  defaults: SlotDefaults;
}

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface SiteRenderContextValue {
  resolve: (key: string, defaults: SlotDefaults) => SlotOverride;
  register: (key: string, entry: SlotRegistryEntry) => void;
  variables: Record<string, string>;
  countdownTarget: string | null;
  isEditing: boolean;
  apiBaseUrl: string;
}

interface SiteEditorContextValue {
  isAdmin: boolean;
  isEditing: boolean;
  isLoadingDraft: boolean;
  draft: SiteContent | null;
  layer: EditLayer;
  setLayer: (layer: EditLayer) => void;
  previewAt: Date | null;
  setPreviewAt: (value: Date | null) => void;
  selectedKey: string | null;
  select: (key: string | null) => void;
  getEntry: (key: string) => SlotRegistryEntry | undefined;
  resolveForLayer: (key: string) => SlotOverride;
  overrideInLayer: (key: string) => SlotOverride | undefined;
  runningCampaign: SiteCampaign | null;
  updateSlot: (key: string, patch: SlotOverride) => void;
  clearStyle: (key: string, styleKey: SlotStyleKey) => void;
  resetSlotInLayer: (key: string) => void;
  addCampaign: () => string;
  updateCampaign: (id: string, patch: Partial<Omit<SiteCampaign, 'id' | 'slots'>>) => void;
  duplicateCampaign: (id: string) => void;
  removeCampaign: (id: string) => void;
  saveState: SaveState;
  startEditing: () => Promise<void>;
  stopEditing: () => Promise<void>;
  publish: (note: string) => Promise<boolean>;
  revisions: SiteRevisionSummary[];
  loadRevisions: () => Promise<void>;
  restoreRevision: (id: string) => Promise<void>;
  uploadImage: (file: File) => Promise<string | null>;
}

const SiteRenderContext = createContext<SiteRenderContextValue | null>(null);
const SiteEditorContext = createContext<SiteEditorContextValue | null>(null);

const AUTOSAVE_DELAY_MS = 1200;
const CLOCK_TICK_MS = 30_000;
const DAY_MS = 86_400_000;
const NEW_CAMPAIGN_DAYS = 7;

function errorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    if (!error.response) return 'Không thể kết nối đến máy chủ. Vui lòng thử lại.';
    if (error.response.status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
    const message = (error.response.data as { message?: unknown } | undefined)?.message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return fallback;
}

export const SiteContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const isAdmin = user?.platformAdmin === true;
  const apiBaseUrl = siteApiBaseUrl();

  const [published, setPublished] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [clock, setClock] = useState(() => new Date());
  const [isEditing, setIsEditing] = useState(false);
  const [isLoadingDraft, setIsLoadingDraft] = useState(false);
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [layer, setLayer] = useState<EditLayer>({ type: 'base' });
  const [previewAt, setPreviewAt] = useState<Date | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [revisions, setRevisions] = useState<SiteRevisionSummary[]>([]);
  const registry = useRef(new Map<string, SlotRegistryEntry>());
  const dirty = useRef(false);
  const draftRef = useRef<SiteContent | null>(null);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), CLOCK_TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    siteApi
      .getPublished()
      .then(({ data }) => {
        const content = normalizeContent(data.data?.content);
        if (content) setPublished(content);
      })
      .catch(() => undefined);
  }, []);

  const saveNow = useCallback(async (content: SiteContent) => {
    setSaveState('saving');
    try {
      await siteApi.saveDraft(content);
      if (draftRef.current === content) dirty.current = false;
      setSaveState('saved');
    } catch (error) {
      setSaveState('error');
      toast('error', errorMessage(error, 'Chưa lưu được bản nháp. Kiểm tra kết nối rồi sửa tiếp để lưu lại.'));
    }
  }, [toast]);

  useEffect(() => {
    if (!draft || !dirty.current) return;
    setSaveState('saving');
    const id = window.setTimeout(() => saveNow(draft), AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [draft, saveNow]);

  useEffect(() => {
    if (!isEditing) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isEditing]);

  const flushSave = useCallback(async () => {
    if (dirty.current && draftRef.current) await saveNow(draftRef.current);
  }, [saveNow]);

  const mutate = useCallback((change: (content: SiteContent) => SiteContent) => {
    dirty.current = true;
    setDraft((current) => (current ? change(current) : current));
  }, []);

  const startEditing = useCallback(async () => {
    if (!isAdmin) return;
    setIsLoadingDraft(true);
    try {
      const { data } = await siteApi.getDraft();
      const content = normalizeContent(data.data?.content) ?? published;
      dirty.current = false;
      setDraft(content);
      setLayer({ type: 'base' });
      setPreviewAt(null);
      setSaveState('idle');
      setIsEditing(true);
    } catch (error) {
      toast('error', errorMessage(error, 'Không mở được chế độ chỉnh sửa.'));
    } finally {
      setIsLoadingDraft(false);
    }
  }, [isAdmin, published, toast]);

  const stopEditing = useCallback(async () => {
    await flushSave();
    setSelectedKey(null);
    setPreviewAt(null);
    setIsEditing(false);
  }, [flushSave]);

  const publish = useCallback(async (note: string) => {
    try {
      await flushSave();
      const { data } = await siteApi.publish(note);
      const content = normalizeContent(data.data?.content);
      if (content) setPublished(content);
      toast('success', 'Đã xuất bản. Khách truy cập sẽ thấy bản mới trong khoảng 30 giây.');
      return true;
    } catch (error) {
      toast('error', errorMessage(error, 'Chưa xuất bản được. Thử lại sau ít phút.'));
      return false;
    }
  }, [flushSave, toast]);

  const loadRevisions = useCallback(async () => {
    try {
      const { data } = await siteApi.listRevisions();
      setRevisions(data.data ?? []);
    } catch (error) {
      toast('error', errorMessage(error, 'Không tải được lịch sử xuất bản.'));
    }
  }, [toast]);

  const restoreRevision = useCallback(async (id: string) => {
    try {
      await flushSave();
      const { data } = await siteApi.restoreRevision(id);
      const content = normalizeContent(data.data?.content);
      if (content) {
        dirty.current = false;
        setDraft(content);
        setLayer({ type: 'base' });
        setSaveState('saved');
      }
      toast('success', 'Đã đưa phiên bản này vào bản nháp. Kiểm tra lại rồi bấm Xuất bản để áp dụng.');
    } catch (error) {
      toast('error', errorMessage(error, 'Không khôi phục được phiên bản này.'));
    }
  }, [flushSave, toast]);

  const uploadImage = useCallback(async (file: File) => {
    try {
      const prepared = await prepareImageForUpload(file);
      const { data } = await siteApi.uploadAsset(prepared.blob, prepared.fileName);
      return data.data.url;
    } catch (error) {
      toast('error', errorMessage(error, 'Không tải được ảnh lên. Chọn ảnh PNG, JPG, WEBP hoặc GIF dưới 2MB.'));
      return null;
    }
  }, [toast]);

  const editingContent = isEditing && draft ? draft : null;
  const renderContent = editingContent ?? published;
  const renderAt = editingContent && previewAt ? previewAt : clock;
  const renderCampaign = useMemo(() => {
    if (!editingContent) return activeCampaign(published, clock);
    if (previewAt) return activeCampaign(editingContent, previewAt);
    if (layer.type === 'base') return activeCampaign(editingContent, clock);
    return editingContent.campaigns.find((campaign) => campaign.id === layer.campaignId) ?? null;
  }, [editingContent, published, clock, previewAt, layer]);

  const resolve = useCallback(
    (key: string, defaults: SlotDefaults) => mergeSlot(defaults, [renderContent.slots[key], renderCampaign?.slots[key]]),
    [renderContent, renderCampaign]
  );

  const register = useCallback((key: string, entry: SlotRegistryEntry) => {
    registry.current.set(key, entry);
  }, []);

  const countdown = resolve('campaign.countdown', COUNTDOWN_DEFAULTS).data ?? {};
  const target = typeof countdown.target === 'string' ? countdown.target : '';
  const days = daysUntil(target, renderAt);
  const eventName = typeof countdown.eventName === 'string' ? countdown.eventName : '';

  const renderValue = useMemo<SiteRenderContextValue>(() => ({
    resolve,
    register,
    variables: { ngay: days === null ? '0' : String(days), su_kien: eventName, nam: String(renderAt.getFullYear()) },
    countdownTarget: days === null ? null : target,
    isEditing: isEditing && previewAt === null,
    apiBaseUrl,
  }), [resolve, register, days, eventName, renderAt, target, isEditing, previewAt, apiBaseUrl]);

  const getEntry = useCallback((key: string) => registry.current.get(key), []);

  const resolveForLayer = useCallback((key: string) => {
    const defaults = registry.current.get(key)?.defaults ?? {};
    if (!draft) return mergeSlot(defaults, []);
    const campaign = layer.type === 'campaign' ? draft.campaigns.find((item) => item.id === layer.campaignId) : undefined;
    return mergeSlot(defaults, [draft.slots[key], campaign?.slots[key]]);
  }, [draft, layer]);

  const runningCampaign = useMemo(() => (draft ? activeCampaign(draft, clock) : null), [draft, clock]);

  const overrideInLayer = useCallback(
    (key: string) => (draft ? layerOverride(draft, layer, key) : undefined),
    [draft, layer]
  );

  const updateSlot = useCallback(
    (key: string, patch: SlotOverride) => mutate((content) => patchSlot(content, layer, key, patch)),
    [mutate, layer]
  );

  const clearStyle = useCallback(
    (key: string, styleKey: SlotStyleKey) => mutate((content) => removeStyleKey(content, layer, key, styleKey)),
    [mutate, layer]
  );

  const resetSlotInLayer = useCallback(
    (key: string) => mutate((content) => resetSlot(content, layer, key)),
    [mutate, layer]
  );

  const addCampaign = useCallback(() => {
    const id = createCampaignId();
    const start = new Date();
    const end = new Date(start.getTime() + NEW_CAMPAIGN_DAYS * DAY_MS);
    const campaign: SiteCampaign = {
      id,
      name: 'Chiến dịch mới',
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      enabled: true,
      slots: {
        'campaign.countdown': { data: { target: end.toISOString(), eventName: 'Chiến dịch mới' } },
        'campaign.pill': { hidden: false },
        'campaign.band': { hidden: false },
      },
    };
    mutate((content) => ({ ...content, campaigns: [...content.campaigns, campaign] }));
    return id;
  }, [mutate]);

  const updateCampaign = useCallback((id: string, patch: Partial<Omit<SiteCampaign, 'id' | 'slots'>>) => {
    mutate((content) => ({
      ...content,
      campaigns: content.campaigns.map((campaign) => (campaign.id === id ? { ...campaign, ...patch } : campaign)),
    }));
  }, [mutate]);

  const duplicateCampaign = useCallback((id: string) => {
    mutate((content) => {
      const source = content.campaigns.find((campaign) => campaign.id === id);
      if (!source) return content;
      const copy: SiteCampaign = { ...source, id: createCampaignId(), name: `${source.name} (bản sao)`, enabled: false, slots: structuredClone(source.slots) };
      return { ...content, campaigns: [...content.campaigns, copy] };
    });
  }, [mutate]);

  const removeCampaign = useCallback((id: string) => {
    mutate((content) => ({ ...content, campaigns: content.campaigns.filter((campaign) => campaign.id !== id) }));
    setLayer((current) => (current.type === 'campaign' && current.campaignId === id ? { type: 'base' } : current));
  }, [mutate]);

  const editorValue = useMemo<SiteEditorContextValue>(() => ({
    isAdmin,
    isEditing,
    isLoadingDraft,
    draft,
    layer,
    setLayer,
    previewAt,
    setPreviewAt,
    selectedKey,
    select: setSelectedKey,
    getEntry,
    resolveForLayer,
    overrideInLayer,
    runningCampaign,
    updateSlot,
    clearStyle,
    resetSlotInLayer,
    addCampaign,
    updateCampaign,
    duplicateCampaign,
    removeCampaign,
    saveState,
    startEditing,
    stopEditing,
    publish,
    revisions,
    loadRevisions,
    restoreRevision,
    uploadImage,
  }), [
    isAdmin, isEditing, isLoadingDraft, draft, layer, previewAt, selectedKey, getEntry, resolveForLayer, overrideInLayer, runningCampaign,
    updateSlot, clearStyle, resetSlotInLayer, addCampaign, updateCampaign, duplicateCampaign, removeCampaign, saveState,
    startEditing, stopEditing, publish, revisions, loadRevisions, restoreRevision, uploadImage,
  ]);

  return (
    <SiteRenderContext.Provider value={renderValue}>
      <SiteEditorContext.Provider value={editorValue}>{children}</SiteEditorContext.Provider>
    </SiteRenderContext.Provider>
  );
};

export function useSiteRender(): SiteRenderContextValue {
  const value = useContext(SiteRenderContext);
  if (!value) throw new Error('useSiteRender must be used inside SiteContentProvider');
  return value;
}

export function useSiteEditor(): SiteEditorContextValue {
  const value = useContext(SiteEditorContext);
  if (!value) throw new Error('useSiteEditor must be used inside SiteContentProvider');
  return value;
}
