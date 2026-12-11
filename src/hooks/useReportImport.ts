import { useCallback, useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { shopApi, type ImportReportType, type SyncJobDto } from '../api/shopApi';
import { useAuth } from './useAuth';

const POLL_MS = 1500;
const FINISHED = new Set(['completed', 'failed']);

export function useReportImport(reportType: ImportReportType) {
  const { workspace } = useAuth();
  const [job, setJob] = useState<SyncJobDto | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const target = useRef<{ shopId: string; jobId: number } | null>(null);

  useEffect(() => {
    if (!workspace || !job || FINISHED.has(job.status) || !target.current) return;
    const { shopId, jobId } = target.current;
    const timer = window.setTimeout(() => {
      shopApi
        .getSyncJob(workspace.id, shopId, jobId)
        .then((response) => setJob(response.data.data))
        .catch(() => setError('Mất kết nối khi theo dõi lượt nhập. Tải lại trang để xem kết quả.'));
    }, POLL_MS);
    return () => window.clearTimeout(timer);
  }, [workspace, job]);

  const start = useCallback(
    async (shopId: string, file: File) => {
      if (!workspace) return;
      setUploading(true);
      setError(null);
      setJob(null);
      try {
        const response = await shopApi.importFile(workspace.id, shopId, reportType, file);
        target.current = { shopId, jobId: response.data.data.id };
        setJob(response.data.data);
      } catch (reason: unknown) {
        const message = isAxiosError(reason) ? (reason.response?.data as { message?: string } | undefined)?.message : undefined;
        setError(message ?? 'Chưa tải được tệp lên. Kiểm tra kết nối rồi thử lại.');
      } finally {
        setUploading(false);
      }
    },
    [workspace, reportType],
  );

  const reset = useCallback(() => {
    target.current = null;
    setJob(null);
    setError(null);
  }, []);

  return { job, uploading, error, start, reset, finished: job !== null && FINISHED.has(job.status) };
}
