import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { shopApi, type ShopResponseDto } from '../api/shopApi';
import { aiApi, type AiReminderResponse } from '../api/aiApi';
import { billingApi, type SubscriptionResponse } from '../api/billingApi';
import { needsReconnect } from '../config/channels';

export interface QuickSyncResult {
  requested: number;
  failed: number;
}

interface WorkspaceSignalsValue {
  shops: ShopResponseDto[];
  openReminders: AiReminderResponse[];
  subscription: SubscriptionResponse | null;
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
      setSubscription(res.data.data ?? null);
    } catch {
      return;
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
    if (!workspaceId) return { requested: 0, failed: 0 };
    const targets = shops.filter((shop) => !needsReconnect(shop.connectionStatus));
    if (targets.length === 0) return { requested: 0, failed: 0 };
    setSyncing(true);
    try {
      const results = await Promise.allSettled(targets.map((shop) => shopApi.triggerSync(workspaceId, shop.id)));
      const failed = results.filter((result) => result.status === 'rejected').length;
      setLastSyncRequestedAt(new Date());
      await refreshShops();
      return { requested: targets.length, failed };
    } finally {
      setSyncing(false);
    }
  }, [workspaceId, shops, refreshShops]);

  const value = useMemo<WorkspaceSignalsValue>(
    () => ({
      shops,
      openReminders,
      subscription,
      loaded,
      syncing,
      lastSyncRequestedAt,
      refreshShops,
      refreshReminders,
      refreshSubscription,
      quickSync,
    }),
    [shops, openReminders, subscription, loaded, syncing, lastSyncRequestedAt, refreshShops, refreshReminders, refreshSubscription, quickSync],
  );

  return <WorkspaceSignalsContext.Provider value={value}>{children}</WorkspaceSignalsContext.Provider>;
};

const FALLBACK: WorkspaceSignalsValue = {
  shops: [],
  openReminders: [],
  subscription: null,
  loaded: false,
  syncing: false,
  lastSyncRequestedAt: null,
  refreshShops: async () => undefined,
  refreshReminders: async () => undefined,
  refreshSubscription: async () => undefined,
  quickSync: async () => ({ requested: 0, failed: 0 }),
};

export function useWorkspaceSignals(): WorkspaceSignalsValue {
  return useContext(WorkspaceSignalsContext) ?? FALLBACK;
}
