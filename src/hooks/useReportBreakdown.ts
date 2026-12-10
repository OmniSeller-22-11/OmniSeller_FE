import { useCallback, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { reportApi, type ReportBreakdownDto } from '../api/reportApi';
import { useAuth } from './useAuth';

const LOCKED_MESSAGE = 'Gói hiện tại chưa mở báo cáo.';
const FAILED_MESSAGE = 'Chưa tải được báo cáo. Thử tải lại.';

export interface ReportBreakdownState {
  report: ReportBreakdownDto | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useReportBreakdown(days: number, shopId: string | null): ReportBreakdownState {
  const { workspace } = useAuth();
  const [report, setReport] = useState<ReportBreakdownDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!workspace) return;
    let active = true;
    setLoading(true);
    reportApi
      .getReportBreakdown(workspace.id, days, shopId)
      .then((response) => {
        if (!active) return;
        setReport(response.data.data);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setReport(null);
        setError(isAxiosError(reason) && reason.response?.status === 403 ? LOCKED_MESSAGE : FAILED_MESSAGE);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspace, days, shopId, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  return { report, loading, error, reload };
}
