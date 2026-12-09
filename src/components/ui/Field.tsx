import React, { useId } from 'react';

interface FieldProps {
  label: string;
  hint?: React.ReactNode;
  error?: string | null;
  counter?: { value: number; max: number };
  children: (props: { id: string; describedBy?: string; invalid: boolean }) => React.ReactNode;
  className?: string;
}

export const Field: React.FC<FieldProps> = ({ label, hint, error, counter, children, className = '' }) => {
  const id = useId();
  const messageId = `${id}-message`;
  const hasMessage = Boolean(error || hint);
  return (
    <div className={`flex flex-col ${className}`}>
      <div className="flex items-baseline justify-between gap-3 mb-1.5">
        <label htmlFor={id} className="text-[14px] font-medium text-brand-ink">
          {label}
        </label>
        {counter && (
          <span className={`text-[12px] tabular-nums ${counter.value > counter.max ? 'text-brand-accent font-semibold' : 'text-brand-muted'}`}>
            {counter.value}/{counter.max}
          </span>
        )}
      </div>
      {children({ id, describedBy: hasMessage ? messageId : undefined, invalid: Boolean(error) })}
      {hasMessage && (
        <p id={messageId} className={`mt-1.5 text-[13px] ${error ? 'text-error' : 'text-brand-muted'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
};

export const fieldClass = (invalid: boolean, extra = '') =>
  `w-full rounded-[12px] border bg-white text-[14px] text-brand-ink placeholder:text-brand-muted/70 outline-none transition-[border-color,box-shadow] focus:ring-4 ${
    invalid ? 'border-error focus:border-error focus:ring-error/10' : 'border-brand-line hover:border-brand-ink/30 focus:border-brand-ink focus:ring-brand-ink/10'
  } ${extra}`;

interface MoneyInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number | undefined;
  onValueChange: (value: number | undefined) => void;
  invalid?: boolean;
  suffix?: string;
}

const groupFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

export const MoneyInput: React.FC<MoneyInputProps> = ({ value, onValueChange, invalid = false, suffix = '₫', className = '', ...props }) => (
  <div className="relative">
    <input
      {...props}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={value === undefined || Number.isNaN(value) ? '' : groupFormatter.format(value)}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, '');
        onValueChange(digits === '' ? undefined : Number(digits));
      }}
      aria-invalid={invalid || undefined}
      className={`${fieldClass(invalid, 'h-11 pl-3.5 pr-9 tabular-nums')} ${className}`}
    />
    {suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[14px] text-brand-muted">{suffix}</span>}
  </div>
);
