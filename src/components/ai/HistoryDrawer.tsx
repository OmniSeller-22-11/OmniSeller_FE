import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext';
import { aiApi, type AiInteractionResponse } from '../../api/aiApi';

interface HistoryDrawerProps {
  onClose: () => void;
  onSelectItem: (item: AiInteractionResponse) => void;
}

interface GroupedHistory {
  label: string;
  items: AiInteractionResponse[];
}

function groupByDate(items: AiInteractionResponse[]): GroupedHistory[] {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const yesterday = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);

  const groups: Record<string, AiInteractionResponse[]> = {};
  for (const item of items) {
    const dateStr = item.createdAt.slice(0, 10);
    let label: string;
    if (dateStr === today) label = 'Hôm nay';
    else if (dateStr === yesterday) label = 'Hôm qua';
    else {
      const d = new Date(item.createdAt);
      label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    }
    if (!groups[label]) groups[label] = [];
    groups[label].push(item);
  }

  return Object.entries(groups).map(([label, items]) => ({ label, items }));
}

const verdictConfig: Record<string, { label: string; color: string; bg: string }> = {
  ok: { label: 'Chuẩn', color: 'text-emerald-700', bg: 'bg-emerald-50' },
  needs_improvement: { label: 'Cần cải thiện', color: 'text-amber-700', bg: 'bg-amber-50' },
  risky: { label: 'Có rủi ro', color: 'text-red-700', bg: 'bg-red-50' },
};

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({ onClose, onSelectItem }) => {
  const { workspace } = useContext(AuthContext);
  const [items, setItems] = useState<AiInteractionResponse[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const membershipId = 'm0000000-0000-0000-0000-000000000001';

  useEffect(() => {
    if (!workspace) return;
    setLoading(true);
    aiApi.getHistory(membershipId, search || undefined)
      .then(res => setItems(res.data.data.items))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [workspace, search]);

  const grouped = groupByDate(items);

  return (
    <div className="w-[400px] bg-white border-l border-outline-border flex flex-col h-full shadow-lg">
      {/* Header */}
      <div className="h-14 px-4 border-b border-outline-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="w-8 h-8 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-container flex items-center justify-center transition-colors">
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          </button>
          <span className="font-heading text-[15px] text-on-surface font-semibold">Lịch sử hỏi AI</span>
        </div>
        <button onClick={onClose} className="w-8 h-8 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-container flex items-center justify-center transition-colors">
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>

      {/* Search */}
      <div className="px-4 py-3 border-b border-outline-border">
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-muted text-[18px]">search</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Tìm trong lịch sử"
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-outline-border  text-[13px] focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none"
          />
        </div>
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto">
        {loading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin w-6 h-6 border-2 border-primary-container border-t-transparent rounded-full" />
          </div>
        )}

        {!loading && items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
            <span className="material-symbols-outlined text-[40px] text-outline-border mb-3">chat_bubble_outline</span>
            <p className=" text-[14px] text-on-surface-muted">
              Bạn chưa hỏi AI lần nào. Bôi đen một đoạn chữ hoặc số trên trang để bắt đầu.
            </p>
          </div>
        )}

        {!loading && grouped.map(group => (
          <div key={group.label}>
            <div className="px-4 py-2 bg-surface">
              <span className=" text-[11px] font-semibold text-on-surface-muted uppercase tracking-wider">{group.label}</span>
            </div>
            {group.items.map(item => (
              <button
                key={item.id}
                onClick={() => onSelectItem(item)}
                className="w-full text-left px-4 py-3 hover:bg-surface-container-low transition-colors border-b border-outline-border/60 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between">
                  <p className=" text-[13px] text-on-surface font-medium line-clamp-1 flex-1">
                    {item.userQuestion}
                  </p>
                  {item.verdict && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${verdictConfig[item.verdict]?.bg} ${verdictConfig[item.verdict]?.color} shrink-0 ml-2`}>
                      {verdictConfig[item.verdict]?.label}
                    </span>
                  )}
                </div>
                <p className=" text-[11px] text-on-surface-muted line-clamp-1">
                  {item.selectedText}
                </p>
                <div className="flex items-center gap-2">
                  {item.contextLabel && (
                    <span className=" text-[11px] text-primary-container">{item.contextLabel}</span>
                  )}
                  <span className=" text-[10px] text-on-surface-muted">
                    {new Date(item.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
