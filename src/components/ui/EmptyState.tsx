import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center rounded-lg border border-dashed border-[#CBD5E1] bg-white px-6 py-12">
      {icon ? (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-[#EDF1F6] text-[#244C75]">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-[#10253F]">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-[#4B5B70] leading-relaxed">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
