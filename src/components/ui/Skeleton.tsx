import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
  lines?: number;
  tone?: 'light' | 'ink';
}

const hasClass = (className: string, prefix: string) => className.split(/\s+/).some((token) => token.replace(/^!/, '').startsWith(prefix));

export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  variant = 'text',
  width,
  height,
  lines = 1,
  tone = 'light',
}) => {
  const baseClass = `${tone === 'ink' ? 'skeleton-shimmer-ink' : 'skeleton-shimmer'} rounded-[8px]`;
  const variantClass = variant === 'circular' ? 'rounded-full' : variant === 'rectangular' ? 'rounded-[12px]' : '';
  const sizedByClass = { w: hasClass(className, 'w-'), h: hasClass(className, 'h-') };

  const style: React.CSSProperties = {
    width: width ?? (sizedByClass.w ? undefined : variant === 'circular' ? height ?? '2.5rem' : '100%'),
    height: height ?? (sizedByClass.h ? undefined : variant === 'circular' ? width ?? '2.5rem' : variant === 'text' ? '1rem' : '4rem'),
  };

  if (lines > 1 && variant === 'text') {
    return (
      <div className={`flex flex-col gap-2 ${className}`} aria-hidden="true">
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} className={`${baseClass} ${variantClass}`} style={{ height: style.height ?? '1rem', width: i === lines - 1 ? '75%' : '100%' }} />
        ))}
      </div>
    );
  }

  return <div aria-hidden="true" className={`${baseClass} ${variantClass} ${className}`} style={style} />;
};
