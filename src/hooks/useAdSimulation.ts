import { adsApi, type AdEconomicsDto, type AdSimulationRequest } from '../api/adsApi';
import { useDebouncedCalculation, type Calculation } from './useDebouncedCalculation';

const simulate = (workspaceId: string, body: AdSimulationRequest, signal: AbortSignal) =>
  adsApi.simulate(workspaceId, body, signal).then((response) => response.data.data);

export function useAdSimulation(request: AdSimulationRequest | null): Calculation<AdEconomicsDto> {
  return useDebouncedCalculation(request, simulate);
}
