import { useState, type ReactNode } from 'react';
import { Sidebar } from './Sidebar.tsx';
import { WorkspaceHeader } from './WorkspaceHeader.tsx';
import { ErrorBoundary } from '../errors/ErrorBoundary.tsx';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { LanguageSwitcher } from '../ui/LanguageSwitcher.tsx';

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F5F7FA]">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <WorkspaceHeader onOpenMobileMenu={() => setMobileOpen(true)} />

        <main className="flex-1 p-5 sm:p-8">
          <div className="mb-4 flex justify-end sm:hidden">
            <LanguageSwitcher />
          </div>
          <ErrorBoundary
            title={t.errors.boundaryTitle}
            message={t.errors.boundaryMessage}
            retryLabel={t.errors.retry}
          >
            <div className="mx-auto max-w-[1200px]">{children}</div>
          </ErrorBoundary>
        </main>

        <footer className="border-t border-[#DCE3EC] bg-white px-6 py-4 text-xs text-[#64748B] flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <span>{t.footer.copyright}</span>
          <span>{t.brand.concept}</span>
        </footer>
      </div>
    </div>
  );
}
