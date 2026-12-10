import { useEffect, useState } from 'react';
import { productApi, type ProductChannelDto, type ProductOrderLineDto } from '../api/productApi';
import { useAuth } from './useAuth';

export function useProductInsights(productId: string | undefined) {
  const { workspace } = useAuth();
  const [channels, setChannels] = useState<ProductChannelDto[] | null>(null);
  const [orders, setOrders] = useState<ProductOrderLineDto[] | null>(null);

  useEffect(() => {
    if (!workspace || !productId) return;
    let active = true;
    productApi
      .getChannels(workspace.id, productId)
      .then((response) => active && setChannels(response.data.data ?? []))
      .catch(() => active && setChannels([]));
    productApi
      .getRecentOrders(workspace.id, productId, 10)
      .then((response) => active && setOrders(response.data.data ?? []))
      .catch(() => active && setOrders([]));
    return () => {
      active = false;
    };
  }, [workspace, productId]);

  return { channels, orders };
}
