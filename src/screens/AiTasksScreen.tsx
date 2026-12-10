import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import type { AiInteractionResponse, AiReminderResponse } from '../api/aiApi';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { useAiCopilot } from '../hooks/useAiCopilot';
import { useReminderActions } from '../hooks/useReminderActions';
import { Button, PageContainer, PageHeader, SectionCard, Skeleton } from '../components/ui';
import { ReminderList } from '../components/ai/ReminderList';
import { VERDICT } from '../components/ai/aiVerdict';
import { useToast } from '../components/ui/Toast';

type SeverityFilter = 'all' | AiReminderResponse['severity'];

const PROMPTS = [
  'Viết 3 tiêu đề Shopee cho áo thun unisex, dưới 120 ký tự',
  'Câu “cam kết rẻ nhất” có bị TikTok Shop gỡ không?',
  'Gợi ý từ khóa mùa Tết cho nến thơm handmade',
  'Phí sàn Shopee 12,5% thì nên bán giá bao nhiêu để lãi 25%?',
];

const TOOLS = [
  { icon: 'fact_check', title: 'Kiểm tra nội dung', body: 'Soát từ cấm, độ dài tiêu đề và từ khóa theo luật từng sàn.', path: '/content-check' },
  { icon: 'calculate', title: 'Lợi nhuận P&L', body: 'Trừ phí sàn, vận chuyển, quảng cáo để thấy mỗi đơn lãi thật bao nhiêu.', path: '/pricing' },
  { icon: 'edit_note', title: 'Viết lại mô tả', body: 'Mở một sản phẩm, bôi đen đoạn mô tả và hỏi AI ngay tại chỗ.', path: '/products' },
];

export const AiTasksScreen: React.FC = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { toast } = useToast();
  const { openReminders, loaded, subscription, refreshSubscription } = useWorkspaceSignals();
  const { dismissingId, openingId, dismiss, snooze, act, rescan, scanning } = useReminderActions();
  const { ask, recordAction } = useAiCopilot();
  const [filter, setFilter] = useState<SeverityFilter>('all');
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<AiInteractionResponse | null>(null);
  const [failure, setFailure] = useState<'quota' | 'failed' | null>(null);

  const counts = useMemo(
    () => ({
      all: openReminders.length,
      critical: openReminders.filter((r) => r.severity === 'critical').length,
      warning: openReminders.filter((r) => r.severity === 'warning').length,
      info: openReminders.filter((r) => r.severity === 'info').length,
    }),
    [openReminders],
  );
  const visible = filter === 'all' ? openReminders : openReminders.filter((r) => r.severity === filter);
  const quota = subscription?.aiQuotaMonthly ?? 0;
  const remaining = subscription ? Math.max(0, quota - subscription.aiUsedCount) : null;

  const submit = async (preset?: string) => {
    const text = (preset ?? question).trim();
    if (!text || asking) return;
    setQuestion(text);
    setAsking(true);
    setFailure(null);
    setAnswer(null);
    const outcome = await ask({ selectedText: text, userQuestion: text, template: 'general_qa', screen: 'ai_tasks' });
    setAsking(false);
    if (outcome.ok) {
      setAnswer(outcome.interaction);
      void refreshSubscription();
    } else {
      setFailure(outcome.reason === 'quota' ? 'quota' : 'failed');
    }
  };

  const copySuggestion = async () => {
    if (!answer?.aiSuggestion) return;
    try {
      await navigator.clipboard.writeText(answer.aiSuggestion);
      toast('success', 'Đã sao chép gợi ý.');
      void recordAction(answer.id, 'copied');
    } catch {
      toast('warning', 'Trình duyệt chặn sao chép, hãy bôi đen để chép.');
    }
  };

  const filters: Array<{ key: SeverityFilter; label: string }> = [
    { key: 'all', label: 'Tất cả' },
    { key: 'critical', label: 'Gấp' },
    { key: 'warning', label: 'Nên xem' },
    { key: 'info', label: 'Gợi ý' },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Trợ lý AI"
        description="Việc cần làm do AI phát hiện từ tồn kho, quảng cáo và nội dung, cùng một chỗ để hỏi nhanh bất cứ điều gì về shop."
        actions={
          remaining !== null && (
            <button
              type="button"
              onClick={() => navigate('/settings/plans')}
              className="h-10 px-4 rounded-full border border-brand-line bg-white text-[14px] text-brand-ink hover:border-brand-ink/30 flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[19px] text-brand-kraft">bolt</span>
              Còn <span className="font-semibold tabular-nums">{remaining}</span> lượt tháng này
            </button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
        <SectionCard
          className="xl:col-span-7"
          title="Việc cần xử lý"
          description={openReminders.length > 0 ? 'Xếp theo số tiền đang mất mỗi tuần, việc mất nhiều nhất ở trên cùng.' : undefined}
          action={
            <Button variant="ghost" size="sm" isLoading={scanning} onClick={() => void rescan()}>
              Quét lại
            </Button>
          }
        >
          {openReminders.length > 0 && (
            <div role="tablist" aria-label="Lọc theo mức độ" className="flex gap-1.5 overflow-x-auto no-scrollbar mb-2">
              {filters.map((item) => {
                const active = filter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(item.key)}
                    className={`h-8 shrink-0 px-3 rounded-full text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer ${
                      active ? 'bg-brand-ink text-brand-paper' : 'bg-brand-paper text-brand-ink hover:bg-brand-sand'
                    }`}
                  >
                    {item.label}
                    <span className="tabular-nums opacity-70">{counts[item.key]}</span>
                  </button>
                );
              })}
            </div>
          )}
          {!loaded ? (
            <div className="flex flex-col gap-3">
              {[0, 1, 2].map((key) => (
                <Skeleton key={key} className="h-[72px] w-full rounded-[16px]" />
              ))}
            </div>
          ) : openReminders.length === 0 ? (
            <div className="flex flex-col items-center text-center py-10">
              <span className="w-14 h-14 rounded-full bg-success text-white flex items-center justify-center">
                <span className="material-symbols-outlined text-[28px]">done_all</span>
              </span>
              <p className="mt-4 font-display text-[18px] font-bold text-brand-ink">Không còn việc nào cần xử lý</p>
              <p className="mt-1 max-w-[380px] text-[14px] text-brand-muted">
                Radar kiểm tra quảng cáo, tồn kho, giá, khuyến mãi, nội dung và kết nối mỗi 30 phút. Việc mới sẽ hiện ở đây và trên chuông thông báo.
              </p>
            </div>
          ) : visible.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-brand-muted">Không có việc nào ở mức này.</p>
          ) : (
            <ReminderList reminders={visible} dismissingId={dismissingId} openingId={openingId} onAction={act} onDismiss={dismiss} onSnooze={snooze} />
          )}
        </SectionCard>

        <section aria-labelledby="ask-title" className="xl:col-span-5 relative overflow-hidden rounded-[24px] bg-brand-ink text-brand-paper p-5 sm:p-6">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(248,243,235,0.06)_1px,transparent_1px)] [background-size:22px_22px]" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 w-72 h-72 rounded-full bg-brand-accent/30 blur-[90px]" />
          <div className="relative">
            <h2 id="ask-title" className="font-display text-[22px] font-bold tracking-[-0.02em]">Hỏi Trợ lý AI</h2>
            <p className="mt-1 text-[14px] text-brand-paper/70">Viết tiêu đề, soát luật sàn, gợi ý giá. Mỗi câu hỏi dùng 1 lượt.</p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submit();
              }}
              className="mt-4"
            >
              <label htmlFor="ai-page-question" className="sr-only">
                Câu hỏi
              </label>
              <div className="rounded-[18px] bg-white/[0.07] border border-white/10 focus-within:border-brand-kraft/70 transition-colors">
                <textarea
                  id="ai-page-question"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      void submit();
                    }
                  }}
                  rows={3}
                  placeholder="Ví dụ: viết mô tả ngắn cho bình giữ nhiệt khắc tên làm quà Tết"
                  className="w-full bg-transparent px-4 pt-3.5 text-[15px] leading-[23px] text-brand-paper placeholder:text-brand-paper/40 outline-none resize-none"
                />
                <div className="flex items-center justify-between px-3 pb-3">
                  <span className="text-[12px] text-brand-paper/45 pl-1">Enter để gửi, Shift + Enter xuống dòng</span>
                  <button
                    type="submit"
                    disabled={asking || !question.trim() || remaining === 0}
                    className="h-10 px-4 rounded-full bg-brand-paper text-brand-ink text-[14px] font-semibold flex items-center gap-1.5 hover:bg-white disabled:opacity-40 cursor-pointer"
                  >
                    {asking ? <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <span className="material-symbols-outlined text-[18px]">arrow_upward</span>}
                    {asking ? 'Đang trả lời' : 'Gửi'}
                  </button>
                </div>
              </div>
            </form>

            {!answer && !asking && !failure && (
              <div className="mt-4 flex flex-col gap-2">
                {PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void submit(prompt)}
                    disabled={remaining === 0}
                    className="text-left px-3.5 py-2.5 rounded-[14px] border border-white/10 text-[14px] text-brand-paper/85 hover:bg-white/[0.06] hover:text-brand-paper disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {asking && (
              <div className="mt-4 rounded-[18px] bg-white/[0.06] p-4 flex flex-col gap-2.5">
                <Skeleton tone="ink" className="h-3.5 w-11/12" />
                <Skeleton tone="ink" className="h-3.5 w-4/5" />
                <Skeleton tone="ink" className="h-3.5 w-3/5" />
              </div>
            )}

            {failure && (
              <div className="mt-4 rounded-[18px] bg-white/[0.06] p-4">
                <p className="text-[15px] font-semibold">{failure === 'quota' ? 'Đã dùng hết lượt AI tháng này' : 'Chưa trả lời được lúc này'}</p>
                <p className="mt-1 text-[13px] text-brand-paper/70">
                  {failure === 'quota' ? 'Nâng gói để hỏi tiếp ngay.' : 'Câu hỏi vẫn còn trong ô, không bị trừ lượt. Thử gửi lại sau vài giây.'}
                </p>
                <button
                  type="button"
                  onClick={() => (failure === 'quota' ? navigate('/settings/plans') : void submit())}
                  className="mt-3 h-9 px-4 rounded-full bg-brand-paper text-brand-ink text-[13px] font-semibold cursor-pointer"
                >
                  {failure === 'quota' ? 'Xem gói' : 'Gửi lại'}
                </button>
              </div>
            )}

            {answer && (
              <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-[18px] bg-brand-paper text-brand-ink p-4 sm:p-5">
                {answer.verdict && (
                  <span className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[13px] font-semibold ${VERDICT[answer.verdict].className}`}>
                    <span className="material-symbols-outlined text-[17px]">{VERDICT[answer.verdict].icon}</span>
                    {VERDICT[answer.verdict].label}
                  </span>
                )}
                {answer.aiReason && <p className="mt-3 text-[14px] leading-[23px]">{answer.aiReason}</p>}
                {answer.aiSuggestion && (
                  <div className="mt-3 rounded-[14px] bg-white border border-brand-line p-3.5">
                    <p className="text-[12px] font-semibold text-brand-muted mb-1">Gợi ý</p>
                    <p className="text-[14px] leading-[23px] whitespace-pre-line">{answer.aiSuggestion}</p>
                  </div>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {answer.aiSuggestion && (
                    <button type="button" onClick={copySuggestion} className="h-9 px-4 rounded-full bg-brand-ink text-brand-paper text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer">
                      <span className="material-symbols-outlined text-[17px]">content_copy</span>
                      Sao chép gợi ý
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAnswer(null);
                      setQuestion('');
                    }}
                    className="h-9 px-4 rounded-full border border-brand-line text-[13px] font-semibold text-brand-ink cursor-pointer"
                  >
                    Hỏi câu khác
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </section>
      </div>

      <section aria-labelledby="tools-title">
        <h2 id="tools-title" className="font-display text-[18px] font-bold tracking-[-0.015em] text-brand-ink">Công cụ AI theo việc</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {TOOLS.map((tool) => (
            <button
              key={tool.path}
              type="button"
              onClick={() => navigate(tool.path)}
              className="group text-left rounded-[20px] bg-white border border-brand-line p-5 hover:border-brand-ink/30 hover:shadow-[0_20px_40px_-28px_rgba(20,20,20,0.45)] transition-[border-color,box-shadow] cursor-pointer"
            >
              <span className="w-11 h-11 rounded-[13px] bg-brand-sand text-brand-ink flex items-center justify-center group-hover:bg-brand-ink group-hover:text-brand-kraft transition-colors">
                <span className="material-symbols-outlined text-[22px]">{tool.icon}</span>
              </span>
              <span className="mt-4 block text-[16px] font-semibold text-brand-ink">{tool.title}</span>
              <span className="mt-1 block text-[14px] leading-[22px] text-brand-muted">{tool.body}</span>
            </button>
          ))}
        </div>
      </section>
    </PageContainer>
  );
};
