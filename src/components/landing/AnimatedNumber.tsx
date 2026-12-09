import React, { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';

interface AnimatedNumberProps {
  value: number;
  format: (value: number) => string;
  className?: string;
  duration?: number;
  from?: number;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({ value, format, className, duration = 1.1, from = 0 }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const reduceMotion = useReducedMotion();
  const current = useRef(reduceMotion ? value : from);
  const [initialText] = useState(() => format(reduceMotion ? value : from));

  useEffect(() => {
    const node = ref.current;
    if (!node || !isInView) return;
    if (reduceMotion) {
      node.textContent = format(value);
      current.current = value;
      return;
    }
    const controls = animate(current.current, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        current.current = latest;
        node.textContent = format(latest);
      },
    });
    return () => controls.stop();
  }, [value, isInView, reduceMotion, duration, format]);

  return (
    <span ref={ref} className={className}>
      {initialText}
    </span>
  );
};
