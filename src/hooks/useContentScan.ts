import { contentApi, type ContentScanDto, type ContentScanRequest } from '../api/contentApi';
import { useDebouncedCalculation, type Calculation } from './useDebouncedCalculation';

const SCAN_DEBOUNCE_MS = 250;

const scan = (workspaceId: string, body: ContentScanRequest, signal: AbortSignal) =>
  contentApi.scan(workspaceId, body, signal).then((response) => response.data.data);

export function useContentScan(request: ContentScanRequest | null): Calculation<ContentScanDto> {
  return useDebouncedCalculation(request, scan, SCAN_DEBOUNCE_MS);
}
