import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Check, CloudOff, Eye, History, Loader2, LogOut, Megaphone, PenLine } from 'lucide-react';
import { useSiteEditor } from '../../contexts/SiteContentContext';
import { campaignStatus } from '../../services/siteContent';
import type { EditLayer } from '../../types/site';
import { SlotPanel } from './editor/SlotPanel';
import { CampaignManager } from './editor/CampaignManager';
import { RevisionDrawer } from './editor/RevisionDrawer';
import { PublishDialog } from './editor/PublishDialog';
import { CAMPAIGN_STATUS_LABEL } from './editor/campaignLabels';
import { toLocalInput, fromLocalInput } from './editor/fields';

type OpenDialog = 'campaigns' | 'history' | 'publish' | null;

interface HoverState {
  key: string;
  label: string;
  top: number;
  left: number;
}

const EDITOR_ROOT = '[data-site-editor]';
const SLOT_SELECTOR = '[data-slot]';
const BASE_LAYER_VALUE = 'base';

function slotElements(key: string): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="${CSS.escape(key)}"]`));
}

function parentSlotKey(key: string): string | null {
  const element = slotElements(key)[0];
  const parent = element?.parentElement?.closest<HTMLElement>(SLOT_SELECTOR);
  return parent?.dataset.slot ?? null;
}

function layerValue(layer: EditLayer): string {
  return layer.type === 'base' ? BASE_LAYER_VALUE : layer.campaignId;
}

const SaveIndicator: React.FC<{ state: ReturnType<typeof useSiteEditor>['saveState'] }> = ({ state }) => {
  if (state === 'saving') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-brand-paper/70">
        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
        Đang lưu nháp
      </span>
    );
  }
  if (state === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-[#FFB4A8]">
        <CloudOff className="w-3.5 h-3.5" aria-hidden="true" />
        Chưa lưu được
      </span>
    );
  }
  if (state === 'saved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-brand-paper/70">
        <Check className="w-3.5 h-3.5" aria-hidden="true" />
        Đã lưu nháp
      </span>
    );
  }
  return <span className="hidden 2xl:inline text-[12px] text-brand-paper/60">Bấm vào phần cần sửa</span>;
};

const toolbarButton =
  'inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] font-medium text-brand-paper/90 hover:bg-white/10 cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-paper';

const EditingSurface: React.FC = () => {
  const editor = useSiteEditor();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [hover, setHover] = useState<HoverState | null>(null);
  const { selectedKey, select, previewAt, getEntry } = editor;
  const isPreviewing = previewAt !== null;

  useEffect(() => {
    const root = document.documentElement;
    if (isPreviewing) delete root.dataset.siteEditing;
    else root.dataset.siteEditing = 'true';
    document.body.style.paddingBottom = '96px';
    return () => {
      delete root.dataset.siteEditing;
      document.body.style.paddingBottom = '';
    };
  }, [isPreviewing]);

  useEffect(() => {
    if (isPreviewing) return;
    let hovered: HTMLElement | null = null;
    const clearHover = () => {
      hovered?.removeAttribute('data-slot-hover');
      hovered = null;
      setHover(null);
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target || target.closest(EDITOR_ROOT)) return;
      const slot = target.closest<HTMLElement>(SLOT_SELECTOR);
      if (slot?.dataset.slot) {
        event.preventDefault();
        event.stopPropagation();
        select(slot.dataset.slot);
        return;
      }
      if (target.closest('a, button[type="submit"]')) event.preventDefault();
    };
    const onSubmit = (event: Event) => {
      const target = event.target as Element | null;
      if (target && !target.closest(EDITOR_ROOT)) event.preventDefault();
    };
    const onOver = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target || target.closest(EDITOR_ROOT)) return;
      const slot = target.closest<HTMLElement>(SLOT_SELECTOR);
      if (slot === hovered) return;
      hovered?.removeAttribute('data-slot-hover');
      hovered = slot;
      if (!slot?.dataset.slot) {
        setHover(null);
        return;
      }
      slot.setAttribute('data-slot-hover', 'true');
      const rect = slot.getBoundingClientRect();
      setHover({
        key: slot.dataset.slot,
        label: getEntry(slot.dataset.slot)?.meta.label ?? slot.dataset.slot,
        top: Math.max(8, rect.top - 30),
        left: Math.max(8, Math.min(rect.left, window.innerWidth - 260)),
      });
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') select(null);
    };
    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmit, true);
    document.addEventListener('mouseover', onOver, true);
    document.addEventListener('scroll', clearHover, true);
    window.addEventListener('keydown', onKey);
    return () => {
      clearHover();
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('submit', onSubmit, true);
      document.removeEventListener('mouseover', onOver, true);
      document.removeEventListener('scroll', clearHover, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [isPreviewing, select, getEntry]);

  useEffect(() => {
    if (!selectedKey || isPreviewing) return;
    const elements = slotElements(selectedKey);
    elements.forEach((element) => element.setAttribute('data-slot-selected', 'true'));
    return () => elements.forEach((element) => element.removeAttribute('data-slot-selected'));
  });

  const campaigns = editor.draft?.campaigns ?? [];
  const now = new Date();
  const currentCampaign = editor.layer.type === 'campaign'
    ? campaigns.find((campaign) => editor.layer.type === 'campaign' && campaign.id === editor.layer.campaignId)
    : undefined;
  const layerLabel = currentCampaign ? `Chiến dịch ${currentCampaign.name}` : 'Mặc định (lâu dài)';

  const changeLayer = (value: string) => {
    select(null);
    editor.setLayer(value === BASE_LAYER_VALUE ? { type: 'base' } : { type: 'campaign', campaignId: value });
  };

  const selectParent = useCallback(() => {
    if (!selectedKey) return;
    const parent = parentSlotKey(selectedKey);
    if (parent) select(parent);
  }, [selectedKey, select]);

  return (
    <>
      {hover && !selectedKey && (
        <div
          data-site-editor=""
          className="pointer-events-none fixed z-[85] rounded-full bg-brand-accent px-2.5 py-1 text-[12px] font-semibold text-white shadow-lg font-brand"
          style={{ top: hover.top, left: hover.left }}
        >
          {hover.label}
        </div>
      )}

      {selectedKey && !isPreviewing && (
        <SlotPanel
          key={`${selectedKey}-${layerValue(editor.layer)}`}
          slotKey={selectedKey}
          layerLabel={layerLabel}
          onClose={() => select(null)}
          onSelectParent={selectParent}
          hasParent={parentSlotKey(selectedKey) !== null}
        />
      )}

      <div
        data-site-editor=""
        role="toolbar"
        aria-label="Công cụ chỉnh sửa trang"
        className="fixed z-[95] bottom-4 left-1/2 -translate-x-1/2 w-[calc(100vw-32px)] max-w-[1180px] rounded-[20px] bg-brand-ink text-brand-paper shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] font-brand"
      >
        {isPreviewing && (
          <p className="px-4 pt-2.5 text-[12px] text-[#FFD9A8]">
            Đang xem trước trang vào {previewAt.toLocaleString('vi-VN')}. Tắt xem trước để tiếp tục sửa.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
          <span className="inline-flex items-center gap-2 pl-1 pr-2 text-[13px] font-semibold">
            <span className="w-2 h-2 rounded-full bg-brand-red" aria-hidden="true" />
            <span className="sr-only">Chỉnh sửa trang</span>
          </span>

          <label className="inline-flex items-center gap-2 h-9 pl-3 pr-1 rounded-full bg-white/10 text-[13px]">
            <span className="text-brand-paper/70">Đang sửa</span>
            <select
              value={layerValue(editor.layer)}
              onChange={(event) => changeLayer(event.target.value)}
              disabled={isPreviewing}
              className="h-7 max-w-[210px] rounded-full bg-brand-paper text-brand-ink px-2 text-[13px] font-medium cursor-pointer disabled:opacity-50"
            >
              <option value={BASE_LAYER_VALUE}>Nội dung lâu dài (mặc định)</option>
              {campaigns.map((campaign) => (
                <option key={campaign.id} value={campaign.id}>
                  {campaign.name} ({CAMPAIGN_STATUS_LABEL[campaignStatus(campaign, now)]})
                </option>
              ))}
            </select>
          </label>

          <button type="button" className={toolbarButton} onClick={() => setDialog('campaigns')}>
            <Megaphone className="w-4 h-4" aria-hidden="true" />
            Chiến dịch
          </button>

          {isPreviewing ? (
            <span className="inline-flex items-center gap-1.5 h-9 pl-3 pr-1 rounded-full bg-[#FFD9A8]/15">
              <CalendarClock className="w-4 h-4 text-[#FFD9A8]" aria-hidden="true" />
              <input
                type="datetime-local"
                aria-label="Thời điểm xem trước"
                value={toLocalInput(previewAt.toISOString())}
                onChange={(event) => {
                  const iso = fromLocalInput(event.target.value);
                  if (iso) editor.setPreviewAt(new Date(iso));
                }}
                className="h-7 rounded-full bg-brand-paper text-brand-ink px-2 text-[13px]"
              />
              <button type="button" className="h-7 px-3 rounded-full bg-brand-paper text-brand-ink text-[12px] font-semibold cursor-pointer" onClick={() => editor.setPreviewAt(null)}>
                Tắt xem trước
              </button>
            </span>
          ) : (
            <button type="button" className={toolbarButton} onClick={() => { select(null); editor.setPreviewAt(new Date()); }}>
              <Eye className="w-4 h-4" aria-hidden="true" />
              Xem theo ngày
            </button>
          )}

          <button type="button" className={toolbarButton} onClick={() => setDialog('history')}>
            <History className="w-4 h-4" aria-hidden="true" />
            Lịch sử
          </button>

          <span className="flex-1 min-w-[12px]" />
          <SaveIndicator state={editor.saveState} />

          <button
            type="button"
            onClick={() => setDialog('publish')}
            className="inline-flex items-center h-9 px-4 rounded-full bg-brand-accent text-white text-[13px] font-semibold hover:bg-brand-accent-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-paper"
          >
            Xuất bản
          </button>
          <button type="button" className={toolbarButton} onClick={() => editor.stopEditing()} aria-label="Thoát chế độ chỉnh sửa">
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Thoát
          </button>
        </div>
      </div>

      {dialog === 'campaigns' && <CampaignManager onClose={() => setDialog(null)} />}
      {dialog === 'history' && <RevisionDrawer onClose={() => setDialog(null)} />}
      {dialog === 'publish' && <PublishDialog onClose={() => setDialog(null)} />}
    </>
  );
};

export const AdminEditor: React.FC = () => {
  const editor = useSiteEditor();
  if (!editor.isAdmin) return null;
  if (editor.isEditing) return <EditingSurface />;
  return (
    <button
      type="button"
      data-site-editor=""
      onClick={() => editor.startEditing()}
      disabled={editor.isLoadingDraft}
      className="fixed z-[95] bottom-5 right-5 inline-flex items-center gap-2 h-12 pl-4 pr-5 rounded-full bg-brand-ink text-brand-paper text-[14px] font-semibold font-brand shadow-[0_18px_40px_-16px_rgba(0,0,0,0.7)] hover:bg-black cursor-pointer disabled:opacity-70"
    >
      {editor.isLoadingDraft ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <PenLine className="w-4 h-4" aria-hidden="true" />}
      Chỉnh sửa trang
    </button>
  );
};
