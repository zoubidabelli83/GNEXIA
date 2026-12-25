import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, className = '', id, ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-[#10253F]">
        {label}
      </label>
      <input
        id={inputId}
        className={`w-full min-h-[42px] rounded-md border bg-white px-3.5 py-2 text-sm text-[#202B3C] placeholder:text-[#64748B]/75 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35 focus:border-[#18A6A6] ${
          error ? 'border-[#B91C1C]' : 'border-[#DCE3EC] hover:border-[#94A3B8]'
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="text-xs text-[#B91C1C]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export function Textarea({ label, error, className = '', id, rows = 4, ...props }: TextareaProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-[#10253F]">
        {label}
      </label>
      <textarea
        id={inputId}
        rows={rows}
        className={`w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-[#202B3C] placeholder:text-[#64748B]/75 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35 focus:border-[#18A6A6] ${
          error ? 'border-[#B91C1C]' : 'border-[#DCE3EC] hover:border-[#94A3B8]'
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="text-xs text-[#B91C1C]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
