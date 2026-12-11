import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { AiAnswer, AiAnswerMetric, AiInteractionResponse } from '../../api/aiApi';
import type { AiTurn } from '../../contexts/AiAssistantContext';
import { AI_CONFIDENCE_LABELS, AI_DISMISS_REASONS, AI_METRIC_LABELS, evidenceLabel } from '../../config/aiAssistant';
import { formatCount, formatVnd } from '../../utils/format';
import { VERDICT } from './aiVerdict';

interface AiVerdictCardProps {
  turn: AiTurn;
  onPreview: (index: number) => void;
  onUndo: () => void;
  onCopy: (text: string) => void;
  onDismiss: (reason: string) => void;
  onFollowUp: (question: string) => void;
  onRetry: () => void;
  onUpgrade: () => void;
}

const decimalFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

function formatMetric(metric: AiAnswerMetric): string {
  if (metric.unit === 'VND') return formatVnd(metric.value);
  if (metric.unit === '%') return `${decimalFormatter.format(metric.value)}%`;
  if (metric.unit === 'x') return `${decimalFormatter.format(metric.value)}x`;
  return `${formatCount(metric.value)} ${metric.unit}`;
}

function legacyAnswer(interaction: AiInteractionResponse): AiAnswer {
  return {
    verdict: interaction.verdict ?? 'ok',
    headline: interaction.headline ?? interaction.aiReason ?? '',
    reasons: [],
    metrics: [],
    suggestions: interaction.aiSuggestion
      ? [{ title: 'Gợi ý viết lại', rationale: '', patch: [{ field: 'selected_text', from: interaction.selectedText, to: interaction.aiSuggestion }], impact_vnd: null }]
      : [],
    confidence: interaction.confidence ?? 'medium',
    rule_refs: [],
    follow_ups: [],
  };
}

const FAILURE_COPY: Record<string, { title: string; body: string; action: 'retry' | 'upgrade' | null }> = {
  quota: { title: 'Bạn đã dùng hết lượt AI tháng này', body: 'Nâng gói để dùng tiếp ngay, hoặc chờ lượt mới đầu kỳ sau.', action: 'upgrade' },
  locked: { title: 'Gói hiện tại chưa mở tính năng này', body: 'Xem các gói để mở thêm dữ liệu cho Trợ lý AI.', action: 'upgrade' },
  unavailable: { title: 'AI chưa trả lời được lúc này', body: 'Câu hỏi không bị trừ lượt. Thử lại sau vài giây.', action: 'retry' },
  failed: { title: 'Có lỗi khi gửi câu hỏi', body: 'Kiểm tra kết nối mạng rồi thử lại.', action: 'retry' },
};

export const AiVerdictCard: React.FC<AiVerdictCardProps> = ({ turn, onPreview, onUndo, onCopy, onDismiss, onFollowUp, onRetry, onUpgrade }) => {
  const reduceMotion = useReducedMotion();
  const [choosingReason, setChoosingReason] = useState(false);

  const questionBubble = (
    <div className="self-end max-w-[88%] px-3.5 py-2.5 rounded-[16px] rounded-br-[6px] bg-brand-ink text-brand-paper text-[14px] leading-[21px] whitespace-pre-line">{turn.question}</div>
  );

  if (turn.status === 'streaming') {
    return (
      <div className="flex flex-col gap-3">
        {questionBubble}
        <div className="rounded-[18px] border border-brand-line p-4 flex flex-col gap-2.5" aria-busy="true">
          <span className="inline-flex items-center gap-2 text-[13px] text-brand-muted">
            <span className="flex gap-1" aria-hidden="true">
              {[0, 1, 2].map((dot) => (
                <motion.span
                  key={dot}
                  className="w-1.5 h-1.5 rounded-full bg-brand-kraft"
                  animate={reduceMotion ? { opacity: 0.7 } : { opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.15 }}
                />
              ))}
            </span>
            {turn.headline ? 'Đang viết câu trả lời' : 'Đang đọc dữ liệu shop'}
          </span>
          {turn.headline && (
            <p className="font-display text-[16px] leading-[24px] font-semibold text-brand-ink">
              {turn.headline}
              <span className="inline-block w-[2px] h-[1em] align-[-2px] ml-0.5 bg-brand-ink animate-pulse" aria-hidden="true" />
            </p>
          )}
        </div>
      </div>
    );
  }

  if (turn.status === 'error' || !turn.interaction) {
    const reason = turn.failure?.reason ?? 'failed';
    const copy = reason === 'rate_limited'
      ? {
          title: 'Bạn hỏi hơi nhanh',
          body: turn.failure?.retryAfterSeconds ? `Thử lại sau ${turn.failure.retryAfterSeconds} giây.` : turn.failure?.message ?? 'Thử lại sau ít phút.',
          action: 'retry' as const,
        }
      : FAILURE_COPY[reason] ?? FAILURE_COPY.failed;
    return (
      <div className="flex flex-col gap-3">
        {questionBubble}
        <div className="rounded-[18px] bg-error-container/60 p-4" role="alert">
          <p className="text-[14px] font-semibold text-on-error-container">{copy.title}</p>
          <p className="mt-1 text-[13px] text-on-error-container/80">{copy.body}</p>
          {copy.action && (
            <button
              type="button"
              onClick={copy.action === 'upgrade' ? onUpgrade : onRetry}
              className="mt-3 h-9 px-4 rounded-full bg-brand-ink text-brand-paper text-[13px] font-semibold cursor-pointer"
            >
              {copy.action === 'upgrade' ? 'Xem gói' : 'Thử lại'}
            </button>
          )}
        </div>
      </div>
    );
  }

  const interaction = turn.interaction;
  const answer = interaction.answer ?? legacyAnswer(interaction);
  const verdict = VERDICT[answer.verdict];
  const firstRewrite = answer.suggestions.flatMap((suggestion) => suggestion.patch).find((patch) => patch.field === 'selected_text' || patch.field.endsWith('.name') || patch.field.endsWith('.description'));
  const copyTarget = firstRewrite?.to ?? answer.headline;

  return (
    <div className="flex flex-col gap-3">
      {questionBubble}
      <motion.article
        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="rounded-[18px] border border-brand-line bg-white p-4 flex flex-col gap-3.5"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[13px] font-semibold ${verdict.className}`}>
            <span className="material-symbols-outlined text-[17px]">{verdict.icon}</span>
            {verdict.label}
          </span>
          <span className="inline-flex items-center h-7 px-2.5 rounded-full bg-brand-sand text-[12px] text-brand-muted">{AI_CONFIDENCE_LABELS[answer.confidence]}</span>
          {interaction.fallback && <span className="inline-flex items-center h-7 px-2.5 rounded-full bg-brand-sand text-[12px] text-brand-muted">Theo quy tắc, không trừ lượt</span>}
          {interaction.cached && <span className="inline-flex items-center h-7 px-2.5 rounded-full bg-brand-sand text-[12px] text-brand-muted">Câu trả lời đã lưu, không trừ lượt</span>}
        </div>

        <p className="font-display text-[16px] leading-[24px] font-semibold text-brand-ink">{answer.headline}</p>

        {answer.reasons.length > 0 && (
          <ul className="flex flex-col gap-2">
            {answer.reasons.map((reason) => {
              const evidence = evidenceLabel(reason.evidence_ref);
              return (
                <li key={`${reason.text}-${reason.evidence_ref ?? ''}`} className="flex gap-2 text-[14px] leading-[21px] text-brand-ink">
                  <span className="mt-[9px] w-1 h-1 shrink-0 rounded-full bg-brand-muted" aria-hidden="true" />
                  <span>
                    {reason.text}
                    {evidence && <span className="ml-1.5 inline-flex items-center h-5 px-2 rounded-full bg-brand-paper text-[11px] text-brand-muted align-[1px]">{evidence}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {answer.metrics.length > 0 && (
          <dl className="grid grid-cols-2 gap-px rounded-[14px] overflow-hidden bg-brand-line">
            {answer.metrics.map((metric) => (
              <div key={metric.name} className="bg-brand-paper px-3 py-2.5">
                <dt className="text-[12px] text-brand-muted">{AI_METRIC_LABELS[metric.name] ?? metric.name}</dt>
                <dd className="mt-0.5 text-[15px] font-semibold text-brand-ink tabular-nums">{formatMetric(metric)}</dd>
              </div>
            ))}
          </dl>
        )}

        {answer.suggestions.map((suggestion, index) => {
          const applied = turn.appliedSuggestion === index;
          return (
            <section key={`${suggestion.title}-${index}`} className={`rounded-[14px] p-3.5 flex flex-col gap-2 ${applied ? 'bg-success-container/50' : 'bg-brand-paper'}`}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[14px] font-semibold text-brand-ink">{suggestion.title}</h3>
                {suggestion.impact_vnd != null && (
                  <span className={`shrink-0 inline-flex items-center h-6 px-2 rounded-full bg-white text-[12px] font-semibold tabular-nums ${suggestion.impact_vnd >= 0 ? 'text-success' : 'text-error'}`}>
                    {suggestion.impact_vnd >= 0 ? '+' : ''}
                    {formatVnd(suggestion.impact_vnd)}/đơn
                  </span>
                )}
              </div>
              {suggestion.rationale && <p className="text-[13px] leading-[20px] text-brand-muted">{suggestion.rationale}</p>}
              {suggestion.patch.length > 0 && (
                <div className="flex items-center gap-2 pt-0.5">
                  {applied ? (
                    <>
                      <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-success">
                        <span className="material-symbols-outlined text-[17px]">check</span>
                        Đã áp dụng vào form
                      </span>
                      {turn.undo && (
                        <button type="button" onClick={onUndo} className="h-8 px-3 rounded-full text-[13px] font-semibold text-brand-ink hover:bg-white cursor-pointer">
                          Hoàn tác
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPreview(index)}
                      className="h-8 px-3.5 rounded-full bg-brand-ink text-brand-paper text-[13px] font-semibold flex items-center gap-1.5 hover:bg-[#2E2924] cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">difference</span>
                      Xem thay đổi
                    </button>
                  )}
                </div>
              )}
            </section>
          );
        })}

        {answer.rule_refs.length > 0 && (
          <p className="text-[12px] text-brand-muted">
            Quy định liên quan: <span className="font-mono">{answer.rule_refs.join(', ')}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => onCopy(copyTarget)}
            className="h-8 px-3 rounded-full border border-brand-line text-[13px] font-semibold text-brand-ink flex items-center gap-1.5 hover:border-brand-ink/40 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">content_copy</span>
            Sao chép
          </button>
          {turn.action === 'dismissed' ? (
            <span className="text-[13px] text-brand-muted px-2">Đã ghi nhận, cảm ơn bạn</span>
          ) : (
            <button
              type="button"
              onClick={() => setChoosingReason((value) => !value)}
              aria-expanded={choosingReason}
              className="h-8 px-3 rounded-full text-[13px] font-semibold text-brand-muted hover:text-brand-ink cursor-pointer"
            >
              Bỏ qua
            </button>
          )}
        </div>

        {choosingReason && turn.action !== 'dismissed' && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lý do bỏ qua">
            {AI_DISMISS_REASONS.map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => {
                  setChoosingReason(false);
                  onDismiss(reason);
                }}
                className="h-8 px-3 rounded-full bg-brand-sand text-[13px] text-brand-ink hover:bg-brand-line cursor-pointer"
              >
                {reason}
              </button>
            ))}
          </div>
        )}
      </motion.article>

      {answer.follow_ups.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {answer.follow_ups.map((followUp) => (
            <button
              key={followUp}
              type="button"
              onClick={() => onFollowUp(followUp)}
              className="self-start text-left max-w-full px-3 py-2 rounded-[12px] border border-brand-line text-[13px] text-brand-ink hover:border-brand-ink/30 hover:bg-brand-paper cursor-pointer"
            >
              {followUp}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
