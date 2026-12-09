import React from 'react';
import { AnimatePresence, motion, useReducedMotion, type Transition } from 'motion/react';

const EASE = [0.4, 0, 0.2, 1] as const;
const SLIDE: Transition = { duration: 0.6, ease: EASE };
const FADE: Transition = { duration: 0.3, ease: 'easeOut' };
const EXIT: Transition = { y: SLIDE, opacity: { duration: 0.4, ease: 'easeOut' } };

interface LiveFeedListProps<T extends { id: number }> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  className?: string;
  itemClassName?: string;
  fadeBottom?: boolean;
  bind?: Record<string, string>;
}

export function LiveFeedList<T extends { id: number }>({
  items,
  renderItem,
  className = '',
  itemClassName = '',
  fadeBottom = false,
  bind,
}: LiveFeedListProps<T>) {
  const reduceMotion = useReducedMotion();
  const mask = fadeBottom ? '[mask-image:linear-gradient(to_bottom,#000_72%,transparent)]' : '';

  return (
    <ul className={`relative overflow-hidden ${mask} ${className}`} aria-live="off" {...bind}>
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((item, index) => (
          <motion.li
            key={item.id}
            layout={reduceMotion ? false : 'position'}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: '-100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: '100%', transition: EXIT }}
            transition={reduceMotion ? FADE : SLIDE}
            className={itemClassName}
          >
            {renderItem(item, index)}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
