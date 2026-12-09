import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { AiReminderResponse } from '../../api/aiApi';

export const REMINDER_SEVERITY: Record<AiReminderResponse['severity'], { label: string; icon: string; tint: string; text: string }> = {
  critical: { label: 'Gấp', icon: 'priority_high', tint: 'bg-[#FBEDEB]', text: 'text-brand-accent' },
  warning: { label: 'Nên xem', icon: 'warning', tint: 'bg-warning-container', text: 'text-warning' },
  info: { label: 'Gợi ý', icon: 'lightbulb', tint: 'bg-brand-sand', text: 'text-brand-ink' },
};

export const REMINDER_DEFAULT_ACTION: Record<AiReminderResponse['reminderType'], string> = {
  stock_low: 'Nhập thêm hàng',
  ads_below_breakeven: 'Xem điểm hòa vốn',
  missing_keywords: 'Bổ sung từ khóa',
};

interface ReminderListProps {
  reminders: AiReminderResponse[];
  dismissingId: string | null;
  onAction: (reminder: AiReminderResponse) => void;
  onDismiss: (reminder: AiReminderResponse) => void;
  limit?: number;
}

export const ReminderList: React.FC<ReminderListProps> = ({ reminders, dismissingId, onAction, onDismiss, limit }) => {
  const reduceMotion = useReducedMotion();
  const visible = limit ? reminders.slice(0, limit) : reminders;
  return (
    <ul className="flex flex-col divide-y divide-brand-line -mx-1">
      <AnimatePresence initial={false}>
        {visible.map((reminder) => {
          const severity = REMINDER_SEVERITY[reminder.severity] ?? REMINDER_SEVERITY.info;
          const busy = dismissingId === reminder.id;
          return (
            <motion.li
              key={reminder.id}
              layout={!reduceMotion}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0, transition: { duration: 0.2 } }}
              className="flex flex-col gap-3 px-1 py-3.5 sm:flex-row sm:items-center overflow-hidden"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <span className={`w-10 h-10 shrink-0 rounded-[12px] flex items-center justify-center ${severity.tint} ${severity.text}`}>
                  <span className="material-symbols-outlined text-[21px]">{severity.icon}</span>
                </span>
                <div className="min-w-0">
                  <p className={`text-[12px] font-semibold ${severity.text}`}>{severity.label}</p>
                  <p className="text-[14px] font-semibold text-brand-ink">{reminder.title}</p>
                  {reminder.subtitle && <p className="mt-0.5 text-[13px] text-brand-muted line-clamp-2">{reminder.subtitle}</p>}
                </div>
              </div>
              <div className="flex items-center gap-1.5 pl-[52px] sm:pl-0 shrink-0">
                <button
                  type="button"
                  onClick={() => onAction(reminder)}
                  className="h-9 px-3.5 rounded-full border border-brand-line bg-white text-[13px] font-semibold text-brand-ink hover:border-brand-ink/40 cursor-pointer whitespace-nowrap"
                >
                  {reminder.actionLabel || REMINDER_DEFAULT_ACTION[reminder.reminderType]}
                </button>
                <button
                  type="button"
                  onClick={() => onDismiss(reminder)}
                  disabled={busy}
                  aria-label={`Bỏ qua: ${reminder.title}`}
                  title="Bỏ qua"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-brand-muted hover:bg-brand-sand hover:text-brand-ink disabled:opacity-50 cursor-pointer"
                >
                  <span className={`material-symbols-outlined text-[19px] ${busy ? 'animate-spin' : ''}`}>{busy ? 'progress_activity' : 'close'}</span>
                </button>
              </div>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
};
