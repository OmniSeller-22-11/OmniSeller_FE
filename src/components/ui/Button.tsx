import React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-container text-on-primary hover:bg-primary-hover shadow-sm',
  secondary:
    'bg-surface-container-high text-on-surface hover:bg-surface-container-highest',
  outline:
    'border border-outline-border bg-surface-container-lowest text-on-surface hover:bg-surface-container-low',
  ghost:
    'bg-transparent text-on-surface-variant hover:bg-surface-container-low',
  danger:
    'bg-error text-on-primary hover:bg-error/90 shadow-sm',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[12px] gap-1.5 rounded-[var(--radius-sm)]',
  md: 'h-10 px-4 text-[14px] gap-2 rounded-[var(--radius-md)]',
  lg: 'h-11 px-5 text-[15px] gap-2 rounded-[var(--radius-md)]',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  children,
  disabled,
  className = '',
  ...props
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.button
      whileTap={!disabled && !isLoading && !shouldReduceMotion ? { scale: 0.97 } : undefined}
      className={`
        inline-flex items-center justify-center font-medium transition-all duration-150
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container
        disabled:opacity-50 disabled:pointer-events-none cursor-pointer
        ${variantClasses[variant]} ${sizeClasses[size]} ${className}
      `.trim()}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        <>
          {leftIcon && <span className="shrink-0">{leftIcon}</span>}
          {children}
          {rightIcon && <span className="shrink-0">{rightIcon}</span>}
        </>
      )}
    </motion.button>
  );
};
