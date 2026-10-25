import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
  lines?: number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  variant = 'text',
  width,
  height,
  lines = 1,
}) => {
  const baseClass = 'skeleton-shimmer rounded-[var(--radius-sm)]';

  const variantClass =
    variant === 'circular'
      ? 'rounded-full'
      : variant === 'rectangular'
        ? 'rounded-[var(--radius-md)]'
        : '';

  const style: React.CSSProperties = {
    width: width ?? (variant === 'circular' ? height ?? '2.5rem' : '100%'),
    height:
      height ??
      (variant === 'circular' ? width ?? '2.5rem' : variant === 'text' ? '1rem' : '4rem'),
  };

  if (lines > 1 && variant === 'text') {
    return (
      <div className={`flex flex-col gap-2 ${className}`}>
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={`${baseClass} ${variantClass}`}
            style={{
              ...style,
              width: i === lines - 1 ? '75%' : '100%',
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={`${baseClass} ${variantClass} ${className}`}
      style={style}
    />
  );
};
