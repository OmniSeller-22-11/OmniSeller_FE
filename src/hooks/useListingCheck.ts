import { productApi, type ListingCheckDto, type ListingDraftRequest } from '../api/productApi';
import { useDebouncedCalculation, type Calculation } from './useDebouncedCalculation';

const LISTING_DEBOUNCE_MS = 300;

const check = (workspaceId: string, body: ListingDraftRequest, signal: AbortSignal) =>
  productApi.checkListing(workspaceId, body, signal).then((response) => response.data.data);

export function useListingCheck(draft: ListingDraftRequest | null): Calculation<ListingCheckDto> {
  return useDebouncedCalculation(draft, check, LISTING_DEBOUNCE_MS);
}
