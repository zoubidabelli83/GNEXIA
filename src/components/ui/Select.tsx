import { useId, type SelectHTMLAttributes } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  error?: string;
}

export function Select({ label, options, error, className = '', id, ...props }: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="text-sm font-medium text-[#10253F]">
        {label}
      </label>
      <select
        id={selectId}
        className={`w-full min-h-[42px] rounded-md border bg-white px-3.5 py-2 text-sm text-[#202B3C] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35 focus:border-[#18A6A6] ${
          error ? 'border-[#B91C1C]' : 'border-[#DCE3EC] hover:border-[#94A3B8]'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="text-xs text-[#B91C1C]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
