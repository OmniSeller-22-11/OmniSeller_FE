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
  steps?: OnboardingStep[];
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'inbox',
  title,
  description,
  action,
  className = '',
  steps,
}) => (
  <div className={`flex flex-col items-center justify-center py-14 px-6 text-center ${className}`}>
    <div className="relative mb-5">
      <span aria-hidden="true" className="absolute -inset-3 rounded-[26px] bg-brand-sand/60 rotate-6" />
      <span className="relative w-16 h-16 rounded-[20px] bg-brand-ink text-brand-paper flex items-center justify-center">
        <span className="material-symbols-outlined text-[30px] text-brand-kraft">{icon}</span>
      </span>
    </div>
    <h3 className="font-display font-bold tracking-[-0.015em] text-[19px] text-brand-ink">{title}</h3>
    {description && <p className="mt-1.5 text-[14px] leading-[22px] text-brand-muted max-w-[420px]">{description}</p>}
    {steps && steps.length > 0 && (
      <ol className="mt-6 flex flex-wrap justify-center items-center gap-2">
        {steps.map((step, index) => (
          <li key={step.label} className="flex items-center gap-2">
            <span
              className={`flex items-center gap-1.5 h-8 pl-1.5 pr-3 rounded-full text-[13px] font-medium ${
                step.done ? 'bg-success-container text-success' : 'bg-white border border-brand-line text-brand-muted'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  step.done ? 'bg-success text-white' : 'bg-brand-sand text-brand-ink'
                }`}
              >
                {step.done ? <span className="material-symbols-outlined text-[14px]">check</span> : index + 1}
              </span>
              {step.label}
            </span>
            {index < steps.length - 1 && <span aria-hidden="true" className={`w-5 h-px ${step.done ? 'bg-success' : 'bg-brand-line'}`} />}
          </li>
        ))}
      </ol>
    )}
    {action && <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div>}
  </div>
);
