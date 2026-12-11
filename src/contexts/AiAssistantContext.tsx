import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { AiAnswerSuggestion, AiInteractionResponse, AiListingInputs, AiPriceInputs, AiReportInputs, AiTemplate, AiUserAction, AskAiRequest } from '../api/aiApi';
import { useAiCopilot, type AskFailure } from '../hooks/useAiCopilot';
import { readSelection, useTextSelection, type SelectionSnapshot } from '../hooks/useTextSelection';
import { useWorkspaceSignals } from './WorkspaceSignalsContext';
import { AI_FIELD_LABELS, screenForPath } from '../config/aiAssistant';

export interface AiApplyTarget {
  label: string;
  read: () => string;
  write: (value: string) => void;
}

export interface AiPageContext {
  screen?: string;
  label?: string;
  productId?: string;
  shopId?: string;
  template?: AiTemplate;
  targets?: Record<string, AiApplyTarget>;
  priceInputs?: AiPriceInputs;
  campaignId?: string;
  promotionId?: string;
  listingInputs?: AiListingInputs;
  reportInputs?: AiReportInputs;
}

export interface AskOverrides {
  reportInputs?: AiReportInputs;
}

export interface ResolvedPatch {
  field: string;
  label: string;
  before: string;
  after: string;
  applicable: boolean;
  reason: string | null;
  target: AiApplyTarget | null;
}

interface UndoEntry {
  target: AiApplyTarget;
  previous: string;
}

export interface AiTurn {
  id: string;
  question: string;
  selection: SelectionSnapshot | null;
  request: AskAiRequest | null;
  status: 'streaming' | 'done' | 'error';
  headline: string;
  interaction: AiInteractionResponse | null;
  failure: AskFailure | null;
  appliedSuggestion: number | null;
  undo: UndoEntry[] | null;
  action: AiUserAction | null;
}

interface AiAssistantValue {
  open: boolean;
  mode: 'chat' | 'history';
  liveSelection: SelectionSnapshot | null;
  pinnedSelection: SelectionSnapshot | null;
  screen: string;
  screenLabel: string;
  contextLabel: string | null;
  productId: string | null;
  template: AiTemplate;
  shopId: string | null;
  turns: AiTurn[];
  busy: boolean;
  openAssistant: (useSelection?: boolean) => void;
  closeAssistant: () => void;
  showHistory: () => void;
  showChat: () => void;
  unpinSelection: () => void;
  setTemplate: (template: AiTemplate) => void;
  setShopId: (shopId: string | null) => void;
  ask: (question: string, templateOverride?: AiTemplate, overrides?: AskOverrides) => Promise<void>;
  retry: (turnId: string) => Promise<void>;
  resolveSuggestion: (turnId: string, suggestion: AiAnswerSuggestion) => ResolvedPatch[];
  applySuggestion: (turnId: string, index: number) => boolean;
  undoApply: (turnId: string) => void;
  copyText: (turnId: string, text: string) => Promise<boolean>;
  dismiss: (turnId: string, reason: string) => void;
  restore: (interaction: AiInteractionResponse) => void;
  registerPage: (context: AiPageContext) => () => void;
}

const AiAssistantContext = createContext<AiAssistantValue | null>(null);

let turnSequence = 0;

function nextTurnId(): string {
  turnSequence += 1;
  return `turn-${turnSequence}`;
}

function leadingWhitespace(value: string): string {
  return value.match(/^\s*/)?.[0] ?? '';
}

function trailingWhitespace(value: string): string {
  return value.match(/\s*$/)?.[0] ?? '';
}

function resolvePatch(field: string, from: string | null, to: string, selection: SelectionSnapshot | null, targets: Record<string, AiApplyTarget>): ResolvedPatch {
  const label = AI_FIELD_LABELS[field] ?? field;
  if (field === 'selected_text') {
    const target = selection?.field ? targets[selection.field] : undefined;
    if (!selection || !target) {
      return { field, label, before: from ?? selection?.text ?? '', after: to, applicable: false, reason: 'Đoạn này không nằm trong ô chỉnh sửa được, hãy sao chép rồi dán.', target: null };
    }
    if (selection.truncated) {
      return { field, label, before: selection.text, after: to, applicable: false, reason: 'Đoạn chọn quá dài nên chỉ gửi một phần, hãy sao chép rồi dán.', target: null };
    }
    const current = target.read();
    let start = selection.start;
    let end = selection.end;
    if (start === null || end === null || current.slice(start, end) !== selection.raw) {
      const found = current.indexOf(selection.raw);
      if (found < 0) {
        return { field, label: target.label, before: selection.text, after: to, applicable: false, reason: 'Đoạn gốc đã bị sửa sau khi hỏi, hãy bôi đen lại rồi hỏi.', target: null };
      }
      start = found;
      end = found + selection.raw.length;
    }
    const replaced = `${leadingWhitespace(selection.raw)}${to.trim()}${trailingWhitespace(selection.raw)}`;
    return { field: selection.field ?? field, label: target.label, before: current, after: `${current.slice(0, start)}${replaced}${current.slice(end)}`, applicable: true, reason: null, target };
  }
  const target = targets[field];
  if (!target) {
    return { field, label, before: from ?? '', after: to, applicable: false, reason: 'Màn hình này chưa áp dụng được trường này, hãy sao chép.', target: null };
  }
  return { field, label: target.label, before: target.read(), after: to, applicable: true, reason: null, target };
}

export const AiAssistantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { shops, refreshSubscription } = useWorkspaceSignals();
  const { askStream, recordAction } = useAiCopilot();
  const { selection: liveSelection, clear: clearLiveSelection } = useTextSelection(true);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'chat' | 'history'>('chat');
  const [pinnedSelection, setPinnedSelection] = useState<SelectionSnapshot | null>(null);
  const [pages, setPages] = useState<Array<{ token: number; context: AiPageContext }>>([]);
  const [templateOverride, setTemplateOverride] = useState<AiTemplate | null>(null);
  const [shopOverride, setShopOverride] = useState<string | null>(null);
  const [turns, setTurns] = useState<AiTurn[]>([]);
  const pageToken = useRef(0);
  const turnsRef = useRef<AiTurn[]>([]);
  turnsRef.current = turns;

  const route = useMemo(() => screenForPath(location.pathname), [location.pathname]);
  const page = pages.length > 0 ? pages[pages.length - 1].context : null;
  const template = templateOverride ?? page?.template ?? route.template;
  const defaultShopId = page?.shopId ?? shops[0]?.id ?? null;
  const shopId = shopOverride && shops.some((shop) => shop.id === shopOverride) ? shopOverride : defaultShopId;
  const targets = useMemo(() => page?.targets ?? {}, [page]);

  useEffect(() => {
    setTemplateOverride(null);
    setPinnedSelection(null);
  }, [location.pathname]);

  const updateTurn = useCallback((turnId: string, change: (turn: AiTurn) => AiTurn) => {
    setTurns((current) => current.map((turn) => (turn.id === turnId ? change(turn) : turn)));
  }, []);

  const registerPage = useCallback((context: AiPageContext) => {
    pageToken.current += 1;
    const token = pageToken.current;
    setPages((current) => [...current, { token, context }]);
    return () => setPages((current) => current.filter((entry) => entry.token !== token));
  }, []);

  const openAssistant = useCallback(
    (useSelection = true) => {
      if (useSelection) {
        const current = liveSelection ?? readSelection();
        if (current) setPinnedSelection(current);
      }
      clearLiveSelection();
      setMode('chat');
      setOpen(true);
    },
    [liveSelection, clearLiveSelection],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'j') {
        event.preventDefault();
        openAssistant(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openAssistant]);

  const run = useCallback(
    async (turnId: string, request: AskAiRequest) => {
      const outcome = await askStream(request, (delta) => updateTurn(turnId, (turn) => ({ ...turn, headline: turn.headline + delta })));
      if (outcome.ok) {
        updateTurn(turnId, (turn) => ({ ...turn, status: 'done', interaction: outcome.interaction, headline: outcome.interaction.headline ?? turn.headline }));
        void refreshSubscription();
      } else {
        updateTurn(turnId, (turn) => ({ ...turn, status: 'error', failure: outcome.failure }));
      }
    },
    [askStream, refreshSubscription, updateTurn],
  );

  const ask = useCallback(
    async (question: string, templateOverride?: AiTemplate, overrides?: AskOverrides) => {
      const trimmed = question.trim();
      if (!trimmed) return;
      const selection = pinnedSelection;
      const contextLabel = page?.label ?? null;
      const reportInputs = overrides?.reportInputs ?? page?.reportInputs;
      const request: AskAiRequest = {
        productId: page?.productId,
        shopId: reportInputs ? page?.shopId : (shopId ?? undefined),
        contextLabel: contextLabel ?? undefined,
        selectedText: selection?.text ?? contextLabel ?? trimmed,
        userQuestion: trimmed,
        template: templateOverride ?? template,
        screen: page?.screen ?? route.screen,
        priceInputs: page?.priceInputs,
        campaignId: page?.campaignId,
        promotionId: page?.promotionId,
        listingInputs: page?.listingInputs,
        reportInputs,
      };
      const turn: AiTurn = {
        id: nextTurnId(),
        question: trimmed,
        selection,
        request,
        status: 'streaming',
        headline: '',
        interaction: null,
        failure: null,
        appliedSuggestion: null,
        undo: null,
        action: null,
      };
      setTurns((current) => [...current, turn]);
      setMode('chat');
      await run(turn.id, request);
    },
    [pinnedSelection, page, shopId, template, route.screen, run],
  );

  const retry = useCallback(
    async (turnId: string) => {
      const turn = turnsRef.current.find((item) => item.id === turnId);
      if (!turn?.request) return;
      updateTurn(turnId, (current) => ({ ...current, status: 'streaming', headline: '', failure: null }));
      await run(turnId, turn.request);
    },
    [run, updateTurn],
  );

  const resolveSuggestion = useCallback(
    (turnId: string, suggestion: AiAnswerSuggestion) => {
      const turn = turnsRef.current.find((item) => item.id === turnId);
      const seen = new Set<string>();
      return suggestion.patch
        .map((patch) => resolvePatch(patch.field, patch.from, patch.to, turn?.selection ?? null, targets))
        .filter((resolved) => {
          if (seen.has(resolved.field)) return false;
          seen.add(resolved.field);
          return true;
        });
    },
    [targets],
  );

  const applySuggestion = useCallback(
    (turnId: string, index: number) => {
      const turn = turnsRef.current.find((item) => item.id === turnId);
      const suggestion = turn?.interaction?.answer?.suggestions[index];
      if (!turn?.interaction || !suggestion) return false;
      const applicable = resolveSuggestion(turnId, suggestion).filter((resolved) => resolved.applicable && resolved.target);
      if (applicable.length === 0) return false;
      const undo: UndoEntry[] = applicable.map((resolved) => ({ target: resolved.target as AiApplyTarget, previous: resolved.before }));
      applicable.forEach((resolved) => resolved.target?.write(resolved.after));
      updateTurn(turnId, (current) => ({ ...current, appliedSuggestion: index, undo, action: 'applied' }));
      void recordAction(turn.interaction.id, 'applied');
      return true;
    },
    [resolveSuggestion, recordAction, updateTurn],
  );

  const undoApply = useCallback(
    (turnId: string) => {
      const turn = turnsRef.current.find((item) => item.id === turnId);
      if (!turn?.undo) return;
      [...turn.undo].reverse().forEach((entry) => entry.target.write(entry.previous));
      updateTurn(turnId, (current) => ({ ...current, appliedSuggestion: null, undo: null }));
    },
    [updateTurn],
  );

  const copyText = useCallback(
    async (turnId: string, text: string) => {
      const turn = turnsRef.current.find((item) => item.id === turnId);
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        return false;
      }
      if (turn?.interaction) {
        updateTurn(turnId, (current) => ({ ...current, action: current.action ?? 'copied' }));
        void recordAction(turn.interaction.id, 'copied');
      }
      return true;
    },
    [recordAction, updateTurn],
  );

  const dismiss = useCallback(
    (turnId: string, reason: string) => {
      const turn = turnsRef.current.find((item) => item.id === turnId);
      if (!turn?.interaction) return;
      updateTurn(turnId, (current) => ({ ...current, action: 'dismissed' }));
      void recordAction(turn.interaction.id, 'dismissed', reason);
    },
    [recordAction, updateTurn],
  );

  const restore = useCallback((interaction: AiInteractionResponse) => {
    const turn: AiTurn = {
      id: nextTurnId(),
      question: interaction.userQuestion,
      selection: null,
      request: null,
      status: 'done',
      headline: interaction.headline ?? '',
      interaction,
      failure: null,
      appliedSuggestion: null,
      undo: null,
      action: interaction.userAction,
    };
    setTurns((current) => [...current, turn]);
    setMode('chat');
    setOpen(true);
  }, []);

  const value = useMemo<AiAssistantValue>(
    () => ({
      open,
      mode,
      liveSelection,
      pinnedSelection,
      screen: page?.screen ?? route.screen,
      screenLabel: route.label,
      contextLabel: page?.label ?? null,
      productId: page?.productId ?? null,
      template,
      shopId,
      turns,
      busy: turns.some((turn) => turn.status === 'streaming'),
      openAssistant,
      closeAssistant: () => setOpen(false),
      showHistory: () => setMode('history'),
      showChat: () => setMode('chat'),
      unpinSelection: () => setPinnedSelection(null),
      setTemplate: setTemplateOverride,
      setShopId: setShopOverride,
      ask,
      retry,
      resolveSuggestion,
      applySuggestion,
      undoApply,
      copyText,
      dismiss,
      restore,
      registerPage,
    }),
    [open, mode, liveSelection, pinnedSelection, page, route, template, shopId, turns, openAssistant, ask, retry, resolveSuggestion, applySuggestion, undoApply, copyText, dismiss, restore, registerPage],
  );

  return <AiAssistantContext.Provider value={value}>{children}</AiAssistantContext.Provider>;
};

export function useAiAssistant(): AiAssistantValue {
  const context = useContext(AiAssistantContext);
  if (!context) throw new Error('useAiAssistant must be used inside AiAssistantProvider');
  return context;
}

export function useAiPageContext(context: AiPageContext): void {
  const { registerPage } = useAiAssistant();
  const { screen, label, productId, shopId, template, targets, priceInputs, campaignId, promotionId, listingInputs, reportInputs } = context;
  useEffect(
    () => registerPage({ screen, label, productId, shopId, template, targets, priceInputs, campaignId, promotionId, listingInputs, reportInputs }),
    [registerPage, screen, label, productId, shopId, template, targets, priceInputs, campaignId, promotionId, listingInputs, reportInputs],
  );
}
