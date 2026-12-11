import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { SelectionSnapshot } from '../../hooks/useTextSelection';

interface AskAiFloatingButtonProps {
  selection: SelectionSnapshot;
  onAsk: () => void;
}

const BUTTON_OFFSET = 46;
const EDGE = 16;
const HEADER_SPACE = 120;

function shortcutLabel(): string {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘J' : 'Ctrl J';
}

export const AskAiFloatingButton: React.FC<AskAiFloatingButtonProps> = ({ selection, onAsk }) => {
  const reduceMotion = useReducedMotion();
  const top = selection.anchor.top > HEADER_SPACE ? selection.anchor.top - BUTTON_OFFSET : selection.anchor.bottom + 10;
  const left = Math.min(Math.max(selection.anchor.x, EDGE + 90), window.innerWidth - EDGE - 90);
  return (
    <motion.button
      type="button"
      data-ai-ignore=""
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.14 }}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onAsk}
      style={{ position: 'fixed', left, top }}
      className="-translate-x-1/2 z-[60] h-9 pl-3 pr-2 rounded-full bg-brand-ink text-brand-paper shadow-[0_12px_28px_-12px_rgba(20,20,20,0.7)] text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-kraft/40"
    >
      <span className="material-symbols-outlined text-[17px] text-brand-kraft">auto_awesome</span>
      Hỏi AI
      <kbd className="ml-1 h-6 px-1.5 rounded-[6px] bg-white/10 text-[11px] font-medium text-brand-paper/80 flex items-center">{shortcutLabel()}</kbd>
    </motion.button>
  );
};
