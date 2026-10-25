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
            className="font-label-md text-on-surface mb-1.5"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-3 text-on-surface-muted flex items-center pointer-events-none">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={`
              w-full h-11 border rounded-[var(--radius-md)] bg-surface-container-lowest
              font-body-md text-on-surface placeholder:text-on-surface-muted
              focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container
              transition-colors
              ${leftIcon ? 'pl-10' : 'pl-3.5'}
              ${rightIcon ? 'pr-10' : 'pr-3.5'}
              ${error ? 'border-error' : 'border-outline-border'}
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
          <span className="mt-1 font-body-sm text-error">{error}</span>
        )}
        {hint && !error && (
          <span className="mt-1 font-body-sm text-on-surface-muted">{hint}</span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
