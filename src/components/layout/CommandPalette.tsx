import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { NAV_GROUPS, SETTINGS_ITEMS } from './navigation';

export interface PaletteAction {
  id: string;
  label: string;
  hint: string;
  icon: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
  actions: PaletteAction[];
}

interface PaletteEntry {
  id: string;
  label: string;
  hint: string;
  icon: string;
  section: string;
  run: () => void;
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase();
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose, onNavigate, actions }) => {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const reduceMotion = useReducedMotion();

  const entries = useMemo<PaletteEntry[]>(() => {
    const pages: PaletteEntry[] = [...NAV_GROUPS.flatMap((group) => group.items), ...SETTINGS_ITEMS].map((item) => ({
      id: `page-${item.route}`,
      label: item.label,
      hint: 'Mở trang',
      icon: item.icon,
      section: 'Trang',
      run: () => onNavigate(item.path),
    }));
    const tasks: PaletteEntry[] = actions.map((action) => ({ ...action, section: 'Thao tác' }));
    return [...tasks, ...pages];
  }, [actions, onNavigate]);

  const filtered = useMemo(() => {
    const needle = normalize(query.trim());
    if (!needle) return entries;
    return entries.filter((entry) => normalize(`${entry.label} ${entry.hint}`).includes(needle));
  }, [entries, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setCursor(0);
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${cursor}"]`);
    node?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  const runEntry = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    onClose();
    entry.run();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setCursor((value) => (filtered.length === 0 ? 0 : (value + 1) % filtered.length));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setCursor((value) => (filtered.length === 0 ? 0 : (value - 1 + filtered.length) % filtered.length));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      runEntry(filtered[cursor]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  let lastSection = '';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <button type="button" aria-label="Đóng tìm kiếm" onClick={onClose} className="absolute inset-0 bg-brand-ink/45 backdrop-blur-[2px] cursor-default" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Tìm trang hoặc thao tác"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.18 }}
            className="relative w-full max-w-[560px] rounded-[22px] bg-white border border-brand-line shadow-[0_40px_80px_-30px_rgba(20,20,20,0.55)] overflow-hidden"
          >
            <div className="flex items-center gap-3 px-5 h-[60px] border-b border-brand-line">
              <span className="material-symbols-outlined text-[22px] text-brand-muted">search</span>
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Tìm trang hoặc thao tác, ví dụ: lợi nhuận"
                aria-label="Từ khóa"
                className="flex-1 bg-transparent text-[16px] text-brand-ink placeholder:text-brand-muted/70 outline-none"
              />
              <kbd className="hidden sm:inline-flex h-6 items-center px-2 rounded-[6px] border border-brand-line bg-brand-paper text-[11px] text-brand-muted">Esc</kbd>
            </div>
            <ul ref={listRef} role="listbox" aria-label="Kết quả" className="max-h-[min(420px,60vh)] overflow-y-auto p-2">
              {filtered.length === 0 && (
                <li className="px-4 py-10 text-center text-[14px] text-brand-muted">Không tìm thấy trang hay thao tác nào khớp với “{query}”.</li>
              )}
              {filtered.map((entry, index) => {
                const showSection = entry.section !== lastSection;
                lastSection = entry.section;
                const selected = index === cursor;
                return (
                  <React.Fragment key={entry.id}>
                    {showSection && <li className="px-3 pt-3 pb-1.5 text-[12px] font-medium text-brand-muted">{entry.section}</li>}
                    <li role="option" aria-selected={selected} data-index={index}>
                      <button
                        type="button"
                        onMouseMove={() => setCursor(index)}
                        onClick={() => runEntry(entry)}
                        className={`w-full flex items-center gap-3 px-3 h-12 rounded-[14px] text-left cursor-pointer ${selected ? 'bg-brand-ink text-brand-paper' : 'text-brand-ink'}`}
                      >
                        <span className={`material-symbols-outlined text-[20px] ${selected ? 'text-brand-kraft' : 'text-brand-muted'}`}>{entry.icon}</span>
                        <span className="flex-1 truncate text-[14px] font-medium">{entry.label}</span>
                        <span className={`text-[12px] ${selected ? 'text-brand-paper/70' : 'text-brand-muted'}`}>{entry.hint}</span>
                      </button>
                    </li>
                  </React.Fragment>
                );
              })}
            </ul>
            <div className="hidden sm:flex items-center gap-4 px-5 h-10 border-t border-brand-line bg-brand-paper/60 text-[12px] text-brand-muted">
              <span>↑ ↓ để chọn</span>
              <span>Enter để mở</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
