import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../../contexts/AuthContext';
import { aiApi, type AiInteractionResponse } from '../../api/aiApi';
import { billingApi, type SubscriptionResponse } from '../../api/billingApi';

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
  'Đoạn này đã đúng quy định sàn chưa?',
  'Có thể viết lại hay hơn không?',
  'Còn thiếu từ khoá nào?',
  'Giá này có hợp lý không?',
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
  const { workspace } = useContext(AuthContext);
  const [question, setQuestion] = useState('');
  const [state, setState] = useState<DockState>(initialInteraction ? 'result' : 'idle');
  const [result, setResult] = useState<AiInteractionResponse | null>(initialInteraction ?? null);
  const [errorMessage, setErrorMessage] = useState('');
  const [subscription, setSubscription] = useState<SubscriptionResponse | null>(null);

  useEffect(() => {
    if (!workspace) return;
    billingApi.getSubscription(workspace.id).then(res => setSubscription(res.data.data)).catch(() => {});
  }, [workspace]);

  useEffect(() => {
    if (initialInteraction) {
      setResult(initialInteraction);
      setState('result');
    }
  }, [initialInteraction]);

  const remaining = subscription ? subscription.aiQuotaMonthly - subscription.aiUsedCount : null;
  const quotaMax = subscription?.aiQuotaMonthly ?? 0;
  const usedPct = subscription ? (subscription.aiUsedCount / quotaMax) * 100 : 0;
  const isQuotaExceeded = remaining !== null && remaining <= 0;

  const handleAsk = async (q?: string) => {
    const finalQuestion = q ?? question;
    if (!finalQuestion.trim() || !workspace) return;
    setState('loading');
    setErrorMessage('');
    try {
      const res = await aiApi.askAi(workspace.id, {
        productId: productId || undefined,
        shopId: shopId || undefined,
        contextLabel,
        selectedText,
        userQuestion: finalQuestion,
      });
      setResult(res.data.data);
      setState('result');
      if (subscription) {
        setSubscription({ ...subscription, aiUsedCount: subscription.aiUsedCount + 1 });
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number } };
      if (axiosErr.response?.status === 429) {
        setErrorMessage('Bạn đã dùng hết lượt AI tháng này.');
      } else {
        setErrorMessage('Chưa kiểm tra được lúc này. Câu hỏi của bạn đã được giữ lại, không bị trừ lượt.');
      }
      setState('error');
    }
  };

  const handleAction = async (action: 'applied' | 'copied' | 'dismissed') => {
    if (!result) return;
    if (action === 'copied' && result.aiSuggestion) {
      await navigator.clipboard.writeText(result.aiSuggestion);
    }
    if (action === 'applied' && result.aiSuggestion && onApply) {
      onApply(result.aiSuggestion);
    }
    try {
      await aiApi.updateAction(result.id, action);
    } catch { /* silent */ }
    if (action === 'dismissed') {
      setResult(null);
      setState('idle');
      setQuestion('');
    }
  };

  const verdictConfig: Record<string, { label: string; color: string; bg: string; icon: string }> = {
    ok: { label: 'Chuẩn', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', icon: 'check_circle' },
    needs_improvement: { label: 'Cần cải thiện', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200', icon: 'warning' },
    risky: { label: 'Có rủi ro', color: 'text-red-700', bg: 'bg-red-50 border-red-200', icon: 'dangerous' },
  };

  return (
    <div className="w-[400px] bg-white border-l border-[#E4E1F0] flex flex-col h-full shadow-lg">
      {/* Header */}
      <div className="h-14 px-4 border-b border-[#E4E1F0] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#5B3FD9] text-white flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-[17px]">bolt</span>
          </div>
          <span className="font-['Be_Vietnam_Pro'] text-[15px] text-[#1b1735] font-semibold">Trợ lý AI</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onOpenHistory} title="Lịch sử" className="w-8 h-8 rounded-lg text-[#6B6785] hover:text-[#1b1735] hover:bg-[#f1ebff] flex items-center justify-center transition-colors">
            <span className="material-symbols-outlined text-[18px]">schedule</span>
          </button>
          <button onClick={onClose} title="Đóng" className="w-8 h-8 rounded-lg text-[#6B6785] hover:text-[#1b1735] hover:bg-[#f1ebff] flex items-center justify-center transition-colors">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        {/* Context chip */}
        {contextLabel && (
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#f7f1ff] text-[#484555] font-['Inter'] text-[12px] border border-[#E4E1F0]">
            <span className="material-symbols-outlined text-[16px] text-[#5B3FD9]">sell</span>
            <span className="truncate">Đang xem: {contextLabel}</span>
          </div>
        )}

        {/* Selected text quote */}
        {selectedText && (
          <div className="pl-3 pr-3 py-2.5 rounded-r-lg bg-[#5B3FD9]/5 border-l-4 border-l-[#5B3FD9]">
            <p className="font-['Inter'] text-[12px] text-[#1b1735] leading-snug line-clamp-3">
              "{selectedText}"
            </p>
          </div>
        )}

        {/* Loading state */}
        {state === 'loading' && (
          <div className="flex flex-col gap-3 py-4">
            <div className="flex flex-col gap-2">
              <div className="h-3 bg-[#f1ebff] rounded animate-pulse w-full" />
              <div className="h-3 bg-[#f1ebff] rounded animate-pulse w-4/5" />
              <div className="h-3 bg-[#f1ebff] rounded animate-pulse w-3/5" />
            </div>
            <p className="font-['Inter'] text-[12px] text-[#6B6785]">Đang kiểm tra...</p>
          </div>
        )}

        {/* Error state */}
        {state === 'error' && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-red-600">error</span>
              <span className="font-['Be_Vietnam_Pro'] text-[14px] font-semibold text-red-800">
                {errorMessage.includes('hết lượt') ? 'Hết lượt AI' : 'Chưa kiểm tra được lúc này'}
              </span>
            </div>
            <p className="font-['Inter'] text-[13px] text-red-700">{errorMessage}</p>
            {errorMessage.includes('hết lượt') ? (
              <button className="h-9 px-4 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[13px] font-semibold hover:bg-[#431dc1] transition-colors">
                Nâng gói
              </button>
            ) : (
              <button onClick={() => handleAsk()} className="h-9 px-4 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[13px] font-semibold hover:bg-[#431dc1] transition-colors">
                Thử lại
              </button>
            )}
          </div>
        )}

        {/* Result state */}
        {state === 'result' && result && (
          <div className="flex flex-col gap-4">
            {/* User question bubble */}
            <div className="self-end max-w-[85%] px-3.5 py-2.5 rounded-xl rounded-br-sm bg-[#5B3FD9] text-white">
              <p className="font-['Inter'] text-[13px]">{result.userQuestion}</p>
            </div>

            {/* AI result card */}
            <div className="bg-white rounded-xl border border-[#E4E1F0] p-4 flex flex-col gap-3 shadow-sm">
              {result.verdict && (
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold border w-fit ${verdictConfig[result.verdict]?.bg} ${verdictConfig[result.verdict]?.color}`}>
                  <span className="material-symbols-outlined text-[16px]">{verdictConfig[result.verdict]?.icon}</span>
                  {verdictConfig[result.verdict]?.label}
                </span>
              )}

              {result.aiReason && (
                <div>
                  <span className="font-['Inter'] text-[12px] font-semibold text-[#1b1735] block mb-1">Lý do:</span>
                  <p className="font-['Inter'] text-[13px] text-[#484555] leading-relaxed">{result.aiReason}</p>
                </div>
              )}

              {result.aiSuggestion && (
                <div>
                  <span className="font-['Inter'] text-[12px] font-semibold text-[#1b1735] block mb-1">Gợi ý:</span>
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <p className="font-['Inter'] text-[13px] text-emerald-800 leading-relaxed">{result.aiSuggestion}</p>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex items-center gap-2 pt-1">
                {result.aiSuggestion && (
                  <>
                    <button onClick={() => handleAction('applied')} className="h-8 px-3 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[12px] font-semibold hover:bg-[#431dc1] transition-colors flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">check</span>
                      Áp dụng
                    </button>
                    <button onClick={() => handleAction('copied')} className="h-8 px-3 rounded-lg bg-white border border-[#E4E1F0] text-[#484555] font-['Inter'] text-[12px] font-semibold hover:bg-gray-50 transition-colors flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">content_copy</span>
                      Sao chép
                    </button>
                  </>
                )}
                <button onClick={() => handleAction('dismissed')} className="h-8 px-3 rounded-lg bg-white border border-[#E4E1F0] text-[#6B6785] font-['Inter'] text-[12px] font-medium hover:bg-gray-50 transition-colors">
                  Bỏ qua
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Idle: suggested questions */}
        {state === 'idle' && !isQuotaExceeded && (
          <div className="flex flex-col gap-1">
            {SUGGESTED_QUESTIONS.map((sq) => (
              <button key={sq} onClick={() => { setQuestion(sq); handleAsk(sq); }} className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-[#f7f1ff] transition-colors flex items-center gap-2 border-b border-[#E4E1F0]/60 last:border-0">
                <span className="material-symbols-outlined text-[16px] text-[#5B3FD9]">chat_bubble_outline</span>
                <span className="font-['Inter'] text-[13px] text-[#484555]">{sq}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Footer: input + quota */}
      <div className="border-t border-[#E4E1F0] p-4 flex flex-col gap-3 shrink-0 bg-white">
        {/* Quota warning at 80% */}
        {usedPct >= 80 && !isQuotaExceeded && subscription && (
          <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between">
            <span className="font-['Inter'] text-[12px] text-amber-700">
              Bạn đã dùng {subscription.aiUsedCount}/{quotaMax} lượt tháng này
            </span>
          </div>
        )}

        {/* Quota exceeded */}
        {isQuotaExceeded && subscription && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex flex-col gap-2">
            <p className="font-['Inter'] text-[13px] text-red-700">
              Bạn đã dùng hết {quotaMax} lượt AI tháng này. Lượt mới được cấp lại ngày {subscription.aiQuotaResetDate}.
            </p>
            <button className="h-8 px-3 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[12px] font-semibold hover:bg-[#431dc1] w-fit">
              Nâng gói
            </button>
          </div>
        )}

        {/* Input */}
        {!isQuotaExceeded && (
          <div className="flex items-center gap-2">
            <input
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAsk()}
              placeholder="Đặt câu hỏi..."
              className="flex-1 h-10 px-3 rounded-lg border border-[#E4E1F0] font-['Inter'] text-[14px] text-[#1b1735] focus:border-[#5B3FD9] focus:ring-1 focus:ring-[#5B3FD9] outline-none"
              disabled={state === 'loading'}
            />
            <button
              onClick={() => handleAsk()}
              disabled={state === 'loading' || !question.trim()}
              className="h-10 w-10 rounded-lg bg-[#5B3FD9] text-white flex items-center justify-center hover:bg-[#431dc1] transition-colors disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">send</span>
            </button>
          </div>
        )}

        {/* Remaining quota */}
        {remaining !== null && !isQuotaExceeded && (
          <div className="flex items-center justify-center">
            <span className="font-['Inter'] text-[11px] text-[#6B6785]">
              Còn {remaining}/{quotaMax} lượt tháng này
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
