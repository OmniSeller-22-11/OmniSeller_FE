import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { aiApi, type AiReminderResponse } from '../api/aiApi';
import { useAuth } from './useAuth';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { useToast } from '../components/ui/Toast';
import { useAiAssistant } from '../contexts/AiAssistantContext';
import { RADAR_REFRESH_DELAY_MS } from '../config/radar';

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
  const { restore } = useAiAssistant();
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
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
    async (reminder: AiReminderResponse) => {
      const path = reminder.actionPath
        ?? (reminder.targetProductId ? `/products/${reminder.targetProductId}/edit` : FALLBACK_PATH[reminder.reminderType] ?? '/products');
      if (!reminder.prepared || !workspace) {
        navigate(path);
        return;
      }
      setOpeningId(reminder.id);
      try {
        const res = await aiApi.openReminder(workspace.id, reminder.id);
        navigate(path);
        const interaction = res.data.data;
        if (interaction) restore(interaction);
        else toast('info', 'Số liệu vừa đổi nên câu trả lời soạn sẵn không còn khớp. Bấm Hỏi AI trên trang này để có câu trả lời mới.');
      } catch {
        navigate(path);
        toast('error', 'Chưa mở được câu trả lời AI soạn sẵn. Bạn vẫn có thể hỏi AI ngay trên trang này.');
      } finally {
        setOpeningId(null);
      }
    },
    [navigate, workspace, restore, toast],
  );

  const rescan = useCallback(async () => {
    if (!workspace) return;
    setScanning(true);
    try {
      await aiApi.scanReminders(workspace.id);
      await refreshReminders();
      window.setTimeout(() => void refreshReminders(), RADAR_REFRESH_DELAY_MS);
    } catch {
      toast('error', 'Chưa quét lại được. Thử lại sau ít phút.');
    } finally {
      setScanning(false);
    }
  }, [workspace, refreshReminders, toast]);

  return { dismissingId, openingId, dismiss, snooze, act, rescan, scanning };
}
