import React, { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightIcon, className = '', id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="flex flex-col">
        {label && (
          <label
            htmlFor={inputId}
            className="text-[14px] font-medium text-brand-ink mb-1.5"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-3 text-brand-muted flex items-center pointer-events-none">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={`
              w-full h-11 border rounded-[12px] bg-white
              text-[14px] text-brand-ink placeholder:text-brand-muted/70
              focus:outline-none focus:border-brand-ink focus:ring-4 focus:ring-brand-ink/10
              transition-[border-color,box-shadow]
              ${leftIcon ? 'pl-10' : 'pl-3.5'}
              ${rightIcon ? 'pr-10' : 'pr-3.5'}
              ${error ? 'border-error' : 'border-brand-line hover:border-brand-ink/30'}
              ${className}
            `.trim()}
            {...props}
          />
          {rightIcon && (
            <span className="absolute right-3 flex items-center">
              {rightIcon}
            </span>
          )}
        </div>
        {error && (
          <span className="mt-1.5 text-[13px] text-error">{error}</span>
        )}
        {hint && !error && (
          <span className="mt-1.5 text-[13px] text-brand-muted">{hint}</span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
