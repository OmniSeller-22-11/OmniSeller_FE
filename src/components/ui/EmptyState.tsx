import React from 'react';

interface OnboardingStep {
  label: string;
  done: boolean;
}

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  /** Optional onboarding steps showing progress */
  steps?: OnboardingStep[];
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'inbox',
  title,
  description,
  action,
  className = '',
  steps,
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}>
      <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center mb-4">
        <span className="material-symbols-outlined text-[28px] text-on-surface-muted">{icon}</span>
      </div>
      <h3 className="font-heading text-[16px] font-semibold text-on-surface mb-1">{title}</h3>
      {description && (
        <p className="text-[13px] text-on-surface-muted max-w-[360px]">{description}</p>
      )}
      {steps && steps.length > 0 && (
        <div className="mt-5 flex items-center gap-2">
          {steps.map((step, i) => (
            <React.Fragment key={step.label}>
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                    step.done
                      ? 'bg-success text-white'
                      : 'bg-surface-container-highest text-on-surface-muted'
                  }`}
                >
                  {step.done ? (
                    <span className="material-symbols-outlined text-[14px]">check</span>
                  ) : (
                    i + 1
                  )}
                </span>
                <span className={`text-[12px] font-medium ${step.done ? 'text-success' : 'text-on-surface-muted'}`}>
                  {step.label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className={`w-6 h-px ${step.done ? 'bg-success' : 'bg-outline-border'}`} />
              )}
            </React.Fragment>
          ))}
        </div>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
