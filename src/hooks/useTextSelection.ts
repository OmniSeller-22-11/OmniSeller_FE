import { useCallback, useEffect, useState } from 'react';
import { AI_SELECTION_LIMIT } from '../config/aiAssistant';

export interface SelectionSnapshot {
  text: string;
  raw: string;
  truncated: boolean;
  anchor: { x: number; top: number; bottom: number };
  field: string | null;
  start: number | null;
  end: number | null;
}

const MIN_LENGTH = 3;
const TEXT_INPUT_TYPES = new Set(['text', 'search', 'url', 'email', 'tel']);

function isTextControl(element: Element | null): element is HTMLTextAreaElement | HTMLInputElement {
  return element instanceof HTMLTextAreaElement || (element instanceof HTMLInputElement && TEXT_INPUT_TYPES.has(element.type));
}

function fieldOf(element: Element): string | null {
  return element.closest('[data-ai-field]')?.getAttribute('data-ai-field') ?? null;
}

function ignored(element: Element): boolean {
  return element.closest('[data-ai-ignore]') !== null;
}

function snapshot(raw: string, rect: DOMRect, field: string | null, start: number | null, end: number | null): SelectionSnapshot | null {
  const trimmed = raw.trim();
  if (trimmed.length < MIN_LENGTH) return null;
  const truncated = trimmed.length > AI_SELECTION_LIMIT;
  return {
    text: truncated ? trimmed.slice(0, AI_SELECTION_LIMIT) : trimmed,
    raw,
    truncated,
    anchor: { x: rect.left + rect.width / 2, top: rect.top, bottom: rect.bottom },
    field,
    start,
    end,
  };
}

export function readSelection(): SelectionSnapshot | null {
  const active = document.activeElement;
  if (isTextControl(active)) {
    if (ignored(active)) return null;
    const { selectionStart, selectionEnd } = active;
    if (selectionStart === null || selectionEnd === null || selectionEnd <= selectionStart) return null;
    return snapshot(active.value.slice(selectionStart, selectionEnd), active.getBoundingClientRect(), fieldOf(active), selectionStart, selectionEnd);
  }
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  const node = range.commonAncestorContainer;
  const element = node instanceof Element ? node : node.parentElement;
  if (!element || ignored(element)) return null;
  return snapshot(selection.toString(), range.getBoundingClientRect(), fieldOf(element), null, null);
}

export function useTextSelection(enabled: boolean) {
  const [selection, setSelection] = useState<SelectionSnapshot | null>(null);

  useEffect(() => {
    if (!enabled) {
      setSelection(null);
      return;
    }
    let frame = 0;
    const capture = (event: Event) => {
      if (event.target instanceof Element && ignored(event.target)) return;
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => setSelection(readSelection()));
    };
    const dropWhenCollapsed = () => {
      if (isTextControl(document.activeElement)) return;
      const current = window.getSelection();
      if (!current || current.isCollapsed) setSelection(null);
    };
    const hide = () => setSelection(null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide();
      else if (event.shiftKey || event.key === 'Shift') capture(event);
    };
    document.addEventListener('mouseup', capture);
    document.addEventListener('touchend', capture);
    document.addEventListener('keyup', onKey);
    document.addEventListener('selectionchange', dropWhenCollapsed);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('mouseup', capture);
      document.removeEventListener('touchend', capture);
      document.removeEventListener('keyup', onKey);
      document.removeEventListener('selectionchange', dropWhenCollapsed);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [enabled]);

  const clear = useCallback(() => setSelection(null), []);

  return { selection, clear };
}
