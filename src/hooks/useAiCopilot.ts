import { useCallback, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { useAuth } from './useAuth';
import { aiApi, type AiInteractionResponse, type AiUserAction, type AskAiRequest } from '../api/aiApi';
import type { ApiResponse } from '../api/authApi';
import { workspaceApi } from '../api/workspaceApi';
import { createSseParser } from '../services/sseParser';

export type AskFailureReason = 'quota' | 'rate_limited' | 'locked' | 'unavailable' | 'failed';

export interface AskFailure {
  reason: AskFailureReason;
  message: string | null;
  retryAfterSeconds: number | null;
}

export type AskOutcome =
  | { ok: true; interaction: AiInteractionResponse }
  | { ok: false; reason: AskFailureReason; failure: AskFailure };

interface ErrorPayload {
  status?: number;
  error?: string;
  message?: string;
}

function classify(status: number | undefined, error: string | undefined, message: string | undefined, retryAfter: string | null): AskFailure {
  const seconds = retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) : null;
  if (status === 429 && error === 'RATE_LIMITED') return { reason: 'rate_limited', message: message ?? null, retryAfterSeconds: seconds };
  if (status === 429) return { reason: 'quota', message: message ?? null, retryAfterSeconds: null };
  if (status === 403) return { reason: 'locked', message: message ?? null, retryAfterSeconds: null };
  if (status === 503) return { reason: 'unavailable', message: message ?? null, retryAfterSeconds: null };
  return { reason: 'failed', message: message ?? null, retryAfterSeconds: null };
}

function failed(failure: AskFailure): AskOutcome {
  return { ok: false, reason: failure.reason, failure };
}

async function readErrorPayload(data: unknown): Promise<ErrorPayload> {
  if (typeof ReadableStream !== 'undefined' && data instanceof ReadableStream) {
    try {
      return JSON.parse(await new Response(data).text()) as ErrorPayload;
    } catch {
      return {};
    }
  }
  if (data && typeof data === 'object') return data as ErrorPayload;
  return {};
}

async function failureFromError(error: unknown): Promise<AskFailure> {
  if (!isAxiosError(error) || !error.response) return classify(undefined, undefined, undefined, null);
  const payload = await readErrorPayload(error.response.data);
  const retryAfter = error.response.headers?.['retry-after'];
  return classify(error.response.status, payload.error, payload.message, retryAfter ? String(retryAfter) : null);
}

export function useAiCopilot() {
  const { workspace } = useAuth();

  const ask = useCallback(
    async (request: AskAiRequest): Promise<AskOutcome> => {
      if (!workspace) return failed(classify(undefined, undefined, undefined, null));
      try {
        const res = await aiApi.askAi(workspace.id, request);
        return { ok: true, interaction: res.data.data };
      } catch (error: unknown) {
        return failed(await failureFromError(error));
      }
    },
    [workspace],
  );

  const askStream = useCallback(
    async (request: AskAiRequest, onHeadline: (delta: string) => void): Promise<AskOutcome> => {
      if (!workspace) return failed(classify(undefined, undefined, undefined, null));
      try {
        const res = await aiApi.askAiStream(workspace.id, request);
        const stream = res.data;
        if (!stream || typeof stream.getReader !== 'function') return ask(request);
        const result: { outcome: AskOutcome | null } = { outcome: null };
        const push = createSseParser(({ event, data }) => {
          if (event === 'headline') {
            onHeadline((JSON.parse(data) as { delta: string }).delta);
          } else if (event === 'answer') {
            result.outcome = { ok: true, interaction: (JSON.parse(data) as ApiResponse<AiInteractionResponse>).data };
          } else if (event === 'error') {
            const payload = JSON.parse(data) as ErrorPayload;
            result.outcome = failed(classify(payload.status, payload.error, payload.message, null));
          }
        });
        const reader = stream.getReader();
        const decoder = new TextDecoder();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          push(decoder.decode(value, { stream: true }));
        }
        push(decoder.decode());
        return result.outcome ?? failed(classify(undefined, undefined, undefined, null));
      } catch (error: unknown) {
        return failed(await failureFromError(error));
      }
    },
    [workspace, ask],
  );

  const recordAction = useCallback(async (interactionId: string, action: AiUserAction, reason?: string) => {
    try {
      await aiApi.updateAction(interactionId, action, reason);
    } catch {
      return;
    }
  }, []);

  return { ask, askStream, recordAction };
}

export function useAiHistory(search: string) {
  const { workspace, user } = useAuth();
  const [membershipId, setMembershipId] = useState<string | null>(null);
  const [items, setItems] = useState<AiInteractionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!workspace || !user) return;
    let active = true;
    workspaceApi
      .getMembers(workspace.id)
      .then((res) => {
        if (!active) return;
        const me = (res.data.data ?? []).find((member) => member.email.toLowerCase() === user.email.toLowerCase());
        setMembershipId(me?.id ?? null);
        if (!me) {
          setLoading(false);
          setFailed(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
        setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [workspace, user]);

  useEffect(() => {
    if (!membershipId) return;
    let active = true;
    setLoading(true);
    setFailed(false);
    const handle = window.setTimeout(() => {
      aiApi
        .getHistory(membershipId, search || undefined)
        .then((res) => active && setItems(res.data.data.items ?? []))
        .catch(() => active && setFailed(true))
        .finally(() => active && setLoading(false));
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(handle);
    };
  }, [membershipId, search]);

  return { items, loading, failed };
}
