import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  surface?: 'white' | 'subtle' | 'navy';
  children: ReactNode;
}

const paddingClasses = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

const surfaceClasses = {
  white: 'bg-white border border-[#DCE3EC] text-[#202B3C]',
  subtle: 'bg-[#F5F7FA] border border-[#E2E8F0] text-[#202B3C]',
  navy: 'bg-[#10253F] border border-[#1E3B60] text-white',
};

export function Card({
  padding = 'md',
  surface = 'white',
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-lg ${surfaceClasses[surface]} ${paddingClasses[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
