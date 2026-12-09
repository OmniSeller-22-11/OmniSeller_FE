import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}

export const Dialog: React.FC<DialogProps> = ({ title, description, onClose, children, footer, width = 'max-w-[720px]' }) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div data-site-editor="" className="fixed inset-0 z-[100] flex items-center justify-center bg-brand-ink/50 backdrop-blur-sm p-4 font-brand text-brand-ink" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${width} max-h-[calc(100vh-32px)] flex flex-col rounded-[22px] bg-brand-paper shadow-[0_40px_100px_-30px_rgba(0,0,0,0.6)] overflow-hidden`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="flex items-start gap-4 px-6 pt-6 pb-4 border-b border-brand-line bg-white">
          <div className="flex-1">
            <h2 className="text-[20px] font-semibold">{title}</h2>
            {description && <p className="mt-1.5 text-[13px] leading-[1.55] text-brand-muted">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="p-1.5 rounded-full text-brand-muted hover:bg-brand-sand hover:text-brand-ink cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <footer className="flex justify-end gap-2 px-6 py-4 border-t border-brand-line bg-white">{footer}</footer>}
      </div>
    </div>
  );
};
