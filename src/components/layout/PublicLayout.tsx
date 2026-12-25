import type { ReactNode } from 'react';
import { PublicHeader } from './PublicHeader.tsx';
import { Footer } from './Footer.tsx';
import { ErrorBoundary } from '../errors/ErrorBoundary.tsx';
import { useI18n } from '../../i18n/I18nContext.tsx';

export function PublicLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n();

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA]">
      <PublicHeader />
      <main className="flex-1">
        <ErrorBoundary
          title={t.errors.boundaryTitle}
          message={t.errors.boundaryMessage}
          retryLabel={t.errors.retry}
        >
          {children}
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}
