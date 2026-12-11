import { useEffect, useState } from 'react';
import { promotionApi, type PromotionSimulationDto, type PromotionSimulationRequest } from '../api/promotionApi';
import { useDebouncedCalculation, type Calculation } from './useDebouncedCalculation';
import { useAuth } from './useAuth';

const LIVE_DEBOUNCE_MS = 120;

const simulate = (workspaceId: string, body: PromotionSimulationRequest, signal: AbortSignal) =>
  promotionApi.simulate(workspaceId, body, signal).then((response) => response.data.data);

export function usePromotionSimulation(request: PromotionSimulationRequest | null): Calculation<PromotionSimulationDto> {
  return useDebouncedCalculation(request, simulate, LIVE_DEBOUNCE_MS);
}

export function useSavedPromotionSimulation(promotionId: string | null) {
  const { workspace } = useAuth();
  const [simulation, setSimulation] = useState<PromotionSimulationDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!workspace || !promotionId) {
      setSimulation(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    promotionApi
      .getSimulation(workspace.id, promotionId)
      .then((response) => {
        if (active) setSimulation(response.data.data);
      })
      .catch(() => {
        if (active) setError('Chưa tính được lãi từng SKU. Kiểm tra gian hàng đã gắn và giá vốn sản phẩm.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspace, promotionId]);

  return { simulation, loading, error };
}
