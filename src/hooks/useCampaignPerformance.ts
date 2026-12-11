import { useEffect, useState } from 'react';
import { adsApi, type AdCampaignPerformanceDto } from '../api/adsApi';
import { useAuth } from './useAuth';

export function useCampaignPerformance(campaignId: string | null, reloadKey = 0) {
  const { workspace } = useAuth();
  const [performance, setPerformance] = useState<AdCampaignPerformanceDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!workspace || !campaignId) {
      setPerformance(null);
      return;
    }
    let active = true;
    setLoading(true);
    setFailed(false);
    adsApi
      .getPerformance(workspace.id, campaignId)
      .then((response) => {
        if (active) setPerformance(response.data.data);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspace, campaignId, reloadKey]);

  return { performance, loading, failed };
}
