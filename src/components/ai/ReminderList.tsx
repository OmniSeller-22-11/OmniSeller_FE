import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { AiReminderResponse } from '../../api/aiApi';
import { formatVnd } from '../../utils/format';

export const REMINDER_SEVERITY: Record<AiReminderResponse['severity'], { label: string; icon: string; tint: string; text: string }> = {
  critical: { label: 'Gấp', icon: 'priority_high', tint: 'bg-[#FBEDEB]', text: 'text-brand-accent' },
  warning: { label: 'Nên xem', icon: 'warning', tint: 'bg-warning-container', text: 'text-warning' },
  info: { label: 'Gợi ý', icon: 'lightbulb', tint: 'bg-brand-sand', text: 'text-brand-ink' },
};

export const REMINDER_TOPIC: Record<AiReminderResponse['reminderType'], string> = {
  ads_below_breakeven: 'Quảng cáo',
  stock_low: 'Tồn kho',
  missing_keywords: 'Từ khoá',
  price_below_breakeven: 'Giá bán',
  promotion_negative_margin: 'Khuyến mãi',
  listing_violation: 'Nội dung',
  shop_sync: 'Kết nối',
};

export const REMINDER_DEFAULT_ACTION: Record<AiReminderResponse['reminderType'], string> = {
  stock_low: 'Nhập thêm hàng',
  ads_below_breakeven: 'Xem điểm hòa vốn',
  missing_keywords: 'Bổ sung từ khóa',
  price_below_breakeven: 'Xem giá',
  promotion_negative_margin: 'Xem khuyến mãi',
  listing_violation: 'Sửa nội dung',
  shop_sync: 'Mở gian hàng',
};

const SNOOZE_DAYS = [1, 3, 7];

interface ReminderListProps {
  reminders: AiReminderResponse[];
  dismissingId: string | null;
  openingId?: string | null;
  onAction: (reminder: AiReminderResponse) => void;
  onDismiss: (reminder: AiReminderResponse) => void;
  onSnooze?: (reminder: AiReminderResponse, days: number) => void;
  limit?: number;
}

const percent = (value: number | null | undefined): string => (value == null ? '' : `${Math.round(value * 100)}%`);

export const ReminderList: React.FC<ReminderListProps> = ({ reminders, dismissingId, openingId = null, onAction, onDismiss, onSnooze, limit }) => {
  const reduceMotion = useReducedMotion();
  const [snoozingId, setSnoozingId] = useState<string | null>(null);
  const visible = limit ? reminders.slice(0, limit) : reminders;
  return (
    <ul className="flex flex-col divide-y divide-brand-line -mx-1">
      <AnimatePresence initial={false}>
        {visible.map((reminder) => {
          const severity = REMINDER_SEVERITY[reminder.severity] ?? REMINDER_SEVERITY.info;
          const busy = dismissingId === reminder.id;
          const opening = openingId === reminder.id;
          const money = reminder.impactWeekly != null && reminder.impactWeekly > 0;
          const extra = (reminder.signals ?? []).slice(1);
          return (
            <motion.li
              key={reminder.id}
              layout={!reduceMotion}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0, transition: { duration: 0.2 } }}
              className="flex gap-3 px-1 py-4 overflow-hidden"
            >
              <span className={`w-10 h-10 shrink-0 rounded-[12px] flex items-center justify-center ${severity.tint} ${severity.text}`}>
                <span className="material-symbols-outlined text-[21px]">{severity.icon}</span>
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                  <div className="min-w-0 flex-1 basis-[220px]">
                    <p className={`text-[12px] font-semibold ${severity.text}`}>
                      {severity.label} · {REMINDER_TOPIC[reminder.reminderType] ?? 'Việc cần làm'}
                    </p>
                    <p className="text-[14px] font-semibold text-brand-ink">{reminder.title}</p>
                    {reminder.subtitle && <p className="mt-0.5 text-[13px] text-brand-muted">{reminder.subtitle}</p>}
                  </div>
                  {money && (
                    <div className="text-left sm:text-right shrink-0">
                      <p className="font-display text-[17px] font-bold tracking-[-0.02em] text-brand-ink tabular-nums">
                        ≈ {formatVnd(reminder.impactWeekly ?? 0)}
                        <span className="text-[13px] font-medium text-brand-muted">/tuần</span>
                      </p>
                      {reminder.confidence != null && <p className="text-[12px] text-brand-muted">độ tin cậy {percent(reminder.confidence)}</p>}
                    </div>
                  )}
                </div>
                {reminder.suggestion && (
                  <p className="mt-2 text-[13px] text-brand-ink">
                    <span className="font-semibold">Nên làm:</span> {reminder.suggestion}
                  </p>
                )}
                {reminder.impactBasis && (
                  <details className="group mt-1.5 text-[13px]">
                    <summary className="inline-flex items-center gap-1 text-brand-muted hover:text-brand-ink cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                      <span className="material-symbols-outlined text-[16px] transition-transform group-open:rotate-90">chevron_right</span>
                      Cách tính
                    </summary>
                    <div className="mt-1.5 rounded-[12px] bg-brand-paper px-3 py-2.5 text-brand-ink">
                      <p>{reminder.impactBasis}</p>
                      {extra.length > 0 && (
                        <ul className="mt-2 flex flex-col gap-1 border-t border-brand-line pt-2 text-brand-muted">
                          {extra.map((signal) => (
                            <li key={`${signal.type}-${signal.title}`}>
                              Cùng đối tượng: {signal.title}
                              {signal.impactWeekly > 0 ? ` (≈ ${formatVnd(signal.impactWeekly)}/tuần, độ tin cậy ${percent(signal.confidence)})` : ''}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </details>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAction(reminder)}
                    disabled={opening}
                    aria-busy={opening}
                    className="h-9 px-3.5 rounded-full bg-brand-ink text-brand-paper text-[13px] font-semibold hover:bg-[#2E2924] disabled:opacity-70 cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
                  >
                    {opening && <span className="material-symbols-outlined text-[17px] animate-spin motion-reduce:animate-none">progress_activity</span>}
                    {reminder.actionLabel || REMINDER_DEFAULT_ACTION[reminder.reminderType] || 'Xử lý'}
                  </button>
                  {reminder.prepared && (
                    <span className="inline-flex items-center gap-1 h-9 px-2.5 rounded-full bg-brand-sand text-[12px] font-semibold text-brand-ink" title="Bấm nút bên cạnh để mở câu trả lời AI đã viết sẵn cho việc này, không tốn lượt hỏi">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">auto_awesome</span>
                      AI đã soạn câu trả lời
                    </span>
                  )}
                  {onSnooze &&
                    (snoozingId === reminder.id ? (
                      <div role="group" aria-label={`Hoãn: ${reminder.title}`} className="flex items-center gap-1">
                        {SNOOZE_DAYS.map((days) => (
                          <button
                            key={days}
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setSnoozingId(null);
                              onSnooze(reminder, days);
                            }}
                            className="h-9 px-3 rounded-full border border-brand-line bg-white text-[13px] font-semibold text-brand-ink hover:border-brand-ink/40 disabled:opacity-50 cursor-pointer"
                          >
                            {days} ngày
                          </button>
                        ))}
                        <button type="button" onClick={() => setSnoozingId(null)} className="h-9 px-2.5 text-[13px] text-brand-muted hover:text-brand-ink cursor-pointer">
                          Huỷ
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setSnoozingId(reminder.id)}
                        className="h-9 px-3.5 rounded-full border border-brand-line bg-white text-[13px] font-semibold text-brand-ink hover:border-brand-ink/40 disabled:opacity-50 cursor-pointer"
                      >
                        Hoãn
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() => onDismiss(reminder)}
                    disabled={busy}
                    className="h-9 px-3 rounded-full text-[13px] font-semibold text-brand-muted hover:bg-brand-sand hover:text-brand-ink disabled:opacity-50 cursor-pointer inline-flex items-center gap-1"
                  >
                    {busy && <span className="material-symbols-outlined text-[17px] animate-spin motion-reduce:animate-none">progress_activity</span>}
                    Bỏ qua
                  </button>
                </div>
              </div>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
};
