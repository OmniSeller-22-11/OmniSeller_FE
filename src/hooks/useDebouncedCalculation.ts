import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { useAuth } from './useAuth';

const DEBOUNCE_MS = 200;
const LOCKED_MESSAGE = 'Gói hiện tại chưa mở tính năng này.';
const FAILED_MESSAGE = 'Chưa tính được. Kiểm tra kết nối rồi thử lại.';

export interface Calculation<T> {
  result: T | null;
  loading: boolean;
  error: string | null;
}

export function useDebouncedCalculation<Req, Res>(
  request: Req | null,
  run: (workspaceId: string, body: Req, signal: AbortSignal) => Promise<Res>,
  debounceMs = DEBOUNCE_MS,
): Calculation<Res> {
  const { workspace } = useAuth();
  const [result, setResult] = useState<Res | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = request ? JSON.stringify(request) : null;

  useEffect(() => {
    if (!workspace || !key) {
      setResult(null);
      setLoading(false);
      return;
    }
    const body = JSON.parse(key) as Req;
    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(() => {
      run(workspace.id, body, controller.signal)
        .then((value) => {
          setResult(value);
          setError(null);
        })
        .catch((reason: unknown) => {
          if (controller.signal.aborted) return;
          if (isAxiosError(reason) && reason.response?.status === 400) {
            const message = (reason.response.data as { message?: string } | undefined)?.message;
            setError(message ?? FAILED_MESSAGE);
            return;
          }
          setError(isAxiosError(reason) && reason.response?.status === 403 ? LOCKED_MESSAGE : FAILED_MESSAGE);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, debounceMs);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [workspace, key, run, debounceMs]);

  return { result, loading, error };
}
