import React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-brand-ink text-brand-paper hover:bg-[#2E2924] shadow-[0_8px_18px_-12px_rgba(20,20,20,0.7)]',
  accent: 'bg-brand-accent text-white hover:bg-brand-accent-hover shadow-[0_8px_18px_-12px_rgba(163,32,27,0.8)]',
  secondary: 'bg-brand-sand text-brand-ink hover:bg-[#E3D6C2]',
  outline: 'border border-brand-line bg-white text-brand-ink hover:border-brand-ink/40 hover:bg-brand-paper',
  ghost: 'bg-transparent text-brand-ink hover:bg-brand-sand/70',
  danger: 'bg-error text-white hover:bg-[#931C13] shadow-[0_8px_18px_-12px_rgba(180,35,24,0.8)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5',
  md: 'h-10 px-[18px] text-[14px] gap-2',
  lg: 'h-12 px-6 text-[15px] gap-2',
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
  type = 'button',
  ...props
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.button
      type={type}
      whileTap={!disabled && !isLoading && !shouldReduceMotion ? { scale: 0.97 } : undefined}
      className={`inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-paper focus-visible:ring-brand-ink disabled:opacity-50 disabled:pointer-events-none ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      {...props}
    >
      {isLoading ? (
        <>
          <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" aria-hidden="true" />
          {children}
        </>
      ) : (
        <>
          {leftIcon && <span className="shrink-0 flex items-center">{leftIcon}</span>}
          {children}
          {rightIcon && <span className="shrink-0 flex items-center">{rightIcon}</span>}
        </>
      )}
    </motion.button>
  );
};
