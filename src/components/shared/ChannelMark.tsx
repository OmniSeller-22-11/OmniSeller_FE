import React from 'react';
import { channelMeta } from '../../config/channels';

interface ChannelMarkProps {
  channel: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = {
  sm: 'w-6 h-6 rounded-[7px] text-[11px]',
  md: 'w-9 h-9 rounded-[11px] text-[14px]',
  lg: 'w-12 h-12 rounded-[14px] text-[18px]',
};

export const ChannelMark: React.FC<ChannelMarkProps> = ({ channel, size = 'md', className = '' }) => {
  const meta = channelMeta(channel);
  return (
    <span
      aria-label={meta.label}
      title={meta.label}
      className={`inline-flex shrink-0 items-center justify-center font-display font-extrabold text-white ${SIZES[size]} ${className}`}
      style={{ backgroundColor: meta.color }}
    >
      {meta.short}
    </span>
  );
};
