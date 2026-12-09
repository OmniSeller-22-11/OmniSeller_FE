import React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';

type CardVariant = 'elevated' | 'outlined' | 'filled' | 'ink';

interface CardProps extends HTMLMotionProps<'div'> {
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hoverable?: boolean;
}

const variantClasses: Record<CardVariant, string> = {
  elevated: 'bg-white border border-brand-line shadow-[0_1px_0_rgba(20,20,20,0.03),0_12px_32px_-24px_rgba(20,20,20,0.35)]',
  outlined: 'bg-white border border-brand-line',
  filled: 'bg-brand-sand/60 border border-transparent',
  ink: 'bg-brand-ink text-brand-paper border border-brand-ink',
};

const paddingClasses: Record<string, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6 sm:p-7',
};

export const Card: React.FC<CardProps> = ({
  variant = 'elevated',
  padding = 'md',
  hoverable = false,
  children,
  className = '',
  ...props
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      className={`rounded-[20px] transition-[box-shadow,border-color] duration-200 ${variantClasses[variant]} ${paddingClasses[padding]} ${
        hoverable ? 'hover:border-brand-ink/25 hover:shadow-[0_20px_40px_-28px_rgba(20,20,20,0.45)] cursor-pointer' : ''
      } ${className}`}
      whileHover={hoverable && !shouldReduceMotion ? { y: -2 } : undefined}
      transition={{ duration: 0.18 }}
      {...props}
    >
      {children}
    </motion.div>
  );
};
