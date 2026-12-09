import { slotNumber, slotString } from '../../hooks/useSlot';
import type { DemoOrderInput } from '../../hooks/useDemoOrderFeed';
import type { SlotRecord } from '../../types/site';
import type { ChannelKey } from './channels';

const CHANNEL_KEYS: ChannelKey[] = ['shopee', 'tiktok', 'web'];

export function toChannel(value: string): ChannelKey {
  return CHANNEL_KEYS.includes(value as ChannelKey) ? (value as ChannelKey) : 'shopee';
}

export function toDemoOrders(items: SlotRecord[]): DemoOrderInput[] {
  return items
    .map((item) => ({
      product: slotString(item, 'product'),
      channel: toChannel(slotString(item, 'channel', 'shopee')),
      amount: slotNumber(item, 'amount'),
      profit: slotNumber(item, 'profit'),
    }))
    .filter((order) => order.product.trim().length > 0);
}
