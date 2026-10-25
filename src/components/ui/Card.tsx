import React from 'react';

type CardVariant = 'elevated' | 'outlined' | 'filled';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hoverable?: boolean;
}

const variantClasses: Record<CardVariant, string> = {
  elevated: 'bg-surface-container-lowest border border-outline-border shadow-sm',
  outlined: 'bg-surface-container-lowest border border-outline-border',
  filled: 'bg-surface-container-low border border-transparent',
};

const paddingClasses: Record<string, string> = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
};

export const Card: React.FC<CardProps> = ({
  variant = 'elevated',
  padding = 'md',
  hoverable = false,
  children,
  className = '',
  ...props
}) => {
  return (
    <div
      className={`
        rounded-[var(--radius-lg)] transition-all duration-150
        ${variantClasses[variant]}
        ${paddingClasses[padding]}
        ${hoverable ? 'hover:shadow-md hover:-translate-y-0.5 cursor-pointer' : ''}
        ${className}
      `.trim()}
      {...props}
    >
      {children}
    </div>
  );
};
