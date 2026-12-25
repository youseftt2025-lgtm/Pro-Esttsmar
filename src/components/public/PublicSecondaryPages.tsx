import { useState, type FormEvent } from 'react';
import { Award, CheckCircle2, Copy, FileText, Search, ShieldAlert, XCircle } from 'lucide-react';
import { useI18n } from '../../i18n';
import { OPEN_DECISIONS, POLICY_DRAFTS, SECURITY_CONTROLS } from '../../data/demo-seed';
import type { PublicCertificateVerificationDto } from '../../types/api-contracts';
import type { Track } from '../../types/domain';
import { Alert, Button, Card, LtrText, StatusBadge } from '../ui/primitives';

export function PricingWaitlistPage({
  tracks,
  defaultTrackId,
  onSubmitWaitlist,
}: {
  tracks: Track[];
  defaultTrackId?: string;
  onSubmitWaitlist: (input: {
    fullName: string;
    email: string;
    phone: string;
    trackId: string;
    marketingConsent: boolean;
    utmSource?: string;
  }) => boolean;
}) {
  const { locale, pick } = useI18n();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [trackId, setTrackId] = useState(defaultTrackId || tracks[0]?.id || '');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.includes('@') || !phone.trim()) {
      setError(
        locale === 'ar'
          ? 'يُرجى إدخال الاسم الكامل وبريد إلكتروني صحيح ورقم هاتف للتواصل.'
          : 'Please enter your full name, a valid email address, and a contact phone number.'
      );
      return;
    }
    setError(null);
    const params = new URLSearchParams(window.location.search);
    const ok = onSubmitWaitlist({
      fullName,
      email,
      phone,
      trackId,
      marketingConsent,
      utmSource: params.get('utm_source') || 'public_waitlist',
    });
    if (ok) {
      setSubmitted(true);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-6 space-y-5">
        <h1 className="text-[32px] md:text-[38px] font-extrabold text-[#153653]">
          {locale === 'ar' ? 'الرسوم والانضمام لقائمة الانتظار' : 'Enrollment, Pricing & Waitlist'}
        </h1>
        <p className="text-[#4F6478] leading-relaxed">
          {locale === 'ar'
            ? 'لا تتوفر بوابة تسجيل ذاتي أو دفع إلكتروني حالياً. يراجع فريق العمليات طلبك ويؤكد المقاعد المتاحة قبل إرسال رابط دعوة التفعيل (صالح 72 ساعة).'
            : 'Public self-signup and online checkout are intentionally disabled at launch. Operations verifies seats before issuing a 72-hour activation link.'}
        </p>

        <Alert tone="warning" title={locale === 'ar' ? 'عناصر نائبة بانتظار الاعتماد (OD-BIZ-06 / OD-LEG-04)' : 'Unapproved Placeholders (OD-BIZ-06 / OD-LEG-04)'}>
          {locale === 'ar'
            ? 'الأسعار، نسبة الاسترداد، قيمة الدفعة الأولى، ورسوم التأخير لم تُعتمد بعد ولم يتم اختراع أي أرقام تجارية. يتم التوضيح بشفافية قبل أي التزام.'
            : 'Tuition amounts, deposit thresholds, refund percentages, and late-fee policies are not yet approved and are intentionally NOT invented here.'}
        </Alert>

        <Card className="space-y-3">
          <h2 className="font-bold text-[#153653]">
            {locale === 'ar' ? 'طرق الدفع المدعومة في الإصدار الأول' : 'Day-1 Supported Payment Channels'}
          </h2>
          <ul className="text-sm text-[#4F6478] space-y-2">
            <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#16835D]" />{locale === 'ar' ? 'تحويل بنكي مع رفع إثبات الدفع للمراجعة اليدوية' : 'Manual bank transfer with proof verification'}</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#16835D]" />{locale === 'ar' ? 'محفظة إلكترونية أو دفع نقدي بإيصال مرقم متسلسل' : 'E-wallet or cash with sequential receipt'}</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#16835D]" />{locale === 'ar' ? 'تذكير تلقائي فقط عند T-3 وT0 وT+3 (بدون تجميد الحساب)' : 'Reminders at T-3/T0/T+3 only (no auto-suspension)'}</li>
          </ul>
        </Card>
      </div>

      <div className="lg:col-span-6">
        <Card padding="lg">
          {submitted ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#E7F5EF] text-[#16835D] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-[#153653]">
                {locale === 'ar' ? 'تم استلام طلبك التجريبي بنجاح' : 'Demo Waitlist Request Received'}
              </h2>
              <p className="text-sm text-[#4F6478] max-w-md mx-auto">
                {locale === 'ar'
                  ? 'تمت إضافة السجل إلى قائمة انتظار العمليات/التسويق داخل الجلسة الحالية. (بيئة معاينة — لا يتم إرسال بريد فعلي).'
                  : 'Added to the in-memory Operations/Marketing waitlist leads view. (Preview mode — no email transmitted).'}
              </p>
              <Button variant="outline" size="sm" onClick={() => { setSubmitted(false); setFullName(''); setEmail(''); setPhone(''); }}>
                {locale === 'ar' ? 'إضافة طلب آخر' : 'Submit another'}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DCE5EE]">
                <h2 className="text-xl font-bold text-[#153653]">
                  {locale === 'ar' ? 'نموذج قائمة الانتظار' : 'Waitlist Registration Form'}
                </h2>
                <StatusBadge tone="info" label={locale === 'ar' ? 'تجريبي' : 'DEMO'} />
              </div>

              {error && <Alert tone="danger">{error}</Alert>}

              <div>
                <label htmlFor="wl-name" className="block text-sm font-semibold text-[#153653] mb-1.5">
                  {locale === 'ar' ? 'الاسم الكامل' : 'Full name'}
                </label>
                <input
                  id="wl-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-[8px] border border-[#C8D4DF] bg-white text-[#18344E]"
                  placeholder={locale === 'ar' ? 'مثال: عمر علي' : 'e.g. Omar Ali'}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wl-email" className="block text-sm font-semibold text-[#153653] mb-1.5">
                    {locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}
                  </label>
                  <input
                    id="wl-email"
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-[8px] border border-[#C8D4DF] bg-white text-[#18344E]"
                    placeholder="name@example.com"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="wl-phone" className="block text-sm font-semibold text-[#153653] mb-1.5">
                    {locale === 'ar' ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp'}
                  </label>
                  <input
                    id="wl-phone"
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-[8px] border border-[#C8D4DF] bg-white text-[#18344E]"
                    placeholder="+20 10..."
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="wl-track" className="block text-sm font-semibold text-[#153653] mb-1.5">
                  {locale === 'ar' ? 'المسار المطلوب' : 'Target track'}
                </label>
                <select
                  id="wl-track"
                  value={trackId}
                  onChange={(e) => setTrackId(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-[8px] border border-[#C8D4DF] bg-white text-[#18344E]"
                >
                  {tracks.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {pick(tr.title)} — {tr.durationWeeks} {locale === 'ar' ? 'أسابيع' : 'weeks'}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-start gap-2.5 text-sm text-[#4F6478] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#147F91]"
                />
                <span>
                  {locale === 'ar'
                    ? 'أوافق اختيارياً على تلقي تحديثات الدفعات القادمة (يمكن سحب الموافقة في أي وقت).'
                    : 'Optional: I consent to receive cohort launch updates (withdrawable anytime).'}
                </span>
              </label>

              <Button type="submit" variant="primary" size="lg" className="w-full">
                {locale === 'ar' ? 'تسجيل الاهتمام في قائمة الانتظار' : 'Submit Waitlist Request'}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}

export function InstructorsPage() {
  const { locale } = useI18n();
  const mentors = [
    {
      name: { ar: 'م. عمر حسن', en: 'Omar Hassan' },
      role: { ar: 'مدرب تحليل وعلوم البيانات', en: 'Data Analysis & Science Instructor' },
      bio: { ar: 'خبرة عملية في تصميم نماذج BI وهندسة SQL وتحليل سلوك العملاء (ملف تعريفي تجريبي).', en: 'Demo mentor profile focused on BI modeling, SQL analytics, and forecasting.' },
    },
    {
      name: { ar: 'م. نورهان عادل', en: 'Nourhan Adel' },
      role: { ar: 'مدربة تطوير الويب والموبايل', en: 'Web & Mobile Instructor' },
      bio: { ar: 'بناء تطبيقات TypeScript وReact وFlutter بدعم كامل للعربية والإنجليزية (ملف تجريبي).', en: 'Demo mentor profile focused on TypeScript, React, and bilingual mobile apps.' },
    },
    {
      name: { ar: 'د. هالة منصور', en: 'Dr. Hala Mansour' },
      role: { ar: 'القائد الأكاديمي ولجنة المشاريع', en: 'Academic Lead & Committee Chair' },
      bio: { ar: 'تشرف على جودة المناهج، التقييم الثلاثي لمشاريع التخرج، واعتماد الشهادات (ملف تجريبي).', en: 'Oversees curricula, 3-member capstone defense rubrics, and certificate approvals.' },
    },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-4">
          <StatusBadge tone="teal" label={locale === 'ar' ? 'عن منصة أوج' : 'About AUJ'} icon={false} />
          <h1 className="text-[32px] md:text-[38px] font-extrabold text-[#153653]">
            {locale === 'ar' ? 'فريق التدريب ولجنة تقييم المشاريع' : 'Instructors & Capstone Committee'}
          </h1>
          <p className="text-[#4F6478] leading-relaxed">
            {locale === 'ar'
              ? 'نعتمد نموذج تقييم ثلاثي لكل مشروع تخرج لضمان الحياد والمصداقية: مدرب المسار + مدرب من مسار آخر + مقيّم متخصص خارجي مع إقرار خلو من تضارب المصالح.'
              : 'Every capstone is defended before a 3-member committee (track instructor, cross-track instructor, external specialist) with conflict-of-interest declarations.'}
          </p>
        </div>
        <div className="lg:col-span-6">
          <img
            src="/src/assets/images/auj_capstone_review_1798221193783.jpg"
            alt={locale === 'ar' ? 'لجنة مناقشة المشاريع' : 'Capstone review committee'}
            className="w-full h-[280px] object-cover rounded-[16px] border border-[#DCE5EE] auj-shadow-card"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {mentors.map((m, idx) => (
          <Card key={idx} className="space-y-2">
            <div className="w-12 h-12 rounded-[12px] bg-[#153653] text-white flex items-center justify-center font-bold text-lg">
              {idx + 1}
            </div>
            <h2 className="font-bold text-lg text-[#153653]">{locale === 'ar' ? m.name.ar : m.name.en}</h2>
            <p className="text-xs font-semibold text-[#147F91]">{locale === 'ar' ? m.role.ar : m.role.en}</p>
            <p className="text-sm text-[#4F6478] leading-relaxed">{locale === 'ar' ? m.bio.ar : m.bio.en}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function VerifyCertificatePage({
  onVerify,
}: {
  onVerify: (query: string) => PublicCertificateVerificationDto;
}) {
  const { t, locale, pick, formatCairoDate } = useI18n();
  const [query, setQuery] = useState('AUJ-2026-DA-001');
  const [result, setResult] = useState<PublicCertificateVerificationDto | null>(() => onVerify('AUJ-2026-DA-001'));
  const [copied, setCopied] = useState(false);

  const runSearch = (e: FormEvent) => {
    e.preventDefault();
    setResult(onVerify(query));
  };

  const copyDemoLink = () => {
    navigator.clipboard?.writeText(`${window.location.origin}/?verify=${encodeURIComponent(query.trim())}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-[820px] mx-auto px-4 md:px-6 py-10 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-[32px] font-extrabold text-[#153653]">
          {locale === 'ar' ? 'التحقق العام من الشهادات' : 'Public Certificate Verification'}
        </h1>
        <p className="text-sm text-[#64778A] max-w-xl mx-auto">
          {locale === 'ar'
            ? 'أدخل رقم الشهادة للتحقق من حالتها (صادرة / ملغاة) بدون تسجيل دخول. لا يتم عرض أي بريد إلكتروني أو هاتف أو درجات أو مدفوعات.'
            : 'Enter a certificate ID to verify live status (issued / revoked) with no login required. Zero private PII, grades, or payments are exposed.'}
        </p>
      </div>

      <Card>
        <form onSubmit={runSearch} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            dir="ltr"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="AUJ-2026-DA-001"
            className="flex-1 min-h-[48px] px-4 rounded-[8px] border border-[#C8D4DF] font-mono-num text-[#153653]"
            aria-label={locale === 'ar' ? 'رقم الشهادة' : 'Certificate number'}
          />
          <Button type="submit" variant="primary" size="lg">
            <Search className="w-4 h-4" />
            <span>{locale === 'ar' ? 'تحقق' : 'Verify'}</span>
          </Button>
        </form>
        <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-[#64778A]">
          <span>{locale === 'ar' ? 'أمثلة تجريبية:' : 'Try demo IDs:'}</span>
          {['AUJ-2026-DA-001', 'AUJ-2026-FL-009', 'AUJ-0000-NONE'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => { setQuery(sample); setResult(onVerify(sample)); }}
              className="px-2 py-0.5 rounded bg-[#F1F5FA] hover:bg-[#E6F4F6] text-[#153653] font-mono-num border border-[#DCE5EE] cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>
      </Card>

      {result && result.status === 'issued' && (
        <Card className="border-[#16835D]/40 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DCE5EE]">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#E7F5EF] text-[#16835D] flex items-center justify-center">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="font-bold text-[#153653] text-lg">{locale === 'ar' ? 'شهادة موثّقة وسارية' : 'Verified Active Certificate'}</p>
                <p className="text-xs font-mono-num text-[#64778A]"><LtrText>{result.certNumber}</LtrText></p>
              </div>
            </div>
            <StatusBadge tone="success" label={locale === 'ar' ? 'صادرة (Issued)' : 'Issued'} />
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-[#64778A] text-xs">{locale === 'ar' ? 'الاسم المعتمد بالشهادة' : 'Holder Display Name'}</dt>
              <dd className="font-bold text-[#153653] text-base mt-0.5">{result.holderDisplayName}</dd>
            </div>
            <div>
              <dt className="text-[#64778A] text-xs">{locale === 'ar' ? 'المسار' : 'Track'}</dt>
              <dd className="font-bold text-[#153653] text-base mt-0.5">{result.trackTitle ? pick(result.trackTitle) : '—'}</dd>
            </div>
            <div>
              <dt className="text-[#64778A] text-xs">{locale === 'ar' ? 'الساعات التدريبية' : 'Completed Hours'}</dt>
              <dd className="font-bold tabular-nums mt-0.5">{result.hoursCompleted} {t.common.hours}</dd>
            </div>
            <div>
              <dt className="text-[#64778A] text-xs">{locale === 'ar' ? 'تاريخ الإصدار' : 'Issue Date'}</dt>
              <dd className="font-bold mt-0.5">{result.issuedAt ? formatCairoDate(result.issuedAt) : '—'}</dd>
            </div>
          </dl>
          <div className="pt-3 border-t border-[#DCE5EE] flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#64778A]">{pick(result.accreditationNotice)}</p>
            <Button variant="outline" size="sm" onClick={copyDemoLink}>
              <Copy className="w-4 h-4" />
              <span>{copied ? t.common.copied : t.common.copyLink}</span>
            </Button>
          </div>
        </Card>
      )}

      {result && result.status === 'revoked' && (
        <Alert tone="danger" title={locale === 'ar' ? 'شهادة ملغاة (Revoked)' : 'Certificate Revoked'}>
          <p className="font-semibold">
            <LtrText>{result.certNumber}</LtrText> — {result.holderDisplayName}
          </p>
          <p className="mt-1">
            {locale === 'ar'
              ? 'تم إلغاء هذه الشهادة رسمياً ولا تُعد سارية. يتم الاحتفاظ بسجل الإلغاء لأغراض الشفافية.'
              : 'This certificate has been formally revoked and is no longer valid. Revocation history is retained.'}
          </p>
        </Alert>
      )}

      {result && result.status === 'not_found' && (
        <Alert tone="warning" title={locale === 'ar' ? 'لم يُعثر على شهادة مطابقة' : 'Certificate Not Found'}>
          <p>
            {locale === 'ar'
              ? 'تحقق من رقم الشهادة وأعد المحاولة.'
              : 'Double-check the certificate number and try again.'}
          </p>
        </Alert>
      )}
    </div>
  );
}

export function PoliciesPage() {
  const { locale, pick } = useI18n();
  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-[32px] font-extrabold text-[#153653]">
          {locale === 'ar' ? 'حزمة السياسات القانونية والتشغيلية (POL-01 إلى POL-20)' : 'Legal & Operational Policy Pack (POL-01 to POL-20)'}
        </h1>
        <p className="text-[#64778A] max-w-3xl">
          {locale === 'ar'
            ? 'مسودات مهيكلة وفق AUJ-DOC-08 جاهزة لمراجعة المستشار القانوني المصري المختص.'
            : 'Structured drafts aligned with AUJ-DOC-08 prepared for qualified Egyptian legal counsel review.'}
        </p>
      </div>

      <Alert tone="warning" title={locale === 'ar' ? 'إخلاء مسؤولية قانونية' : 'Mandatory Legal Disclaimer'}>
        {locale === 'ar'
          ? 'هذه المسودات لا تُعد رأياً قانونياً ولا تثبت الامتثال القانوني أو التنظيمي. جميع النسب المالية ومدد الاحتفاظ وتفاصيل الكيان القانوني تبقى عناصر نائبة بانتظار الاعتماد.'
          : 'These drafts are NOT legal advice and do NOT assert regulatory compliance. Financial figures, retention periods, and entity details remain bracketed placeholders.'}
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {POLICY_DRAFTS.map((pol) => (
          <Card key={pol.code} padding="sm" className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-num text-xs font-bold text-[#153653] bg-[#F1F5FA] px-2 py-0.5 rounded border border-[#DCE5EE]">
                {pol.code}
              </span>
              <StatusBadge
                tone={pol.status === 'draft_ready' ? 'success' : pol.status === 'pending_qa' ? 'info' : 'warning'}
                label={
                  pol.status === 'draft_ready'
                    ? locale === 'ar' ? 'مسودة جاهزة' : 'Draft Ready'
                    : pol.status === 'pending_qa'
                    ? locale === 'ar' ? 'قيد مراجعة QA' : 'Pending QA'
                    : locale === 'ar' ? 'بانتظار المستشار القانوني' : 'Pending Counsel'
                }
              />
            </div>
            <h2 className="font-bold text-[#153653] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#147F91] shrink-0" />
              <span>{pick(pol.title)}</span>
            </h2>
            <p className="text-sm text-[#4F6478] leading-relaxed">{pick(pol.summary)}</p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DCE5EE]/70 text-xs text-[#64778A]">
              <span>{pick(pol.audience)}</span>
              {pol.linkedDecisions.length > 0 && (
                <span className="font-mono-num text-[#8F5808] font-semibold">
                  {pol.linkedDecisions.join(', ')}
                </span>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function BlueprintDocsPage() {
  const { locale, pick } = useI18n();
  const [tab, setTab] = useState<'arch' | 'od' | 'sec'>('arch');

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-[32px] font-extrabold text-[#153653]">
          {locale === 'ar' ? 'حالة المعمارية، القرارات المفتوحة، ومصفوفة الأمان' : 'Architecture Status, Open Decisions & Security Checklist'}
        </h1>
        <p className="text-[#64778A] max-w-3xl">
          {locale === 'ar'
            ? 'شفافية هندسية كاملة بين بيئة المعاينة الحالية والمعمارية المستهدفة المعتمدة في وثائق أوج.'
            : 'Full engineering transparency comparing this preview sandbox against the approved target AUJ architecture.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#DCE5EE] pb-3">
        {[
          { id: 'arch', label: locale === 'ar' ? 'توافق بيئة التشغيل' : 'Runtime Reality Check' },
          { id: 'od', label: `${locale === 'ar' ? 'القرارات المفتوحة' : 'Open Decisions'} (${OPEN_DECISIONS.length})` },
          { id: 'sec', label: `${locale === 'ar' ? 'ضوابط الأمان SEC-*' : 'Security Controls SEC-*'} (${SECURITY_CONTROLS.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-4 py-2 rounded-[10px] text-sm font-semibold cursor-pointer ${
              tab === item.id ? 'bg-[#153653] text-white' : 'bg-white border border-[#DCE5EE] text-[#18344E]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'arch' && (
        <div className="space-y-4">
          <Alert tone="warning" title={locale === 'ar' ? 'تحقق إطار العمل الإلزامي — شفافية صريحة' : 'Mandatory Framework Verification — Honest Disclosure'}>
            {locale === 'ar'
              ? 'بيئة Google AI Studio الحالية مجهّزة بقالب React 19 + Vite 8 + Tailwind v4 + Express 4 على المنفذ 3000 ولا تتضمن خادم Next.js أو NestJS أو قاعدة بيانات PostgreSQL/Prisma أو Docker. هذه المعاينة لا تدّعي أنها تحقق المعمارية النهائية المعتمدة، بل تنفّذ واجهة AUJ ثنائية اللغة وعقود /api/v1 والمنطق الصافي القابل للنقل المباشر إلى monorepo (apps/web Next.js).'
              : 'This Google AI Studio sandbox provides React 19 + Vite 8 + Tailwind v4 + Express 4 on port 3000 — it does NOT run Next.js, NestJS, PostgreSQL/Prisma, or Docker. We do NOT claim this preview satisfies the approved production stack; it delivers the contract-ready AUJ UI, pure domain rules, and typed /api/v1 client portable into the pnpm apps/web Next.js monorepo.'}
          </Alert>
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#F8FAFC] border-b border-[#DCE5EE] text-[#153653]">
                <tr>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'الطبقة' : 'Layer'}</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'المعمارية المعتمدة (Docs 01–09)' : 'Approved Target Stack'}</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'الوضع الفعلي في المعاينة' : 'Current Preview Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5EE]">
                {[
                  ['Frontend', 'Next.js + TypeScript + Tailwind + shadcn/ui', 'React 19 + Vite 8 + Tailwind v4 (Preview only)'],
                  ['Backend API', 'NestJS + REST /api/v1 + OpenAPI/Swagger', 'Typed api-client.ts + In-memory demo adapter'],
                  ['Database', 'PostgreSQL + Prisma ORM (49 entities, NUMERIC)', 'Synthetic demo seed (zero live DB)'],
                  ['Auth & Sessions', 'Server sessions, HttpOnly auj_sid, Argon2id, MFA', 'DEMO role switcher (zero localStorage tokens)'],
                  ['Jobs', 'pg-boss on PostgreSQL (no Redis Day 1)', 'Not running in preview'],
                  ['Infra', 'Docker Compose single-host (NOT HA)', 'Managed sandbox container'],
                  ['Tests', 'Jest + Playwright + axe-core', 'node:test pure domain suite (14 tests)'],
                ].map(([layer, target, actual]) => (
                  <tr key={layer} className="hover:bg-[#F8FAFC]">
                    <td className="p-3.5 font-bold text-[#153653]">{layer}</td>
                    <td className="p-3.5 font-mono-num text-xs text-[#147F91]">{target}</td>
                    <td className="p-3.5 text-[#4F6478]">{actual}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === 'od' && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm text-start">
            <thead className="bg-[#F8FAFC] border-b border-[#DCE5EE] text-[#153653]">
              <tr>
                <th className="p-3.5 text-start font-bold">ID</th>
                <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'القرار المطلوب' : 'Decision Required'}</th>
                <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'يُعطّل الإطلاق؟' : 'Blocks Launch?'}</th>
                <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'التعامل الافتراضي حتى الاعتماد' : 'Default Until Approved'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE5EE]">
              {OPEN_DECISIONS.map((od) => (
                <tr key={od.id} className="hover:bg-[#F8FAFC]">
                  <td className="p-3.5 font-mono-num text-xs font-bold text-[#153653] whitespace-nowrap">{od.id}</td>
                  <td className="p-3.5">
                    <p className="font-semibold text-[#153653]">{pick(od.title)}</p>
                    <p className="text-xs text-[#64778A]">{od.owner}</p>
                  </td>
                  <td className="p-3.5">
                    <StatusBadge
                      tone={od.blocksLaunch === 'yes' ? 'danger' : od.blocksLaunch === 'partial' ? 'warning' : 'neutral'}
                      label={od.blocksLaunch.toUpperCase()}
                      icon={false}
                    />
                  </td>
                  <td className="p-3.5 text-xs text-[#4F6478]">{pick(od.defaultUntilApproved)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'sec' && (
        <div className="space-y-3">
          {SECURITY_CONTROLS.map((sc) => (
            <Card key={sc.id} padding="sm" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num text-xs font-bold text-[#153653]">{sc.id}</span>
                  <StatusBadge tone={sc.priority === 'P0' ? 'danger' : 'warning'} label={sc.priority} icon={false} />
                  <h3 className="font-bold text-sm text-[#153653]">{pick(sc.title)}</h3>
                </div>
                <p className="text-xs text-[#64778A]">{pick(sc.note)}</p>
              </div>
              <StatusBadge
                tone={sc.status === 'demo_simulated' ? 'info' : 'neutral'}
                label={
                  sc.status === 'demo_simulated'
                    ? locale === 'ar' ? 'محاكاة بالواجهة' : 'Demo Simulated'
                    : sc.status === 'not_tested'
                    ? locale === 'ar' ? 'غير مختبر' : 'Not Tested'
                    : locale === 'ar' ? 'غير مُنفّذ' : 'Not Implemented'
                }
                icon={sc.status === 'not_implemented' ? true : false}
              />
            </Card>
          ))}
          <Alert tone="info">
            <ShieldAlert className="w-4 h-4 inline me-1" />
            {locale === 'ar'
              ? 'وفق القسم 67 من دليل أوج، لا يُعتبر أي ضابط أمني مُنفّذاً أو معتمداً بدون أدلة تنفيذ ونتائج اختبار ناجحة على بيئة الإنتاج/الاختبار الفعلية.'
              : 'Per Handbook Sec 67, NO security control is claimed implemented or certified without documented server-side evidence and passing tests.'}
          </Alert>
        </div>
      )}
    </div>
  );
}
