import { useEffect, useRef, useState } from 'react';
import type { ChannelKey } from '../components/landing/channels';

export interface DemoOrder {
  id: number;
  channel: ChannelKey;
  product: string;
  amount: number;
  profit: number;
}

export type DemoOrderInput = Omit<DemoOrder, 'id'>;

export interface DemoTotals {
  orders: number;
  gmv: number;
  profit: number;
}

interface DemoFeedOptions {
  feed: DemoOrderInput[];
  isActive: boolean;
  visible?: number;
  intervalMs?: number;
  initialCounts?: Record<ChannelKey, number>;
  initialTotals?: DemoTotals;
}

const ZERO_COUNTS: Record<ChannelKey, number> = { shopee: 0, tiktok: 0, web: 0 };
const ZERO_TOTALS: DemoTotals = { orders: 0, gmv: 0, profit: 0 };

export function useDemoOrderFeed({
  feed,
  isActive,
  visible = 4,
  intervalMs = 2400,
  initialCounts = ZERO_COUNTS,
  initialTotals = ZERO_TOTALS,
}: DemoFeedOptions) {
  const [orders, setOrders] = useState<DemoOrder[]>(() =>
    feed.slice(0, visible).reverse().map((order, index) => ({ ...order, id: -index - 1 }))
  );
  const [counts, setCounts] = useState(initialCounts);
  const [totals, setTotals] = useState(initialTotals);
  const [latest, setLatest] = useState<DemoOrder | null>(null);
  const cursor = useRef(visible);

  useEffect(() => {
    if (!isActive || feed.length === 0) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const order: DemoOrder = { ...feed[cursor.current % feed.length], id: cursor.current };
      cursor.current += 1;
      setOrders((list) => [order, ...list].slice(0, visible));
      setCounts((value) => ({ ...value, [order.channel]: value[order.channel] + 1 }));
      setTotals((value) => ({ orders: value.orders + 1, gmv: value.gmv + order.amount, profit: value.profit + order.profit }));
      setLatest(order);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isActive, visible, intervalMs, feed]);

  return { orders, counts, totals, latest };
}
