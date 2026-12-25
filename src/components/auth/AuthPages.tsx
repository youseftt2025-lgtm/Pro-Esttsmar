import { useState, type FormEvent } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck, XCircle } from 'lucide-react';
import { useI18n } from '../../i18n';
import { validateNistPassword } from '../../domain/rules';
import type { Role } from '../../types/domain';
import { AujLogo } from '../ui/AujLogo';
import { Alert, Button, Card, ProgressBar, StatusBadge } from '../ui/primitives';
import type { PublicRoute } from '../layouts/PublicLayout';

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

export function LoginPage({
  onDemoLogin,
  onNavigate,
}: {
  onDemoLogin: (role: Role) => void;
  onNavigate: (route: PublicRoute) => void;
}) {
  const { t, locale } = useI18n();
  const [selectedRole, setSelectedRole] = useState<Role>('student');
  const [email, setEmail] = useState('student@demo.auj.local');
  const [password, setPassword] = useState('');

  const handleRoleSelect = (role: Role) => {
    setSelectedRole(role);
    setEmail(`${role === 'system_admin' ? 'admin' : role === 'academic_lead' ? 'lead' : role === 'operations' ? 'ops' : role}@demo.auj.local`);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onDemoLogin(selectedRole);
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 md:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <Card className="lg:col-span-6 space-y-5" padding="lg">
        <AujLogo size="md" />
        <div>
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.auth.loginTitle}</h1>
          <p className="text-sm text-[#64778A] mt-1">{t.auth.loginSubtitle}</p>
        </div>

        <Alert tone="warning" title={t.auth.demoNoticeTitle}>
          <p className="text-xs leading-relaxed">{t.auth.demoNoticeBody}</p>
        </Alert>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold text-[#153653] mb-1.5">
              {t.auth.email}
            </label>
            <input
              id="login-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-[8px] border border-[#C8D4DF] bg-white"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold text-[#153653] mb-1.5">
              {t.auth.password}
            </label>
            <input
              id="login-password"
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••••••"
              className="w-full min-h-[46px] px-3.5 rounded-[8px] border border-[#C8D4DF] bg-white"
            />
            <p className="text-xs text-[#64778A] mt-1">
              {locale === 'ar'
                ? 'في وضع المعاينة، يمكنك الدخول بأي كلمة مرور لاستكشاف الواجهة.'
                : 'In DEMO MODE, password verification is bypassed to inspect RBAC workspaces.'}
            </p>
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full">
            {t.auth.signIn} ({t.roles[selectedRole]})
          </Button>
        </form>

        <div className="pt-3 border-t border-[#DCE5EE] flex flex-wrap justify-between gap-2 text-xs text-[#64778A]">
          <button type="button" onClick={() => onNavigate('activate')} className="text-[#147F91] font-semibold hover:underline cursor-pointer">
            {locale === 'ar' ? 'معاينة تفعيل دعوة 72 ساعة' : 'Preview 72h Invite Activation'}
          </button>
          <button type="button" onClick={() => onNavigate('pricing')} className="text-[#153653] font-semibold hover:underline cursor-pointer">
            {t.auth.noAccountNote}
          </button>
        </div>
      </Card>

      <Card className="lg:col-span-6 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DCE5EE]">
          <h2 className="font-bold text-[#153653]">
            {locale === 'ar' ? 'محوّل الأدوار التجريبي (8 أدوار)' : 'Demo Role Switcher (8 Roles)'}
          </h2>
          <StatusBadge tone="info" label="RBAC" icon={false} />
        </div>
        <p className="text-xs text-[#64778A]">
          {locale === 'ar'
            ? 'اختر أي دور لاختبار قيود الصلاحيات الفعلية (مثل: منع TA من اعتماد الأعذار أو نشر الدرجات، ومنع العمليات من اعتماد الاسترداد لنفسها).'
            : 'Select any role to test real RBAC & separation-of-duties rules (e.g., TA cannot approve excuses or publish final grades; Ops cannot self-approve refunds).'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ALL_ROLES.map((role) => {
            const active = selectedRole === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => handleRoleSelect(role)}
                className={`p-3 rounded-[12px] border text-start transition-colors cursor-pointer ${
                  active
                    ? 'border-[#147F91] bg-[#E6F4F6] text-[#116978]'
                    : 'border-[#DCE5EE] bg-white hover:bg-[#F8FAFC] text-[#153653]'
                }`}
              >
                <p className="font-bold text-sm">{t.roles[role]}</p>
                <p className="text-[11px] font-mono-num text-[#64778A] mt-0.5">{role}</p>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

export function ActivateAccountPage({ onActivated }: { onActivated: () => void }) {
  const { t, locale } = useI18n();
  const [token, setToken] = useState('demo-72h-valid-token');
  const [password, setPassword] = useState('');
  const [withMfa, setWithMfa] = useState(false);
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [showcase, setShowcase] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const check = validateNistPassword(password, withMfa);
  const strengthPct =
    password.length === 0 ? 0 : !check.valid ? 28 : check.strengthLabel === 'excellent' ? 100 : check.strengthLabel === 'strong' ? 80 : 58;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!check.valid) {
      setError(
        check.issues.includes('breached_common')
          ? locale === 'ar'
            ? 'كلمة المرور هذه موجودة في قائمة الكلمات الشائعة/المسرّبة. اختر عبارة مرور فريدة.'
            : 'This password appears in the common/breached blocklist. Choose a unique passphrase.'
          : locale === 'ar'
          ? `يجب ألا تقل عبارة المرور عن ${check.minRequired} حرفاً.`
          : `Passphrase must be at least ${check.minRequired} characters.`
      );
      return;
    }
    if (!terms || !privacy || !recording) {
      setError(
        locale === 'ar'
          ? 'يُرجى الموافقة على البنود الإلزامية قبل تفعيل الحساب.'
          : 'Please accept all required consents before activating.'
      );
      return;
    }
    setError(null);
    setDone(true);
  };

  return (
    <div className="max-w-[640px] mx-auto px-4 md:px-6 py-10">
      <Card padding="lg" className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-[12px] bg-[#E6F4F6] text-[#147F91] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#153653]">{t.auth.activateTitle}</h1>
            <p className="text-sm text-[#64778A]">{t.auth.activateDesc}</p>
          </div>
        </div>

        {done ? (
          <div className="text-center py-6 space-y-4">
            <CheckCircle2 className="w-12 h-12 text-[#16835D] mx-auto" />
            <h2 className="text-lg font-bold text-[#153653]">
              {locale === 'ar' ? 'تم التحقق من كلمة المرور وفق NIST SP 800-63B-4' : 'Passphrase Validated (NIST SP 800-63B-4)'}
            </h2>
            <p className="text-sm text-[#4F6478]">
              {locale === 'ar'
                ? 'ملاحظة: في بيئة الإنتاج يُخزّن الهاش عبر Argon2id وتُلغى صلاحية الدعوة فوراً بعد أول استخدام.'
                : 'In production, the backend hashes via Argon2id and consumes the single-use invite token atomically.'}
            </p>
            <Button variant="primary" onClick={onActivated}>
              {locale === 'ar' ? 'الدخول إلى بوابة الطالب (تجريبي)' : 'Enter Student Portal (Demo)'}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && <Alert tone="danger">{error}</Alert>}

            <div>
              <label htmlFor="inv-token" className="block text-sm font-semibold text-[#153653] mb-1.5">
                {t.auth.inviteToken}
              </label>
              <input
                id="inv-token"
                type="text"
                dir="ltr"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-[8px] border border-[#C8D4DF] font-mono-num text-sm bg-[#F8FAFC]"
              />
            </div>

            <div>
              <label htmlFor="act-pass" className="block text-sm font-semibold text-[#153653] mb-1.5">
                {t.auth.password} ({check.minRequired}+ {locale === 'ar' ? 'حرفاً' : 'chars'})
              </label>
              <input
                id="act-pass"
                type="password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={withMfa ? '8+ chars passphrase' : '15+ chars passphrase (e.g. nile morning coffee)'}
                className="w-full min-h-[46px] px-3.5 rounded-[8px] border border-[#C8D4DF] bg-white"
              />
              <div className="mt-2 space-y-1.5">
                <ProgressBar
                  value={strengthPct}
                  tone={check.valid ? (check.strengthLabel === 'excellent' ? 'success' : 'teal') : 'danger'}
                  label="Password strength"
                />
                <div className="flex items-center justify-between text-xs">
                  <span className={check.valid ? 'text-[#16835D] font-semibold inline-flex items-center gap-1' : 'text-[#64778A] inline-flex items-center gap-1'}>
                    {password.length > 0 && (check.valid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5 text-[#B93838]" />)}
                    {check.length} / {check.minRequired} {locale === 'ar' ? 'حرف' : 'chars'}
                  </span>
                  {check.issues.includes('breached_common') && (
                    <span className="text-[#B93838] font-semibold">
                      {locale === 'ar' ? 'موجودة بقائمة التسريب' : 'Blocked common password'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#64778A]">{t.auth.passphraseHint}</p>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-[#153653] cursor-pointer p-3 rounded-[10px] bg-[#F8FAFC] border border-[#DCE5EE]">
              <input
                type="checkbox"
                checked={withMfa}
                onChange={(e) => setWithMfa(e.target.checked)}
                className="w-4 h-4 accent-[#147F91]"
              />
              <ShieldCheck className="w-4 h-4 text-[#147F91]" />
              <span>{t.auth.mfaToggle}</span>
            </label>

            <div className="space-y-2 pt-2 border-t border-[#DCE5EE]">
              <p className="text-sm font-bold text-[#153653]">{t.auth.requiredConsents}</p>
              <label className="flex items-start gap-2.5 text-sm text-[#4F6478] cursor-pointer">
                <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-1 accent-[#147F91]" />
                <span>{t.auth.consentTerms}</span>
              </label>
              <label className="flex items-start gap-2.5 text-sm text-[#4F6478] cursor-pointer">
                <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} className="mt-1 accent-[#147F91]" />
                <span>{t.auth.consentPrivacy}</span>
              </label>
              <label className="flex items-start gap-2.5 text-sm text-[#4F6478] cursor-pointer">
                <input type="checkbox" checked={recording} onChange={(e) => setRecording(e.target.checked)} className="mt-1 accent-[#147F91]" />
                <span>{t.auth.consentRecording}</span>
              </label>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#DCE5EE]">
              <p className="text-sm font-bold text-[#153653]">{t.auth.optionalConsents}</p>
              <label className="flex items-start gap-2.5 text-sm text-[#4F6478] cursor-pointer">
                <input type="checkbox" checked={showcase} onChange={(e) => setShowcase(e.target.checked)} className="mt-1 accent-[#147F91]" />
                <span>{t.auth.consentShowcase}</span>
              </label>
              <label className="flex items-start gap-2.5 text-sm text-[#4F6478] cursor-pointer">
                <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-1 accent-[#147F91]" />
                <span>{t.auth.consentMarketing}</span>
              </label>
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-full">
              {t.auth.activateBtn}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
