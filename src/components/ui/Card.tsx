import React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';

type CardVariant = 'elevated' | 'outlined' | 'filled';

interface CardProps extends HTMLMotionProps<'div'> {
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
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      className={`
        rounded-[var(--radius-lg)] transition-shadow duration-150
        ${variantClasses[variant]}
        ${paddingClasses[padding]}
        ${hoverable ? 'hover:shadow-md cursor-pointer' : ''}
        ${className}
      `.trim()}
      whileHover={hoverable && !shouldReduceMotion ? { y: -2 } : undefined}
      transition={{ duration: 0.15 }}
      {...props}
    >
      {children}
    </motion.div>
  );
};
