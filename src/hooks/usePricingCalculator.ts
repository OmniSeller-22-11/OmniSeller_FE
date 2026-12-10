import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { pricingApi, type PricingRequest, type PricingResponseDto } from '../api/pricingApi';
import { useAuth } from './useAuth';

const DEBOUNCE_MS = 200;

export interface PricingCalculation {
  result: PricingResponseDto | null;
  loading: boolean;
  error: string | null;
}

export function usePricingCalculator(request: PricingRequest | null): PricingCalculation {
  const { workspace } = useAuth();
  const [result, setResult] = useState<PricingResponseDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = request ? JSON.stringify(request) : null;

  useEffect(() => {
    if (!workspace || !key) {
      setResult(null);
      setLoading(false);
      return;
    }
    const body = JSON.parse(key) as PricingRequest;
    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(() => {
      pricingApi
        .calculate(workspace.id, body, controller.signal)
        .then((response) => {
          setResult(response.data.data);
          setError(null);
        })
        .catch((reason: unknown) => {
          if (controller.signal.aborted) return;
          setError(
            isAxiosError(reason) && reason.response?.status === 403
              ? 'Gói hiện tại chưa mở máy tính giá.'
              : 'Chưa tính được lãi. Kiểm tra kết nối rồi thử lại.',
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [workspace, key]);

  return { result, loading, error };
}
