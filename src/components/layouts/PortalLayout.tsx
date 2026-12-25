import { useState, type ReactNode } from 'react';
import { Globe, LogOut, Menu, X, Home, Calendar, CheckSquare, MessageSquare, MoreHorizontal } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { Role, UserAccount } from '../../types/domain';
import { AujLogo } from '../ui/AujLogo';
import { DemoBanner, StatusBadge } from '../ui/primitives';

export interface NavItem {
  id: string;
  label: string;
  icon: ReactNode;
  badge?: number;
}

const ALL_ROLES: Role[] = [
  'student',
  'instructor',
  'ta',
  'operations',
  'academic_lead',
  'marketing',
  'accountant',
  'system_admin',
];

interface PortalLayoutProps {
  user: UserAccount;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onSwitchDemoRole: (role: Role) => void;
  onGoPublicHome: () => void;
  onLogout: () => void;
  showStudentBottomNav?: boolean;
  children: ReactNode;
}

export function PortalLayout({
  user,
  navItems,
  activeTab,
  onSelectTab,
  onSwitchDemoRole,
  onGoPublicHome,
  onLogout,
  showStudentBottomNav = false,
  children,
}: PortalLayoutProps) {
  const { t, locale, toggleLocale } = useI18n();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSelect = (id: string) => {
    setDrawerOpen(false);
    onSelectTab(id);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F5FA] text-[#18344E]">
      <DemoBanner label={t.brand.demoMode} text={t.brand.demoBannerText} />

      <div className="flex-1 flex min-w-0">
        {/* Desktop Navy Sidebar */}
        <aside className="hidden lg:flex flex-col w-[264px] shrink-0 bg-[#102F4B] text-white border-e border-white/10">
          <div className="px-5 h-[68px] flex items-center justify-between border-b border-white/10">
            <button type="button" onClick={onGoPublicHome} className="cursor-pointer rounded-[8px]">
              <AujLogo variant="inverse" size="sm" />
            </button>
          </div>

          <div className="px-5 py-4 border-b border-white/10">
            <p className="text-sm font-bold text-white truncate">
              {locale === 'ar' ? user.fullNameAr : user.fullName}
            </p>
            <p className="text-xs text-[#7AD6E3] font-semibold mt-0.5">{t.roles[user.role]}</p>
            <p className="text-[11px] text-white/55 font-mono-num mt-0.5">{user.userCode}</p>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto auj-scroll" aria-label="Portal sidebar">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[10px] text-sm font-semibold transition-colors cursor-pointer text-start ${
                    active
                      ? 'bg-[#147F91] text-white'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="shrink-0">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-[6px] text-[11px] font-mono-num bg-[#C74713] text-white shrink-0">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-white/10 space-y-1.5">
            <button
              type="button"
              onClick={onGoPublicHome}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>{t.nav.home}</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold text-white/75 hover:bg-[#B93838]/30 hover:text-white cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.nav.logout}</span>
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#0E2B45]/60" onClick={() => setDrawerOpen(false)} />
            <div className="relative z-10 w-[280px] max-w-[85vw] bg-[#102F4B] text-white flex flex-col h-full">
              <div className="px-4 h-[64px] flex items-center justify-between border-b border-white/10">
                <AujLogo variant="inverse" size="sm" />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="w-10 h-10 flex items-center justify-center rounded-[8px] text-white/80 hover:bg-white/10 cursor-pointer"
                  aria-label="Close drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-[10px] text-sm font-semibold cursor-pointer text-start ${
                      activeTab === item.id ? 'bg-[#147F91] text-white' : 'text-white/85 hover:bg-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded text-[11px] bg-[#C74713] text-white">{item.badge}</span>
                    )}
                  </button>
                ))}
              </nav>
              <div className="p-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] text-sm text-white/80 hover:bg-white/10 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t.nav.logout}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-30 bg-white border-b border-[#DCE5EE] h-[64px] px-4 md:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-[#DCE5EE] text-[#153653] cursor-pointer shrink-0"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="font-bold text-[#153653] text-sm md:text-base truncate">
                {navItems.find((i) => i.id === activeTab)?.label ?? t.brand.name}
              </span>
              <StatusBadge tone="teal" label={t.roles[user.role]} icon={false} className="hidden sm:inline-flex" />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="demo-role-switch" className="sr-only">Switch demo role</label>
              <select
                id="demo-role-switch"
                value={user.role}
                onChange={(e) => onSwitchDemoRole(e.target.value as Role)}
                className="min-h-[38px] px-2.5 rounded-[8px] border border-[#DCE5EE] bg-[#F8FAFC] text-xs font-semibold text-[#153653] cursor-pointer max-w-[155px]"
                title="DEMO MODE — Switch RBAC role"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t.roles[r]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={toggleLocale}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[8px] border border-[#DCE5EE] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#153653] whitespace-nowrap cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#147F91]" />
                <span className="hidden sm:inline">{t.nav.switchLang}</span>
              </button>
            </div>
          </header>

          <main className={`flex-1 p-4 md:p-6 max-w-[1280px] w-full mx-auto ${showStudentBottomNav ? 'pb-24 lg:pb-8' : 'pb-10'}`}>
            {children}
          </main>
        </div>
      </div>

      {/* Student Mobile Bottom Navigation (<1024px) */}
      {showStudentBottomNav && (
        <nav
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#DCE5EE] grid grid-cols-5 h-[64px]"
          aria-label="Mobile student navigation"
        >
          {[
            { id: 'dashboard', label: locale === 'ar' ? 'الرئيسية' : 'Home', icon: <Home className="w-5 h-5" /> },
            { id: 'schedule', label: locale === 'ar' ? 'الجدول' : 'Schedule', icon: <Calendar className="w-5 h-5" /> },
            { id: 'attendance', label: locale === 'ar' ? 'الحضور' : 'Attendance', icon: <CheckSquare className="w-5 h-5" /> },
            { id: 'questions', label: locale === 'ar' ? 'الأسئلة' : 'Q&A', icon: <MessageSquare className="w-5 h-5" /> },
            { id: 'more', label: locale === 'ar' ? 'المزيد' : 'More', icon: <MoreHorizontal className="w-5 h-5" /> },
          ].map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => (item.id === 'more' ? setDrawerOpen(true) : handleSelect(item.id))}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
                  active ? 'text-[#147F91]' : 'text-[#64778A]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
