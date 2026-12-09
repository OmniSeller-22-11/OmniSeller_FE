import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { aiApi, type AiReminderResponse } from '../api/aiApi';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { useToast } from '../components/ui/Toast';

export function useReminderActions() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { refreshReminders } = useWorkspaceSignals();
  const [dismissingId, setDismissingId] = useState<string | null>(null);

  const dismiss = useCallback(
    async (reminder: AiReminderResponse) => {
      setDismissingId(reminder.id);
      try {
        await aiApi.dismissReminder(reminder.id);
        await refreshReminders();
        toast('success', 'Đã bỏ qua nhắc việc này.');
      } catch {
        toast('error', 'Chưa bỏ qua được nhắc việc. Thử lại sau ít phút.');
      } finally {
        setDismissingId(null);
      }
    },
    [refreshReminders, toast],
  );

  const act = useCallback(
    (reminder: AiReminderResponse) => {
      if (reminder.reminderType === 'stock_low' && reminder.targetProductId) navigate(`/products/${reminder.targetProductId}/edit`);
      else if (reminder.reminderType === 'ads_below_breakeven') navigate('/ads');
      else if (reminder.reminderType === 'missing_keywords' && reminder.targetProductId) navigate(`/products/${reminder.targetProductId}/edit`);
      else navigate('/products');
    },
    [navigate],
  );

  return { dismissingId, dismiss, act };
}
