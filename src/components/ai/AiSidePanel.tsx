import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import type { AiTemplate } from '../../api/aiApi';
import { useAiAssistant, type ResolvedPatch } from '../../contexts/AiAssistantContext';
import { useWorkspaceSignals } from '../../contexts/WorkspaceSignalsContext';
import { AI_TEMPLATE_LABELS, AI_TEMPLATE_QUESTIONS } from '../../config/aiAssistant';
import { useToast } from '../ui/Toast';
import { AiVerdictCard } from './AiVerdictCard';
import { AiDiffPreview } from './AiDiffPreview';
import { HistoryDrawer } from './HistoryDrawer';

interface PreviewState {
  turnId: string;
  index: number;
  title: string;
  patches: ResolvedPatch[];
}

const TEMPLATE_ORDER: AiTemplate[] = ['general_qa', 'listing_check', 'content_check', 'price_advice', 'ads_advice', 'promo_check', 'report_explain'];

const chipClass = 'inline-flex items-center gap-1 h-7 max-w-full px-2.5 rounded-full bg-brand-sand text-[12px] text-brand-ink';
const selectClass = 'h-7 max-w-[180px] pl-2.5 pr-7 rounded-full bg-brand-sand text-[12px] text-brand-ink border-0 outline-none cursor-pointer focus:ring-2 focus:ring-brand-ink/20 appearance-none bg-no-repeat bg-[right_8px_center]';

export const AiSidePanel: React.FC = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { toast } = useToast();
  const { shops, subscription } = useWorkspaceSignals();
  const assistant = useAiAssistant();
  const [question, setQuestion] = useState('');
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const quota = subscription?.aiQuotaMonthly ?? 0;
  const remaining = subscription ? Math.max(0, quota - subscription.aiUsedCount) : null;
  const quotaExceeded = remaining !== null && remaining <= 0;
  const quotaLow = remaining !== null && quota > 0 && remaining / quota <= 0.2 && !quotaExceeded;
  const lastTurn = assistant.turns[assistant.turns.length - 1];
  const scrollKey = `${assistant.turns.length}-${lastTurn?.headline.length ?? 0}-${lastTurn?.status ?? ''}`;
  const suggestions = useMemo(() => AI_TEMPLATE_QUESTIONS[assistant.template], [assistant.template]);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTo({ top: element.scrollHeight, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [scrollKey, reduceMotion]);

  useEffect(() => {
    if (assistant.mode === 'chat') inputRef.current?.focus({ preventScroll: true });
  }, [assistant.mode, assistant.pinnedSelection]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !preview) assistant.closeAssistant();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [assistant, preview]);

  const submit = (preset?: string) => {
    const text = (preset ?? question).trim();
    if (!text || assistant.busy || quotaExceeded) return;
    setQuestion('');
    void assistant.ask(text);
  };

  const copy = async (turnId: string, text: string) => {
    const copied = await assistant.copyText(turnId, text);
    toast(copied ? 'success' : 'warning', copied ? 'Đã sao chép.' : 'Trình duyệt chặn sao chép, hãy bôi đen để chép.');
  };

  const openPreview = (turnId: string, index: number) => {
    const turn = assistant.turns.find((item) => item.id === turnId);
    const suggestion = turn?.interaction?.answer?.suggestions[index];
    if (!suggestion) return;
    setPreview({ turnId, index, title: suggestion.title, patches: assistant.resolveSuggestion(turnId, suggestion) });
  };

  const confirmPreview = () => {
    if (!preview) return;
    const applied = assistant.applySuggestion(preview.turnId, preview.index);
    setPreview(null);
    toast(applied ? 'success' : 'warning', applied ? 'Đã áp dụng vào form. Bấm Lưu để giữ thay đổi, hoặc Hoàn tác trên thẻ.' : 'Không áp dụng được, hãy sao chép bản mới.');
  };

  if (assistant.mode === 'history') {
    return (
      <div data-ai-ignore="" className="h-full">
        <HistoryDrawer onClose={assistant.showChat} onSelectItem={assistant.restore} />
      </div>
    );
  }

  return (
    <aside aria-label="Trợ lý AI" data-ai-ignore="" className="w-full h-full bg-white border-l border-brand-line flex flex-col shadow-[-20px_0_40px_-30px_rgba(20,20,20,0.4)]">
      <header className="h-16 px-4 border-b border-brand-line flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 shrink-0 rounded-[11px] bg-brand-ink text-brand-kraft flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
          </span>
          <div className="min-w-0">
            <p className="font-display text-[16px] font-bold tracking-[-0.01em] text-brand-ink leading-tight">Trợ lý AI</p>
            {remaining !== null && <p className="text-[12px] text-brand-muted tabular-nums">Còn {remaining}/{quota} lượt tháng này</p>}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={assistant.showHistory} aria-label="Lịch sử hỏi AI" title="Lịch sử" className="w-9 h-9 rounded-full text-brand-muted hover:text-brand-ink hover:bg-brand-sand flex items-center justify-center cursor-pointer">
            <span className="material-symbols-outlined text-[20px]">history</span>
          </button>
          <button type="button" onClick={assistant.closeAssistant} aria-label="Đóng Trợ lý AI" className="w-9 h-9 rounded-full text-brand-muted hover:text-brand-ink hover:bg-brand-sand flex items-center justify-center cursor-pointer">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
      </header>

      <div className="px-4 pt-3 pb-3 border-b border-brand-line flex flex-col gap-2.5 shrink-0">
        {assistant.pinnedSelection ? (
          <div className="relative rounded-[14px] bg-brand-paper border-l-[3px] border-brand-kraft pl-3.5 pr-9 py-2.5">
            <p className="text-[11px] font-semibold text-brand-muted mb-0.5">Đoạn đã chọn{assistant.pinnedSelection.truncated ? ' (đã cắt bớt)' : ''}</p>
            <p className="text-[13px] leading-[20px] text-brand-ink line-clamp-3 whitespace-pre-line">{assistant.pinnedSelection.text}</p>
            <button
              type="button"
              onClick={assistant.unpinSelection}
              aria-label="Bỏ đoạn đã chọn"
              className="absolute right-1.5 top-1.5 w-7 h-7 rounded-full text-brand-muted hover:text-brand-ink hover:bg-white flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px]">close</span>
            </button>
          </div>
        ) : (
          <p className="text-[12px] leading-[18px] text-brand-muted">Bôi đen một đoạn hay một con số trên trang rồi bấm Hỏi AI để hỏi đúng chỗ đó.</p>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={chipClass} title="Màn hình">
            <span className="material-symbols-outlined text-[15px] text-brand-muted">web</span>
            {assistant.screenLabel}
          </span>
          {assistant.contextLabel && (
            <span className={chipClass} title={assistant.contextLabel}>
              <span className="material-symbols-outlined text-[15px] text-brand-muted">inventory_2</span>
              <span className="truncate max-w-[170px]">{assistant.contextLabel}</span>
            </span>
          )}
          {shops.length > 0 && (
            <label className="relative inline-flex items-center">
              <span className="sr-only">Gian hàng dùng để tính phí</span>
              <select value={assistant.shopId ?? ''} onChange={(event) => assistant.setShopId(event.target.value || null)} className={selectClass}>
                {shops.map((shop) => (
                  <option key={shop.id} value={shop.id}>
                    {shop.shopName}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined pointer-events-none absolute right-1.5 text-[16px] text-brand-muted">expand_more</span>
            </label>
          )}
          <label className="relative inline-flex items-center">
            <span className="sr-only">Loại tác vụ</span>
            <select value={assistant.template} onChange={(event) => assistant.setTemplate(event.target.value as AiTemplate)} className={selectClass}>
              {TEMPLATE_ORDER.map((template) => (
                <option key={template} value={template}>
                  {AI_TEMPLATE_LABELS[template]}
                </option>
              ))}
            </select>
            <span className="material-symbols-outlined pointer-events-none absolute right-1.5 text-[16px] text-brand-muted">expand_more</span>
          </label>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-5" aria-live="polite">
        {assistant.turns.length === 0 && !quotaExceeded && (
          <div>
            <p className="text-[13px] text-brand-muted mb-2">Gợi ý cho {AI_TEMPLATE_LABELS[assistant.template].toLowerCase()}</p>
            <div className="flex flex-col gap-1.5">
              {suggestions.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => submit(preset)}
                  className="w-full text-left px-3.5 py-2.5 rounded-[14px] border border-brand-line text-[14px] text-brand-ink hover:border-brand-ink/30 hover:bg-brand-paper cursor-pointer transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        )}
        {assistant.turns.map((turn) => (
          <AiVerdictCard
            key={turn.id}
            turn={turn}
            onPreview={(index) => openPreview(turn.id, index)}
            onUndo={() => {
              assistant.undoApply(turn.id);
              toast('info', 'Đã hoàn tác thay đổi.');
            }}
            onCopy={(text) => void copy(turn.id, text)}
            onDismiss={(reason) => assistant.dismiss(turn.id, reason)}
            onFollowUp={(followUp) => submit(followUp)}
            onRetry={() => void assistant.retry(turn.id)}
            onUpgrade={() => navigate('/settings/plans')}
          />
        ))}
      </div>

      <footer className="border-t border-brand-line p-4 shrink-0 flex flex-col gap-2.5">
        {quotaLow && (
          <p className="text-[12px] text-warning">
            Chỉ còn {remaining} lượt.{' '}
            <button type="button" onClick={() => navigate('/settings/plans')} className="font-semibold underline underline-offset-2 cursor-pointer">
              Xem gói lớn hơn
            </button>
          </p>
        )}
        {quotaExceeded ? (
          <div className="rounded-[14px] bg-brand-paper p-3.5">
            <p className="text-[13px] text-brand-ink">
              Đã dùng hết {quota} lượt AI tháng này{subscription?.aiQuotaResetDate ? `, lượt mới có từ ngày ${new Date(subscription.aiQuotaResetDate).toLocaleDateString('vi-VN')}` : ''}.
            </p>
            <button type="button" onClick={() => navigate('/settings/plans')} className="mt-2 h-9 px-4 rounded-full bg-brand-ink text-brand-paper text-[13px] font-semibold cursor-pointer">
              Nâng gói
            </button>
          </div>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
            className="flex items-end gap-2"
          >
            <label className="sr-only" htmlFor="ai-panel-question">
              Câu hỏi cho Trợ lý AI
            </label>
            <textarea
              id="ai-panel-question"
              ref={inputRef}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  submit();
                }
              }}
              rows={1}
              maxLength={1000}
              placeholder={assistant.pinnedSelection ? 'Hỏi về đoạn đã chọn' : 'Hỏi bất cứ điều gì về màn hình này'}
              className="flex-1 max-h-32 min-h-11 px-3.5 py-2.5 rounded-[14px] border border-brand-line bg-white text-[14px] text-brand-ink placeholder:text-brand-muted/70 outline-none resize-none focus:border-brand-ink focus:ring-4 focus:ring-brand-ink/10"
            />
            <button
              type="submit"
              aria-label="Gửi câu hỏi"
              disabled={assistant.busy || !question.trim()}
              className="w-11 h-11 shrink-0 rounded-full bg-brand-ink text-brand-paper flex items-center justify-center hover:bg-[#2E2924] disabled:opacity-40 cursor-pointer"
            >
              {assistant.busy ? (
                <motion.span
                  className="w-4 h-4 border-2 border-current border-t-transparent rounded-full"
                  animate={reduceMotion ? undefined : { rotate: 360 }}
                  transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                />
              ) : (
                <span className="material-symbols-outlined text-[20px]">arrow_upward</span>
              )}
            </button>
          </form>
        )}
      </footer>

      <AiDiffPreview
        open={preview !== null}
        title={preview ? `Xem trước: ${preview.title}` : ''}
        patches={preview?.patches ?? []}
        onConfirm={confirmPreview}
        onCopy={(text) => preview && void copy(preview.turnId, text)}
        onClose={() => setPreview(null)}
      />
    </aside>
  );
};
