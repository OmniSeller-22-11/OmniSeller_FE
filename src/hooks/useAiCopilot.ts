import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { aiApi, type AiInteractionResponse, type AskAiRequest } from '../api/aiApi';
import { workspaceApi } from '../api/workspaceApi';

export type AskOutcome =
  | { ok: true; interaction: AiInteractionResponse }
  | { ok: false; reason: 'quota' | 'failed' };

export function useAiCopilot() {
  const { workspace } = useAuth();

  const ask = useCallback(
    async (request: AskAiRequest): Promise<AskOutcome> => {
      if (!workspace) return { ok: false, reason: 'failed' };
      try {
        const res = await aiApi.askAi(workspace.id, request);
        return { ok: true, interaction: res.data.data };
      } catch (error: unknown) {
        const status = (error as { response?: { status?: number } }).response?.status;
        return { ok: false, reason: status === 429 ? 'quota' : 'failed' };
      }
    },
    [workspace],
  );

  const recordAction = useCallback(async (interactionId: string, action: 'applied' | 'copied' | 'dismissed') => {
    try {
      await aiApi.updateAction(interactionId, action);
    } catch {
      return;
    }
  }, []);

  return { ask, recordAction };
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
