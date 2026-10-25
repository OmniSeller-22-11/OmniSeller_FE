import React from 'react';

type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'error' | 'outline';
type BadgeSize = 'sm' | 'md';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-surface-container-high text-on-surface-variant',
  primary: 'bg-primary-fixed text-primary',
  success: 'bg-success-container text-success border border-success/20',
  warning: 'bg-warning-container text-warning border border-warning/20',
  error: 'bg-error-container text-on-error-container border border-error/20',
  outline: 'bg-transparent text-on-surface-variant border border-outline-border',
};

const dotColors: Record<BadgeVariant, string> = {
  default: 'bg-on-surface-muted',
  primary: 'bg-primary-container',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
  outline: 'bg-on-surface-muted',
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: 'px-1.5 py-0.5 text-[10px]',
  md: 'px-2 py-0.5 text-[11px]',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  size = 'md',
  dot = false,
  children,
  className = '',
  ...props
}) => {
  return (
    <span
      className={`
        inline-flex items-center gap-1 font-semibold rounded-full whitespace-nowrap
        ${variantClasses[variant]} ${sizeClasses[size]} ${className}
      `.trim()}
      {...props}
    >
      {dot && (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[variant]}`} />
      )}
      {children}
    </span>
  );
};
