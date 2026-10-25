import React from 'react';

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'inbox',
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}>
      <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center mb-4">
        <span className="material-symbols-outlined text-[28px] text-on-surface-muted">{icon}</span>
      </div>
      <h3 className="font-headline-sm text-on-surface mb-1">{title}</h3>
      {description && (
        <p className="font-body-md text-on-surface-muted max-w-[360px]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
