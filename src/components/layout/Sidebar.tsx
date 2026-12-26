import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  BookOpenText,
  Bot,
  ClipboardList,
  Compass,
  FilePenLine,
  Files,
  FlaskConical,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Library,
  Lightbulb,
  PanelLeftClose,
  PanelLeftOpen,
  Quote,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { WORKSPACE_NAVIGATION, type NavIconKey } from '../../config/navigation.ts';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { BrandMark } from './BrandMark.tsx';

function renderNavIcon(icon: NavIconKey) {
  const props = { className: 'w-[18px] h-[18px] shrink-0', 'aria-hidden': true as const };
  switch (icon) {
    case 'layout-dashboard':
      return <LayoutDashboard {...props} />;
    case 'folder-kanban':
      return <FolderKanban {...props} />;
    case 'compass':
      return <Compass {...props} />;
    case 'book-open-text':
      return <BookOpenText {...props} />;
    case 'library':
      return <Library {...props} />;
    case 'file-pen-line':
      return <FilePenLine {...props} />;
    case 'files':
      return <Files {...props} />;
    case 'quote':
      return <Quote {...props} />;
    case 'graduation-cap':
      return <GraduationCap {...props} />;
    case 'shield-check':
      return <ShieldCheck {...props} />;
    case 'send':
      return <Send {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'settings':
      return <Settings {...props} />;
    case 'lightbulb':
      return <Lightbulb {...props} />;
    case 'flask-conical':
      return <FlaskConical {...props} />;
    case 'clipboard-list':
      return <ClipboardList {...props} />;
    case 'bot':
      return <Bot {...props} />;
    case 'bell':
      return <Bell {...props} />;
    case 'shield-alert':
      return <ShieldAlert {...props} />;
  }
}

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: SidebarProps) {
  const { t, dir } = useI18n();
  const location = useLocation();

  const asideContent = (
    <div className="flex h-full flex-col bg-[#10253F] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link
          to="/"
          onClick={onCloseMobile}
          className="focus-visible:outline-[#18A6A6]"
          aria-label="GNEXIA Home"
        >
          <BrandMark invert showText={!collapsed} />
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav
        aria-label="Workspace navigation"
        className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
      >
        {WORKSPACE_NAVIGATION.map((group) => (
          <div key={group.key}>
            {!collapsed ? (
              <p className="px-3 mb-2 text-xs font-medium text-slate-400">
                {t.nav.groups[group.key]}
              </p>
            ) : null}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const isActive =
                  location.pathname === item.path ||
                  (item.path === '/projects' && location.pathname.startsWith('/projects/'));
                const label = t.nav.items[item.labelKey];

                return (
                  <li key={item.id}>
                    <Link
                      to={item.path}
                      onClick={onCloseMobile}
                      title={collapsed ? label : undefined}
                      className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors duration-150 ${
                        isActive
                          ? 'bg-[#244C75] text-white font-medium'
                          : 'text-slate-300 hover:bg-white/8 hover:text-white'
                      } ${collapsed ? 'justify-center' : ''}`}
                    >
                      <span className={isActive ? 'text-[#5ED4D4]' : 'text-slate-400'}>
                        {renderNavIcon(item.icon)}
                      </span>
                      {!collapsed ? (
                        <span className="truncate flex-1">{label}</span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="hidden lg:flex items-center justify-between border-t border-white/10 p-3">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          aria-label={collapsed ? t.nav.expandSidebar : t.nav.collapseSidebar}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          ) : (
            <>
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              <span className="truncate">{t.nav.collapseSidebar}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  const mobileDrawerTransform = mobileOpen
    ? 'translate-x-0'
    : dir === 'rtl'
      ? 'translate-x-full'
      : '-translate-x-full';

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-e border-[#1E3B60] transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[260px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{asideContent}</div>
      </aside>

      {/* Mobile overlay drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#0A1829]/55 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}
      <aside
        className={`fixed inset-y-0 start-0 z-50 w-[264px] transform transition-transform duration-200 lg:hidden ${mobileDrawerTransform}`}
      >
        {asideContent}
      </aside>
    </>
  );
}
