import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { PUBLIC_NAV_LINKS } from '../../config/navigation.ts';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { BrandMark } from './BrandMark.tsx';
import { Button } from '../ui/Button.tsx';

/**
 * Public header strictly obeying the 3-zone Top Bar Contract on desktop:
 * [Brand wordmark] — [5 concise single-line nav links] — [1 primary action]
 * Plus a clean mobile navigation drawer on small screens.
 */
export function PublicHeader() {
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#DCE3EC] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-6">
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="whitespace-nowrap shrink-0 focus-visible:outline-[#18A6A6]"
        >
          <BrandMark />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5B70]"
        >
          {PUBLIC_NAV_LINKS.map((link) => {
            const label = t.nav[link.labelKey];
            const isActive = location.pathname === link.href;
            return (
              <Link
                key={link.id}
                to={link.href}
                aria-current={isActive ? 'page' : undefined}
                className={`transition-colors whitespace-nowrap shrink-0 underline-offset-4 decoration-[#18A6A6] ${
                  isActive
                    ? 'text-[#10253F] font-semibold underline decoration-2'
                    : 'hover:text-[#10253F] hover:underline'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:block">
            <Button size="sm" variant="primary" onClick={() => navigate('/workspace')}>
              {t.nav.getStarted}
            </Button>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center rounded-md p-2 text-[#10253F] hover:bg-[#EDF1F6] cursor-pointer"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <div className="md:hidden border-t border-[#DCE3EC] bg-white px-6 py-4">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {PUBLIC_NAV_LINKS.map((link) => {
              const isActive = location.pathname === link.href;
              return (
                <Link
                  key={link.id}
                  to={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#EDF1F6] text-[#10253F] font-semibold'
                      : 'text-[#4B5B70] hover:bg-[#F5F7FA] hover:text-[#10253F]'
                  }`}
                >
                  {t.nav[link.labelKey]}
                </Link>
              );
            })}
            <div className="pt-3 mt-2 border-t border-[#DCE3EC]">
              <Button
                size="sm"
                variant="primary"
                className="w-full"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/workspace');
                }}
              >
                {t.nav.getStarted}
              </Button>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
