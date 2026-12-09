import React, { useEffect, useCallback, createContext, useContext, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastMessage {
  id: string;
  variant: ToastVariant;
  message: string;
  duration?: number;
}

interface ToastContextValue {
  toast: (variant: ToastVariant, message: string, duration?: number) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export const useToast = () => useContext(ToastContext);

const variantStyles: Record<ToastVariant, { bg: string; icon: string }> = {
  success: { bg: 'bg-success text-white', icon: 'check' },
  error: { bg: 'bg-error text-white', icon: 'priority_high' },
  warning: { bg: 'bg-[#D08A1E] text-white', icon: 'warning' },
  info: { bg: 'bg-brand-kraft text-brand-ink', icon: 'info' },
};

const ToastItem: React.FC<{ toast: ToastMessage; onDismiss: (id: string) => void }> = ({
  toast: t,
  onDismiss,
}) => {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(t.id);
    }, t.duration || 4000);
    return () => clearTimeout(timer);
  }, [t, onDismiss]);

  const { bg, icon } = variantStyles[t.variant];

  return (
    <motion.div
      layout
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
      transition={{ duration: 0.25 }}
      role={t.variant === 'error' ? 'alert' : 'status'}
      className="flex items-start gap-3 pl-3 pr-2 py-3 rounded-[16px] bg-brand-ink text-brand-paper shadow-[0_24px_50px_-24px_rgba(20,20,20,0.7)] text-[14px] leading-[21px]"
    >
      <span className={`mt-px w-6 h-6 shrink-0 rounded-full flex items-center justify-center ${bg}`}>
        <span className="material-symbols-outlined text-[16px]">{icon}</span>
      </span>
      <span className="flex-1 pt-0.5">{t.message}</span>
      <button
        type="button"
        aria-label="Đóng thông báo"
        onClick={() => onDismiss(t.id)}
        className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-brand-paper/60 hover:text-brand-paper hover:bg-white/10 transition-colors cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]">close</span>
      </button>
    </motion.div>
  );
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((variant: ToastVariant, message: string, duration?: number) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    setToasts((prev) => [...prev.slice(-4), { id, variant, message, duration }]);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed top-[76px] right-4 z-[9999] flex flex-col gap-2 w-[380px] max-w-[calc(100vw-2rem)]" aria-live="polite">
        <AnimatePresence mode="popLayout">
          {toasts.map((t) => (
            <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};
