import React from 'react';
import { BRAND } from '../../config/brand';

type LogoSize = 'sm' | 'md' | 'lg';
type LogoTone = 'ink' | 'paper';

interface LogoProps {
  size?: LogoSize;
  tone?: LogoTone;
  className?: string;
}

const HEIGHT: Record<LogoSize, number> = { sm: 40, md: 50, lg: 88 };

export const Logo: React.FC<LogoProps> = ({ size = 'sm', tone = 'ink', className = '' }) => {
  const variant = size === 'lg' ? BRAND.logo.full : BRAND.logo.compact;
  const height = HEIGHT[size];
  return (
    <img
      src={variant[tone]}
      alt={BRAND.logoAlt}
      height={height}
      width={Math.round(height * variant.ratio)}
      draggable={false}
      className={`block select-none ${className}`}
      style={{ height, width: 'auto' }}
    />
  );
};
