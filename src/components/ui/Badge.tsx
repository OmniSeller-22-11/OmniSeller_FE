import React from 'react';

type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'error' | 'outline' | 'ink';
type BadgeSize = 'sm' | 'md';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-brand-sand text-[#4A443D]',
  primary: 'bg-[#F6E4E1] text-brand-accent',
  success: 'bg-success-container text-success',
  warning: 'bg-warning-container text-warning',
  error: 'bg-error-container text-on-error-container',
  outline: 'bg-white text-[#4A443D] border border-brand-line',
  ink: 'bg-brand-ink text-brand-paper',
};

const dotColors: Record<BadgeVariant, string> = {
  default: 'bg-brand-muted',
  primary: 'bg-brand-accent',
  success: 'bg-success',
  warning: 'bg-[#D08A1E]',
  error: 'bg-error',
  outline: 'bg-brand-muted',
  ink: 'bg-brand-kraft',
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: 'h-5 px-2 text-[11px]',
  md: 'h-6 px-2.5 text-[12px]',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  size = 'md',
  dot = false,
  children,
  className = '',
  ...props
}) => (
  <span
    className={`inline-flex items-center gap-1.5 font-semibold rounded-full whitespace-nowrap ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    {...props}
  >
    {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[variant]}`} />}
    {children}
  </span>
);
