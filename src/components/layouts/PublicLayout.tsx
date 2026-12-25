import { useState, type ReactNode } from 'react';
import { Globe, Menu, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { UserAccount } from '../../types/domain';
import { AujLogo } from '../ui/AujLogo';
import { Button, DemoBanner } from '../ui/primitives';

export type PublicRoute =
  | 'home'
  | 'tracks'
  | 'track-detail'
  | 'pricing'
  | 'instructors'
  | 'verify'
  | 'policies'
  | 'blueprint'
  | 'login'
  | 'activate';

interface PublicLayoutProps {
  currentRoute: PublicRoute;
  currentUser: UserAccount | null;
  onNavigate: (route: PublicRoute, param?: string) => void;
  onOpenWorkspace: () => void;
  children: ReactNode;
}

export function PublicLayout({
  currentRoute,
  currentUser,
  onNavigate,
  onOpenWorkspace,
  children,
}: PublicLayoutProps) {
  const { t, locale, toggleLocale } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems: Array<{ id: PublicRoute; label: string }> = [
    { id: 'home', label: t.nav.home },
    { id: 'tracks', label: t.nav.tracks },
    { id: 'pricing', label: t.nav.pricing },
    { id: 'instructors', label: t.nav.instructors },
    { id: 'verify', label: t.nav.verify },
  ];

  const handleNav = (id: PublicRoute) => {
    setMenuOpen(false);
    onNavigate(id);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F5FA] text-[#18344E]">
      <DemoBanner label={t.brand.demoMode} text={t.brand.demoBannerText} />

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#DCE5EE]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 h-[68px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="cursor-pointer shrink-0 rounded-[8px] focus-visible:outline-2 focus-visible:outline-[#147F91]"
            aria-label={t.brand.name}
          >
            <AujLogo size="md" />
          </button>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {navItems.map((item) => {
              const active =
                currentRoute === item.id ||
                (item.id === 'tracks' && currentRoute === 'track-detail');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`px-3.5 py-2 rounded-[10px] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E6F4F6] text-[#116978]'
                      : 'text-[#18344E] hover:bg-[#F1F5FA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-[10px] border border-[#DCE5EE] bg-white hover:bg-[#F8FAFC] text-sm font-semibold text-[#153653] whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Toggle language"
            >
              <Globe className="w-4 h-4 text-[#147F91]" aria-hidden="true" />
              <span>{t.nav.switchLang}</span>
            </button>
            {currentUser ? (
              <Button variant="secondary" size="sm" onClick={onOpenWorkspace}>
                {currentUser.role === 'student' ? t.nav.portal : t.nav.admin}
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => handleNav('login')}>
                {t.nav.login}
              </Button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-[10px] border border-[#DCE5EE] text-[#153653] cursor-pointer"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-[#DCE5EE] bg-white px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-start px-4 py-3 rounded-[10px] text-sm font-semibold cursor-pointer ${
                  currentRoute === item.id ? 'bg-[#E6F4F6] text-[#116978]' : 'text-[#18344E] hover:bg-[#F1F5FA]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('policies')}
              className="w-full text-start px-4 py-3 rounded-[10px] text-sm font-semibold text-[#18344E] hover:bg-[#F1F5FA] cursor-pointer"
            >
              {t.nav.policies}
            </button>
            <button
              type="button"
              onClick={() => handleNav('blueprint')}
              className="w-full text-start px-4 py-3 rounded-[10px] text-sm font-semibold text-[#18344E] hover:bg-[#F1F5FA] cursor-pointer"
            >
              {t.nav.blueprint}
            </button>
            <div className="pt-2 border-t border-[#DCE5EE] flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={toggleLocale}>
                <Globe className="w-4 h-4 text-[#147F91]" />
                {t.nav.switchLang}
              </Button>
              {currentUser ? (
                <Button variant="secondary" size="sm" onClick={() => { setMenuOpen(false); onOpenWorkspace(); }}>
                  {currentUser.role === 'student' ? t.nav.portal : t.nav.admin}
                </Button>
              ) : (
                <Button variant="secondary" size="sm" onClick={() => handleNav('login')}>
                  {t.nav.login}
                </Button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#153653] text-white mt-16 border-t border-[#0E2B45]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <AujLogo variant="inverse" size="md" />
            <p className="text-sm text-white/80 max-w-md leading-relaxed">
              {locale === 'ar'
                ? 'منصة تعليم تقني عملية بالعربية والإنجليزية. دفعات محدودة بدعوة رسمية فقط، مشاريع تخرّج تُناقَش أمام لجنة، وشهادات يمكن التحقق منها علناً.'
                : 'Bilingual hands-on technical education platform. Invitation-only cohorts up to 15 learners, committee-reviewed capstones, and publicly verifiable certificates.'}
            </p>
            <p className="text-xs text-white/60 font-mono-num">
              LEARN. BUILD. PROVE. • Africa/Cairo
            </p>
          </div>
          <div>
            <p className="font-bold text-sm mb-3">{locale === 'ar' ? 'استكشف' : 'Explore'}</p>
            <ul className="space-y-2 text-sm text-white/80">
              <li><button type="button" onClick={() => handleNav('tracks')} className="hover:text-white cursor-pointer">{t.nav.tracks}</button></li>
              <li><button type="button" onClick={() => handleNav('pricing')} className="hover:text-white cursor-pointer">{t.nav.pricing}</button></li>
              <li><button type="button" onClick={() => handleNav('instructors')} className="hover:text-white cursor-pointer">{t.nav.instructors}</button></li>
              <li><button type="button" onClick={() => handleNav('verify')} className="hover:text-white cursor-pointer">{t.nav.verify}</button></li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-sm mb-3">{locale === 'ar' ? 'الحوكمة والوثائق' : 'Governance & Docs'}</p>
            <ul className="space-y-2 text-sm text-white/80">
              <li><button type="button" onClick={() => handleNav('policies')} className="hover:text-white cursor-pointer">{t.nav.policies} (POL-01..20)</button></li>
              <li><button type="button" onClick={() => handleNav('blueprint')} className="hover:text-white cursor-pointer">{t.nav.blueprint}</button></li>
              <li><button type="button" onClick={() => handleNav('activate')} className="hover:text-white cursor-pointer">{locale === 'ar' ? 'تفعيل دعوة 72 ساعة' : '72h Invite Activation'}</button></li>
              <li><button type="button" onClick={() => handleNav('login')} className="hover:text-white cursor-pointer">{t.nav.login}</button></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/65">
            <span>© 2026 [AUJ Legal Entity Name — OD-LEG-01 Placeholder]. {locale === 'ar' ? 'بيئة معاينة تجريبية.' : 'Demo preview environment.'}</span>
            <span>{locale === 'ar' ? 'المواصفات وفق AUJ Handbook v4.0 — غير معتمد للإنتاج التجاري بعد' : 'Aligned with AUJ Handbook v4.0 — Pre-launch draft'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
