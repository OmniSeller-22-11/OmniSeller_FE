import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { slotString, useSlot } from '../../hooks/useSlot';

type Phase = 'idle' | 'selected' | 'thinking' | 'answered' | 'applied';

const DEMO_DEFAULTS = {
  source: 'Mô tả sản phẩm trên TikTok Shop',
  before: 'Bình giữ nhiệt 900ml inox 304, giữ nóng lạnh 24 giờ, ',
  flagged: 'cam kết tốt nhất thị trường',
  after: ', nắp chống tràn tiện mang đi làm.',
  answer: 'Cụm “tốt nhất thị trường” là tuyên bố tuyệt đối, dễ bị sàn từ chối duyệt. Nên đổi thành: “giữ nhiệt bền bỉ suốt ngày dài”.',
  replacement: 'giữ nhiệt bền bỉ suốt ngày dài',
  assistant: 'Trợ lý 22.11 AI',
};

export const AiContentDemo: React.FC = () => {
  const slot = useSlot(
    'features.ai.demo',
    {
      label: 'Ví dụ trợ lý AI sửa mô tả',
      kind: 'fields',
      fields: [
        { key: 'source', label: 'Dòng tiêu đề nhỏ', type: 'text' },
        { key: 'before', label: 'Đoạn trước cụm bị đánh dấu', type: 'textarea' },
        { key: 'flagged', label: 'Cụm bị đánh dấu', type: 'text' },
        { key: 'after', label: 'Đoạn sau cụm bị đánh dấu', type: 'textarea' },
        { key: 'assistant', label: 'Tên trợ lý', type: 'text' },
        { key: 'answer', label: 'Câu trả lời của trợ lý', type: 'textarea' },
        { key: 'replacement', label: 'Cụm thay thế khi bấm', type: 'text' },
      ],
    },
    { data: DEMO_DEFAULTS }
  );
  const BEFORE = slotString(slot.data, 'before');
  const FLAGGED = slotString(slot.data, 'flagged');
  const AFTER = slotString(slot.data, 'after');
  const ANSWER = slotString(slot.data, 'answer');
  const REPLACEMENT = slotString(slot.data, 'replacement');
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '0px 0px -20% 0px' });
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('idle');
  const [typed, setTyped] = useState(0);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    setPhase('idle');
    setTyped(0);
    const timers = [
      window.setTimeout(() => setPhase('selected'), 500),
      window.setTimeout(() => setPhase('thinking'), 1500),
      window.setTimeout(() => setPhase('answered'), 2500),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [isInView, run, ANSWER.length]);

  useEffect(() => {
    if (phase !== 'answered' || typed >= ANSWER.length) return;
    const id = window.setTimeout(() => setTyped((count) => Math.min(ANSWER.length, count + 2)), 18);
    return () => window.clearTimeout(id);
  }, [phase, typed, ANSWER.length]);

  const isHighlighted = phase !== 'idle' && phase !== 'applied';
  const showPanel = phase === 'thinking' || phase === 'answered';
  const isTypingDone = typed >= ANSWER.length;

  return (
    <div ref={ref} className="rounded-[24px] border border-brand-line bg-white p-6 sm:p-7" {...slot.bind}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-brand-muted">{slotString(slot.data, 'source')}</p>
        <button
          type="button"
          onClick={() => setRun((count) => count + 1)}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-medium text-brand-muted hover:bg-brand-sand hover:text-brand-ink transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-ink"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Xem lại
        </button>
      </div>
      <p className="mt-4 text-[16px] leading-[1.8] text-brand-ink">
        {BEFORE}
        <motion.span
          className="rounded-[4px] px-0.5 -mx-0.5 [box-decoration-break:clone] [-webkit-box-decoration-break:clone]"
          style={{ backgroundImage: 'linear-gradient(#F4D3CF, #F4D3CF)', backgroundRepeat: 'no-repeat' }}
          initial={false}
          animate={{ backgroundSize: isHighlighted ? '100% 100%' : '0% 100%' }}
          transition={{ duration: reduceMotion ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={phase === 'applied' ? 'after' : 'before'}
              className={phase === 'applied' ? 'text-success font-medium' : ''}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {phase === 'applied' ? REPLACEMENT : FLAGGED}
            </motion.span>
          </AnimatePresence>
        </motion.span>
        {AFTER}
      </p>

      <div className="mt-5 grid min-h-[150px]">
        <div aria-hidden="true" className="invisible col-start-1 row-start-1 p-4">
          <p className="flex items-center gap-2 text-[13px] font-semibold">
            <span className="w-4 h-4" />
            {slotString(slot.data, 'assistant')}
          </p>
          <p className="mt-2 text-[14px] leading-[1.6]">{ANSWER}</p>
          <span className="mt-3 block h-9" />
        </div>
        <div className="col-start-1 row-start-1">
          <AnimatePresence mode="wait">
            {showPanel && (
              <motion.div
                key="panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3 }}
                className="rounded-[18px] bg-brand-ink text-brand-paper p-4"
              >
                <p className="flex items-center gap-2 text-[13px] font-semibold">
                  <Sparkles className="w-4 h-4 text-brand-kraft" aria-hidden="true" />
                  {slotString(slot.data, 'assistant')}
                </p>
                {phase === 'thinking' ? (
                  <p className="mt-2 flex gap-1" aria-label="Đang phân tích">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        className="w-1.5 h-1.5 rounded-full bg-brand-paper/70"
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.15 }}
                      />
                    ))}
                  </p>
                ) : (
                  <>
                    <p className="mt-2 text-[14px] leading-[1.6] text-brand-paper/90">{ANSWER.slice(0, typed)}</p>
                    {isTypingDone && (
                      <motion.button
                        type="button"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        onClick={() => setPhase('applied')}
                        className="mt-3 h-9 px-4 rounded-full bg-brand-paper text-brand-ink text-[13px] font-semibold hover:bg-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-paper"
                      >
                        Thay vào mô tả
                      </motion.button>
                    )}
                  </>
                )}
              </motion.div>
            )}
            {phase === 'applied' && (
              <motion.p
                key="applied"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-[18px] border border-[#BFE3CC] bg-success-container px-4 py-3 text-[14px] text-success"
                role="status"
              >
                Đã thay. Mô tả không còn cụm từ dễ bị từ chối duyệt.
              </motion.p>
            )}
            {phase === 'idle' && (
              <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[14px] text-brand-muted">
                Bôi đen một đoạn bất kỳ để hỏi trợ lý.
              </motion.p>
            )}
            {phase === 'selected' && (
              <motion.p key="selected" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[14px] text-brand-muted">
                Đang gửi đoạn đã chọn cho trợ lý…
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
