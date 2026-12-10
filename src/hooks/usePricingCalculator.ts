import { pricingApi, type PricingRequest, type PricingResponseDto } from '../api/pricingApi';
import { useDebouncedCalculation, type Calculation } from './useDebouncedCalculation';

const calculate = (workspaceId: string, body: PricingRequest, signal: AbortSignal) =>
  pricingApi.calculate(workspaceId, body, signal).then((response) => response.data.data);

export function usePricingCalculator(request: PricingRequest | null): Calculation<PricingResponseDto> {
  return useDebouncedCalculation(request, calculate);
}
