import React, { useEffect, useState, useCallback, createContext, useContext } from 'react';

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
  success: { bg: 'bg-success-container text-success border-success/20', icon: 'check_circle' },
  error: { bg: 'bg-error-container text-on-error-container border-error/20', icon: 'error' },
  warning: { bg: 'bg-warning-container text-warning border-warning/20', icon: 'warning' },
  info: { bg: 'bg-primary-fixed text-primary border-primary/20', icon: 'info' },
};

const ToastItem: React.FC<{ toast: ToastMessage; onDismiss: (id: string) => void }> = ({
  toast: t,
  onDismiss,
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onDismiss(t.id), 200);
    }, t.duration || 4000);
    return () => clearTimeout(timer);
  }, [t, onDismiss]);

  const { bg, icon } = variantStyles[t.variant];

  return (
    <div
      className={`
        flex items-center gap-2.5 px-4 py-3 rounded-[var(--radius-lg)] border shadow-md
        font-body-md transition-all duration-200
        ${bg}
        ${visible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'}
      `.trim()}
    >
      <span className="material-symbols-outlined text-[20px]">{icon}</span>
      <span className="flex-1">{t.message}</span>
      <button
        onClick={() => {
          setVisible(false);
          setTimeout(() => onDismiss(t.id), 200);
        }}
        className="shrink-0 opacity-60 hover:opacity-100 transition-opacity cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]">close</span>
      </button>
    </div>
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
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 w-[360px] max-w-[calc(100vw-2rem)]">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};
