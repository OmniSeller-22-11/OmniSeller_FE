import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { aiApi, type AiReminderResponse } from '../api/aiApi';
import { useAuth } from './useAuth';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { useToast } from '../components/ui/Toast';

const FALLBACK_PATH: Partial<Record<AiReminderResponse['reminderType'], string>> = {
  ads_below_breakeven: '/ads',
  promotion_negative_margin: '/promotions',
  price_below_breakeven: '/pricing',
  shop_sync: '/stores',
};

export function useReminderActions() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { workspace } = useAuth();
  const { refreshReminders } = useWorkspaceSignals();
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const dismiss = useCallback(
    async (reminder: AiReminderResponse) => {
      setDismissingId(reminder.id);
      try {
        await aiApi.dismissReminder(reminder.id);
        await refreshReminders();
        toast('success', 'Đã bỏ qua. Việc này chỉ quay lại nếu vấn đề tái diễn.');
      } catch {
        toast('error', 'Chưa bỏ qua được nhắc việc. Thử lại sau ít phút.');
      } finally {
        setDismissingId(null);
      }
    },
    [refreshReminders, toast],
  );

  const snooze = useCallback(
    async (reminder: AiReminderResponse, days: number) => {
      setDismissingId(reminder.id);
      try {
        await aiApi.snoozeReminder(reminder.id, days);
        await refreshReminders();
        toast('success', `Đã hoãn ${days} ngày.`);
      } catch {
        toast('error', 'Chưa hoãn được nhắc việc. Thử lại sau ít phút.');
      } finally {
        setDismissingId(null);
      }
    },
    [refreshReminders, toast],
  );

  const act = useCallback(
    (reminder: AiReminderResponse) => {
      if (reminder.actionPath) navigate(reminder.actionPath);
      else if (reminder.targetProductId) navigate(`/products/${reminder.targetProductId}/edit`);
      else navigate(FALLBACK_PATH[reminder.reminderType] ?? '/products');
    },
    [navigate],
  );

  const rescan = useCallback(async () => {
    if (!workspace) return;
    setScanning(true);
    try {
      await aiApi.scanReminders(workspace.id);
      await refreshReminders();
    } catch {
      toast('error', 'Chưa quét lại được. Thử lại sau ít phút.');
    } finally {
      setScanning(false);
    }
  }, [workspace, refreshReminders, toast]);

  return { dismissingId, dismiss, snooze, act, rescan, scanning };
}
