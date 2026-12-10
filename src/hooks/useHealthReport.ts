import { useCallback, useEffect, useRef, useState } from 'react';
import { aiApi, type HealthReportResponse } from '../api/aiApi';
import { useAuth } from './useAuth';

const POLL_MS = 5000;
const MAX_POLLS = 120;

export function useHealthReport() {
  const { workspace } = useAuth();
  const [report, setReport] = useState<HealthReportResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const polls = useRef(0);

  const load = useCallback(async () => {
    if (!workspace) return null;
    try {
      const next = (await aiApi.getHealthReport(workspace.id)).data.data;
      setReport(next);
      setFailed(false);
      return next;
    } catch {
      setFailed(true);
      return null;
    }
  }, [workspace]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    polls.current = 0;
    const tick = async () => {
      const next = await load();
      polls.current += 1;
      if (active && next && !next.ready && next.shopCount > 0 && polls.current < MAX_POLLS) {
        timer = setTimeout(() => void tick(), POLL_MS);
      }
    };
    void tick();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [load]);

  return { report, failed, reload: load };
}
