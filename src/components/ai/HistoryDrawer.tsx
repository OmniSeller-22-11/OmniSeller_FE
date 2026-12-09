import React, { useMemo, useState } from 'react';
import type { AiInteractionResponse } from '../../api/aiApi';
import { useAiHistory } from '../../hooks/useAiCopilot';
import { Skeleton } from '../ui/Skeleton';
import { VERDICT } from './aiVerdict';

interface HistoryDrawerProps {
  onClose: () => void;
  onSelectItem: (item: AiInteractionResponse) => void;
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function groupByDate(items: AiInteractionResponse[]): Array<{ label: string; items: AiInteractionResponse[] }> {
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86_400_000);
  const groups = new Map<string, AiInteractionResponse[]>();
  for (const item of items) {
    const created = new Date(item.createdAt);
    const label =
      dayKey(created) === dayKey(today)
        ? 'Hôm nay'
        : dayKey(created) === dayKey(yesterday)
          ? 'Hôm qua'
          : created.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    groups.set(label, [...(groups.get(label) ?? []), item]);
  }
  return Array.from(groups.entries()).map(([label, grouped]) => ({ label, items: grouped }));
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({ onClose, onSelectItem }) => {
  const [search, setSearch] = useState('');
  const { items, loading, failed } = useAiHistory(search.trim());
  const grouped = useMemo(() => groupByDate(items), [items]);

  return (
    <aside aria-label="Lịch sử hỏi AI" className="w-full h-full bg-white border-l border-brand-line flex flex-col shadow-[-20px_0_40px_-30px_rgba(20,20,20,0.4)]">
      <header className="h-16 px-3 border-b border-brand-line flex items-center gap-1 shrink-0">
        <button type="button" onClick={onClose} aria-label="Quay lại Trợ lý AI" className="w-9 h-9 rounded-full text-brand-muted hover:text-brand-ink hover:bg-brand-sand flex items-center justify-center cursor-pointer">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </button>
        <p className="font-display text-[16px] font-bold tracking-[-0.01em] text-brand-ink">Lịch sử hỏi AI</p>
      </header>

      <div className="px-4 py-3 border-b border-brand-line">
        <label className="relative block">
          <span className="sr-only">Tìm trong lịch sử</span>
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted text-[19px]">search</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm câu hỏi hoặc đoạn đã chọn"
            className="w-full h-10 pl-10 pr-3 rounded-full border border-brand-line text-[14px] text-brand-ink placeholder:text-brand-muted/70 outline-none focus:border-brand-ink focus:ring-4 focus:ring-brand-ink/10"
          />
        </label>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 flex flex-col gap-3">
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className="h-16 w-full rounded-[14px]" />
            ))}
          </div>
        ) : failed ? (
          <p className="px-6 py-12 text-center text-[14px] text-brand-muted">Chưa tải được lịch sử. Đóng và mở lại sau ít phút.</p>
        ) : items.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <span className="material-symbols-outlined text-[36px] text-brand-kraft">forum</span>
            <p className="mt-2 text-[14px] text-brand-muted">
              {search ? 'Không có câu hỏi nào khớp từ khóa này.' : 'Bạn chưa hỏi AI lần nào. Bôi đen một đoạn mô tả để bắt đầu.'}
            </p>
          </div>
        ) : (
          grouped.map((group) => (
            <section key={group.label}>
              <h3 className="sticky top-0 px-4 py-2 bg-brand-paper/95 backdrop-blur text-[12px] font-semibold text-brand-muted">{group.label}</h3>
              <ul>
                {group.items.map((item) => {
                  const verdict = item.verdict ? VERDICT[item.verdict] : null;
                  return (
                    <li key={item.id}>
                      <button type="button" onClick={() => onSelectItem(item)} className="w-full text-left px-4 py-3 border-b border-brand-line/70 hover:bg-brand-paper cursor-pointer flex flex-col gap-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-[14px] font-medium text-brand-ink line-clamp-2">{item.userQuestion}</span>
                          {verdict && <span className={`shrink-0 h-6 px-2 rounded-full text-[11px] font-semibold flex items-center ${verdict.className}`}>{verdict.label}</span>}
                        </span>
                        {item.selectedText && <span className="text-[13px] text-brand-muted line-clamp-1">{item.selectedText}</span>}
                        <span className="text-[12px] text-brand-muted">
                          {item.contextLabel ? `${item.contextLabel} · ` : ''}
                          {new Date(item.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </aside>
  );
};
