import { LogOut, Menu, Settings, User } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { findNavItemByPath } from '../../config/navigation.ts';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { useAuth } from '../../auth/AuthContext.tsx';
import { LanguageSwitcher } from '../ui/LanguageSwitcher.tsx';
import { Button } from '../ui/Button.tsx';

interface WorkspaceHeaderProps {
  onOpenMobileMenu: () => void;
}

export function WorkspaceHeader({ onOpenMobileMenu }: WorkspaceHeaderProps) {
  const { t } = useI18n();
  const { firebaseUser, profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const activeItem = findNavItemByPath(location.pathname);

  const pageTitle = activeItem
    ? t.nav.items[activeItem.labelKey]
    : location.pathname === '/profile'
      ? 'Profile'
      : location.pathname === '/settings'
        ? 'Settings'
        : null;

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#DCE3EC] bg-white">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden inline-flex items-center justify-center rounded-md p-2 text-[#10253F] hover:bg-[#EDF1F6] cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
            <Link
              to="/workspace"
              className="text-[#64748B] hover:text-[#10253F] whitespace-nowrap shrink-0"
            >
              {t.workspace.breadcrumbRoot}
            </Link>
            {pageTitle ? (
              <>
                <span className="text-[#94A3B8]" aria-hidden="true">
                  /
                </span>
                <span className="font-medium text-[#10253F] truncate">{pageTitle}</span>
              </>
            ) : null}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="hidden md:block">
            <LanguageSwitcher />
          </div>

          {firebaseUser ? (
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#244C75] hover:bg-[#EDF1F6] hover:text-[#10253F] whitespace-nowrap"
                title="Profile"
              >
                <User className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline truncate max-w-[130px]">
                  {profile?.displayName ?? firebaseUser.displayName ?? 'Profile'}
                </span>
              </Link>
              <Link
                to="/settings"
                className="inline-flex items-center justify-center rounded-md p-2 text-[#4B5B70] hover:bg-[#EDF1F6] hover:text-[#10253F]"
                aria-label="Settings"
                title="Settings"
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Button variant="secondary" size="sm" onClick={handleSignOut}>
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t.nav.signOut}</span>
              </Button>
            </div>
          ) : (
            <Link to="/login">
              <Button variant="primary" size="sm">
                Sign in
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
