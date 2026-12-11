import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { shopApi, type ShopResponseDto, type SyncJobDto } from '../api/shopApi';
import { aiApi, type AiReminderResponse } from '../api/aiApi';
import { billingApi, type AiUsageResponse, type SubscriptionResponse } from '../api/billingApi';
import { needsReconnect } from '../config/channels';

export interface QuickSyncResult {
  requested: number;
  completed: number;
  failed: number;
  pending: number;
  unsent: number;
  failureMessage: string | null;
}

type ShopSyncOutcome = { status: 'completed' | 'failed' | 'pending' | 'unsent'; message: string | null };

const SYNC_POLLS = 6;
const SYNC_POLL_MS = 2000;
const ACTIVE_JOB: ReadonlyArray<SyncJobDto['status']> = ['queued', 'running', 'retrying'];
const EMPTY_SYNC: QuickSyncResult = { requested: 0, completed: 0, failed: 0, pending: 0, unsent: 0, failureMessage: null };

interface WorkspaceSignalsValue {
  shops: ShopResponseDto[];
  openReminders: AiReminderResponse[];
  subscription: SubscriptionResponse | null;
  aiUsage: AiUsageResponse | null;
  loaded: boolean;
  syncing: boolean;
  lastSyncRequestedAt: Date | null;
  refreshShops: () => Promise<void>;
  refreshReminders: () => Promise<void>;
  refreshSubscription: () => Promise<void>;
  quickSync: () => Promise<QuickSyncResult>;
}

const WorkspaceSignalsContext = createContext<WorkspaceSignalsValue | null>(null);

export const WorkspaceSignalsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { workspace } = useAuth();
  const workspaceId = workspace?.id;
  const [shops, setShops] = useState<ShopResponseDto[]>([]);
  const [openReminders, setOpenReminders] = useState<AiReminderResponse[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionResponse | null>(null);
  const [aiUsage, setAiUsage] = useState<AiUsageResponse | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncRequestedAt, setLastSyncRequestedAt] = useState<Date | null>(null);

  const refreshShops = useCallback(async () => {
    if (!workspaceId) return;
    try {
      const res = await shopApi.getShops(workspaceId);
      setShops(res.data.data ?? []);
    } catch {
      return;
    }
  }, [workspaceId]);

  const refreshReminders = useCallback(async () => {
    if (!workspaceId) return;
    try {
      const res = await aiApi.getReminders(workspaceId);
      setOpenReminders((res.data.data ?? []).filter((reminder) => reminder.status === 'open'));
    } catch {
      return;
    }
  }, [workspaceId]);

  const refreshSubscription = useCallback(async () => {
    if (!workspaceId) return;
    try {
      const res = await billingApi.getSubscription(workspaceId);
      const current = res.data.data ?? null;
      setSubscription(current);
      setAiUsage(current ? { used: current.aiUsedCount, quota: current.aiQuotaMonthly, resetDate: current.aiQuotaResetDate } : null);
      return;
    } catch {
      setSubscription(null);
    }
    try {
      const res = await billingApi.getAiUsage(workspaceId);
      setAiUsage(res.data.data ?? null);
    } catch {
      setAiUsage(null);
    }
  }, [workspaceId]);

  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    Promise.allSettled([refreshShops(), refreshReminders(), refreshSubscription()]).then(() => {
      if (active) setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [workspaceId, refreshShops, refreshReminders, refreshSubscription]);

  const quickSync = useCallback(async (): Promise<QuickSyncResult> => {
    if (!workspaceId) return EMPTY_SYNC;
    const targets = shops.filter((shop) => !needsReconnect(shop.connectionStatus));
    if (targets.length === 0) return EMPTY_SYNC;
    const syncShop = async (shopId: string): Promise<ShopSyncOutcome> => {
      let job: SyncJobDto;
      try {
        job = (await shopApi.triggerSync(workspaceId, shopId)).data.data;
      } catch {
        return { status: 'unsent', message: null };
      }
      try {
        for (let attempt = 0; attempt < SYNC_POLLS && ACTIVE_JOB.includes(job.status); attempt++) {
          await new Promise((resolve) => window.setTimeout(resolve, SYNC_POLL_MS));
          job = (await shopApi.getSyncJob(workspaceId, shopId, job.id)).data.data;
        }
      } catch {
        return { status: 'pending', message: null };
      }
      if (job.status === 'completed') return { status: 'completed', message: null };
      if (job.status === 'failed') return { status: 'failed', message: job.errorMessage };
      return { status: 'pending', message: null };
    };
    setSyncing(true);
    try {
      const outcomes = await Promise.all(targets.map((shop) => syncShop(shop.id)));
      setLastSyncRequestedAt(new Date());
      await refreshShops();
      const count = (status: ShopSyncOutcome['status']) => outcomes.filter((outcome) => outcome.status === status).length;
      return {
        requested: targets.length,
        completed: count('completed'),
        failed: count('failed'),
        pending: count('pending'),
        unsent: count('unsent'),
        failureMessage: outcomes.find((outcome) => outcome.status === 'failed' && outcome.message)?.message ?? null,
      };
    } finally {
      setSyncing(false);
    }
  }, [workspaceId, shops, refreshShops]);

  const value = useMemo<WorkspaceSignalsValue>(
    () => ({
      shops,
      openReminders,
      subscription,
      aiUsage,
      loaded,
      syncing,
      lastSyncRequestedAt,
      refreshShops,
      refreshReminders,
      refreshSubscription,
      quickSync,
    }),
    [shops, openReminders, subscription, aiUsage, loaded, syncing, lastSyncRequestedAt, refreshShops, refreshReminders, refreshSubscription, quickSync],
  );

  return <WorkspaceSignalsContext.Provider value={value}>{children}</WorkspaceSignalsContext.Provider>;
};

const FALLBACK: WorkspaceSignalsValue = {
  shops: [],
  openReminders: [],
  subscription: null,
  aiUsage: null,
  loaded: false,
  syncing: false,
  lastSyncRequestedAt: null,
  refreshShops: async () => undefined,
  refreshReminders: async () => undefined,
  refreshSubscription: async () => undefined,
  quickSync: async () => EMPTY_SYNC,
};

export function useWorkspaceSignals(): WorkspaceSignalsValue {
  return useContext(WorkspaceSignalsContext) ?? FALLBACK;
}
