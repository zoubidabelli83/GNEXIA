import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../layout/BrandMark.tsx';
import { LanguageSwitcher } from '../ui/LanguageSwitcher.tsx';
import { useI18n } from '../../i18n/I18nContext.tsx';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  maxWidthClass = 'max-w-md',
  children,
}: AuthLayoutProps) {
  const { t } = useI18n();

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <header className="border-b border-[#DCE3EC] bg-white">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-6">
          <Link to="/" className="whitespace-nowrap shrink-0">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <Link
              to="/"
              className="hidden sm:inline text-sm font-medium text-[#4B5B70] hover:text-[#10253F] whitespace-nowrap"
            >
              {t.nav.backToHome}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className={`w-full ${maxWidthClass} space-y-6`}>
          <div className="text-center space-y-2">
            <h1 className="font-display text-3xl font-semibold text-[#10253F]">{title}</h1>
            <p className="text-sm text-[#4B5B70] leading-relaxed">{subtitle}</p>
          </div>
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-6 sm:p-8">
            {children}
          </div>
        </div>
      </main>

      <footer className="border-t border-[#DCE3EC] bg-white py-4 px-6 text-center text-xs text-[#64748B]">
        {t.footer.copyright} · {t.brand.concept}
      </footer>
    </div>
  );
}
