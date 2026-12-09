import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { AiInteractionResponse } from '../../api/aiApi';
import { useAiCopilot } from '../../hooks/useAiCopilot';
import { useWorkspaceSignals } from '../../contexts/WorkspaceSignalsContext';
import { VERDICT } from './aiVerdict';

interface AiCopilotDockProps {
  selectedText: string;
  contextLabel?: string;
  productId?: string;
  shopId?: string;
  onClose: () => void;
  onApply?: (suggestion: string) => void;
  onOpenHistory: () => void;
  interaction?: AiInteractionResponse | null;
}

type DockState = 'idle' | 'loading' | 'result' | 'error';

const SUGGESTED_QUESTIONS = [
  'Đoạn này có vi phạm luật sàn không?',
  'Viết lại cho hấp dẫn hơn, giữ đúng thông tin',
  'Còn thiếu từ khóa nào khách hay tìm?',
  'Giá này có hợp lý so với thị trường không?',
];

export const AiCopilotDock: React.FC<AiCopilotDockProps> = ({
  selectedText,
  contextLabel,
  productId,
  shopId,
  onClose,
  onApply,
  onOpenHistory,
  interaction: initialInteraction,
}) => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { ask, recordAction } = useAiCopilot();
  const { subscription, refreshSubscription } = useWorkspaceSignals();
  const [question, setQuestion] = useState('');
  const [state, setState] = useState<DockState>(initialInteraction ? 'result' : 'idle');
  const [result, setResult] = useState<AiInteractionResponse | null>(initialInteraction ?? null);
  const [failure, setFailure] = useState<'quota' | 'failed' | null>(null);
  const [lastQuestion, setLastQuestion] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (initialInteraction) {
      setResult(initialInteraction);
      setState('result');
    }
  }, [initialInteraction]);

  useEffect(() => {
    if (!feedback) return;
    const handle = window.setTimeout(() => setFeedback(null), 2200);
    return () => window.clearTimeout(handle);
  }, [feedback]);

  const quota = subscription?.aiQuotaMonthly ?? 0;
  const remaining = subscription ? Math.max(0, quota - subscription.aiUsedCount) : null;
  const quotaExceeded = remaining !== null && remaining <= 0;
  const quotaLow = remaining !== null && quota > 0 && remaining / quota <= 0.2 && !quotaExceeded;

  const handleAsk = async (preset?: string) => {
    const finalQuestion = (preset ?? question).trim();
    if (!finalQuestion || state === 'loading') return;
    setLastQuestion(finalQuestion);
    setState('loading');
    setFailure(null);
    const outcome = await ask({ productId: productId || undefined, shopId: shopId || undefined, contextLabel, selectedText, userQuestion: finalQuestion });
    if (outcome.ok) {
      setResult(outcome.interaction);
      setState('result');
      setQuestion('');
      void refreshSubscription();
    } else {
      setFailure(outcome.reason);
      setState('error');
    }
  };

  const handleAction = async (action: 'applied' | 'copied' | 'dismissed') => {
    if (!result) return;
    if (action === 'copied' && result.aiSuggestion) {
      try {
        await navigator.clipboard.writeText(result.aiSuggestion);
        setFeedback('Đã sao chép gợi ý');
      } catch {
        setFeedback('Trình duyệt chặn sao chép, hãy bôi đen để chép');
      }
    }
    if (action === 'applied' && result.aiSuggestion && onApply) {
      onApply(result.aiSuggestion);
      setFeedback('Đã thay vào ô mô tả, nhớ bấm Lưu');
    }
    void recordAction(result.id, action);
    if (action === 'dismissed') {
      setResult(null);
      setState('idle');
    }
  };

  const verdict = result?.verdict ? VERDICT[result.verdict] : null;

  return (
    <aside aria-label="Trợ lý AI" className="w-full h-full bg-white border-l border-brand-line flex flex-col shadow-[-20px_0_40px_-30px_rgba(20,20,20,0.4)]">
      <header className="h-16 px-4 border-b border-brand-line flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-[11px] bg-brand-ink text-brand-kraft flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
          </span>
          <div>
            <p className="font-display text-[16px] font-bold tracking-[-0.01em] text-brand-ink leading-tight">Trợ lý AI</p>
            {remaining !== null && <p className="text-[12px] text-brand-muted tabular-nums">Còn {remaining}/{quota} lượt tháng này</p>}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={onOpenHistory} aria-label="Lịch sử hỏi AI" title="Lịch sử" className="w-9 h-9 rounded-full text-brand-muted hover:text-brand-ink hover:bg-brand-sand flex items-center justify-center cursor-pointer">
            <span className="material-symbols-outlined text-[20px]">history</span>
          </button>
          <button type="button" onClick={onClose} aria-label="Đóng Trợ lý AI" className="w-9 h-9 rounded-full text-brand-muted hover:text-brand-ink hover:bg-brand-sand flex items-center justify-center cursor-pointer">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4" aria-live="polite">
        {contextLabel && (
          <p className="flex items-center gap-2 text-[13px] text-brand-muted">
            <span className="material-symbols-outlined text-[17px]">sell</span>
            <span className="truncate">{contextLabel}</span>
          </p>
        )}

        {selectedText && (
          <blockquote className="rounded-[14px] bg-brand-paper border-l-[3px] border-brand-kraft px-3.5 py-3 text-[13px] leading-[20px] text-brand-ink line-clamp-4">
            {selectedText}
          </blockquote>
        )}

        {state === 'idle' && !quotaExceeded && (
          <div>
            <p className="text-[13px] text-brand-muted mb-2">{selectedText ? 'Hỏi nhanh về đoạn đã chọn' : 'Bạn có thể hỏi'}</p>
            <div className="flex flex-col gap-1.5">
              {SUGGESTED_QUESTIONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleAsk(preset)}
                  className="w-full text-left px-3.5 py-2.5 rounded-[14px] border border-brand-line text-[14px] text-brand-ink hover:border-brand-ink/30 hover:bg-brand-paper cursor-pointer transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        )}

        {state === 'loading' && (
          <div className="flex flex-col gap-3">
            <div className="self-end max-w-[85%] px-3.5 py-2.5 rounded-[16px] rounded-br-[6px] bg-brand-ink text-brand-paper text-[14px]">{lastQuestion}</div>
            <div className="rounded-[16px] border border-brand-line p-4 flex items-center gap-3">
              <span className="flex gap-1" aria-hidden="true">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    className="w-2 h-2 rounded-full bg-brand-kraft"
                    animate={reduceMotion ? { opacity: 0.6 } : { opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                    transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.15 }}
                  />
                ))}
              </span>
              <span className="text-[14px] text-brand-muted">Đang đọc luật sàn và nội dung của bạn</span>
            </div>
          </div>
        )}

        {state === 'error' && (
          <div className="rounded-[16px] bg-error-container/60 p-4">
            <p className="text-[14px] font-semibold text-on-error-container">{failure === 'quota' ? 'Bạn đã dùng hết lượt AI tháng này' : 'Chưa trả lời được lúc này'}</p>
            <p className="mt-1 text-[13px] text-on-error-container/80">
              {failure === 'quota' ? 'Nâng gói để dùng tiếp ngay, hoặc chờ lượt mới đầu tháng sau.' : 'Câu hỏi vẫn được giữ lại và không bị trừ lượt. Thử lại sau vài giây.'}
            </p>
            <button
              type="button"
              onClick={() => (failure === 'quota' ? navigate('/settings/plans') : handleAsk(lastQuestion))}
              className="mt-3 h-9 px-4 rounded-full bg-brand-ink text-brand-paper text-[13px] font-semibold cursor-pointer"
            >
              {failure === 'quota' ? 'Xem gói' : 'Thử lại'}
            </button>
          </div>
        )}

        {state === 'result' && result && (
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3">
            <div className="self-end max-w-[85%] px-3.5 py-2.5 rounded-[16px] rounded-br-[6px] bg-brand-ink text-brand-paper text-[14px]">{result.userQuestion}</div>
            <div className="rounded-[18px] border border-brand-line p-4 flex flex-col gap-3">
              {verdict && (
                <span className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[13px] font-semibold w-fit ${verdict.className}`}>
                  <span className="material-symbols-outlined text-[17px]">{verdict.icon}</span>
                  {verdict.label}
                </span>
              )}
              {result.aiReason && <p className="text-[14px] leading-[22px] text-brand-ink">{result.aiReason}</p>}
              {result.aiSuggestion && (
                <div className="rounded-[14px] bg-brand-paper p-3.5">
                  <p className="text-[12px] font-semibold text-brand-muted mb-1">Gợi ý viết lại</p>
                  <p className="text-[14px] leading-[22px] text-brand-ink whitespace-pre-line">{result.aiSuggestion}</p>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {result.aiSuggestion && onApply && (
                  <button type="button" onClick={() => handleAction('applied')} className="h-9 px-4 rounded-full bg-brand-ink text-brand-paper text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-[#2E2924]">
                    <span className="material-symbols-outlined text-[17px]">check</span>
                    Dùng gợi ý này
                  </button>
                )}
                {result.aiSuggestion && (
                  <button type="button" onClick={() => handleAction('copied')} className="h-9 px-4 rounded-full border border-brand-line text-[13px] font-semibold text-brand-ink flex items-center gap-1.5 cursor-pointer hover:border-brand-ink/40">
                    <span className="material-symbols-outlined text-[17px]">content_copy</span>
                    Sao chép
                  </button>
                )}
                <button type="button" onClick={() => handleAction('dismissed')} className="h-9 px-3 rounded-full text-[13px] font-semibold text-brand-muted hover:text-brand-ink cursor-pointer">
                  Hỏi câu khác
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {feedback && (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mx-4 mb-2 rounded-full bg-brand-ink text-brand-paper text-[13px] px-4 py-2 text-center"
            role="status"
          >
            {feedback}
          </motion.p>
        )}
      </AnimatePresence>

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
              void handleAsk();
            }}
            className="flex items-end gap-2"
          >
            <label className="sr-only" htmlFor="ai-dock-question">
              Câu hỏi cho Trợ lý AI
            </label>
            <textarea
              id="ai-dock-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void handleAsk();
                }
              }}
              rows={1}
              placeholder="Hỏi bất cứ điều gì về sản phẩm này"
              disabled={state === 'loading'}
              className="flex-1 max-h-32 min-h-11 px-3.5 py-2.5 rounded-[14px] border border-brand-line bg-white text-[14px] text-brand-ink placeholder:text-brand-muted/70 outline-none resize-none focus:border-brand-ink focus:ring-4 focus:ring-brand-ink/10 disabled:opacity-60"
            />
            <button
              type="submit"
              aria-label="Gửi câu hỏi"
              disabled={state === 'loading' || !question.trim()}
              className="w-11 h-11 shrink-0 rounded-full bg-brand-ink text-brand-paper flex items-center justify-center hover:bg-[#2E2924] disabled:opacity-40 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_upward</span>
            </button>
          </form>
        )}
      </footer>
    </aside>
  );
};
