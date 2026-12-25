import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Clock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import type { PublicEnrolledCounterDto } from '../../types/api-contracts';
import type { Track } from '../../types/domain';
import { Button, Card, LtrText, StatusBadge } from '../ui/primitives';
import type { PublicRoute } from '../layouts/PublicLayout';

interface HomePageProps {
  tracks: Track[];
  counter: PublicEnrolledCounterDto;
  onNavigate: (route: PublicRoute, param?: string) => void;
}

const FAQS = [
  {
    q: { ar: 'كيف أسجّل في مسار إذا لم يكن هناك تسجيل ذاتي؟', en: 'How do I enroll if there is no public self-registration?' },
    a: {
      ar: 'تبدأ بالتسجيل في قائمة الانتظار العامة للمسار المطلوب. يتواصل معك فريق العمليات للتحقق وتأكيد المقعد، ثم يصلك رابط دعوة فريد صالح لمدة 72 ساعة لتفعيل حسابك.',
      en: 'You start by joining the track waitlist. Operations confirms availability and sends a single-use hashed invitation link valid for 72 hours.',
    },
  },
  {
    q: { ar: 'هل تأخر أحد الأقساط يوقف حسابي على المنصة؟', en: 'Does an overdue installment automatically suspend my account?' },
    a: {
      ar: 'لا. وفق قاعدة REQ-BIZ-03 المعتمدة في دليل أوج v4.0، لا يؤدي تأخر أي قسط إلى تجميد الحساب تلقائياً. تصلك تذكيرات (T-3، T0، T+3) ويتابع معك فريق العمليات إنسانياً.',
      en: 'No. Under AUJ Handbook v4.0 rule REQ-BIZ-03, overdue installments NEVER auto-suspend student accounts. Reminders fire at T-3, T0, and T+3 with human follow-up.',
    },
  },
  {
    q: { ar: 'كيف تُحسب نسبة الحضور المطلوبة (80%)؟', en: 'How is the 80% attendance requirement calculated?' },
    a: {
      ar: 'تُحسب من الحصص المنعقدة فقط (held) مع استبعاد الحصص الملغاة والأعذار المقبولة من البسط والمقام معاً. وإذا لم تنعقد حصص مؤهلة بعد، يظهر الوضع "غير قابل للقياس بعد".',
      en: 'Only held sessions count; cancelled sessions and approved excuses are excluded from both numerator and denominator. Zero eligible sessions shows "Not yet measurable".',
    },
  },
  {
    q: { ar: 'هل شهادة أوج اعتماد حكومي أو جامعي؟', en: 'Is the AUJ certificate government or university accredited?' },
    a: {
      ar: 'لا. هي شهادة إتمام عملية صادرة عن منصة أوج التعليمية بعد استيفاء الحضور والدرجات ومناقشة مشروع التخرج، ويمكن لأصحاب العمل التحقق منها علناً برقم الشهادة بدون كشف بياناتك الخاصة.',
      en: 'No. It is a platform completion certificate earned through attendance, grades, and a defended capstone project. Employers can verify its live status publicly with minimal non-PII data.',
    },
  },
];

export function HomePage({ tracks, counter, onNavigate }: HomePageProps) {
  const { t, locale, pick } = useI18n();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const DirArrow = locale === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <div>
      {/* Hero Section — dark navy trust block with editorial Cairo learning studio photo */}
      <section className="bg-[#153653] text-white relative overflow-hidden">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-12 md:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="inline-flex items-center gap-2 text-xs md:text-sm font-semibold text-[#7AD6E3] border border-[#147F91]/50 bg-[#147F91]/15 px-3 py-1.5 rounded-[8px]">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.home.eyebrow}</span>
            </p>
            <h1 className="text-[32px] md:text-[40px] lg:text-[46px] font-extrabold rtl:leading-[1.35] ltr:leading-[1.18] tracking-tight">
              {t.home.heroTitle}
            </h1>
            <p className="text-base md:text-lg text-white/85 leading-[1.65] max-w-xl">
              {t.home.heroDesc}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button variant="primary" size="lg" onClick={() => onNavigate('tracks')}>
                <span>{t.home.primaryCta}</span>
                <DirArrow className="w-5 h-5" aria-hidden="true" />
              </Button>
              <Button
                variant="outlineInverse"
                size="lg"
                onClick={() => onNavigate('verify')}
              >
                <Award className="w-5 h-5" aria-hidden="true" />
                <span>{t.home.secondaryCta}</span>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[20px] overflow-hidden border border-white/15 auj-shadow-modal bg-[#0E2B45]">
              <img
                src="/src/assets/images/auj_hero_learners_1798221191025.jpg"
                alt={
                  locale === 'ar'
                    ? 'طلاب منصة أوج يتعاونون على مشاريع تحليل البيانات والبرمجة'
                    : 'AUJ learners collaborating on data analytics and software engineering projects'
                }
                className="w-full h-[260px] md:h-[340px] lg:h-[370px] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Public Counter Strip (clearly marked DEMO DATA) */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 -mt-8 relative z-10">
        <Card className="p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-[#DCE5EE]">
            <p className="text-sm font-bold text-[#153653]">{t.home.counterTitle}</p>
            <StatusBadge tone="info" label={t.common.demoBadge} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-[12px] bg-[#E6F4F6] text-[#147F91] flex items-center justify-center shrink-0">
                <Users className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-3xl font-extrabold text-[#153653] tabular-nums leading-none">
                  {counter.totalRegistered}
                </p>
                <p className="text-sm text-[#64778A] mt-1">{t.home.registeredLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-[12px] bg-[#E7F5EF] text-[#16835D] flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-3xl font-extrabold text-[#153653] tabular-nums leading-none">
                  {counter.currentlyStudying}
                </p>
                <p className="text-sm text-[#64778A] mt-1">{t.home.studyingLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-[12px] bg-[#EAF2FC] text-[#2463A6] flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-3xl font-extrabold text-[#153653] tabular-nums leading-none">
                  {counter.activeTracks}
                </p>
                <p className="text-sm text-[#64778A] mt-1">{t.home.tracksLabel}</p>
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* Tracks Preview Grid */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 pt-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-[28px] md:text-[32px] font-bold text-[#153653]">{t.home.tracksHeading}</h2>
            <p className="text-[#64778A] mt-1.5 max-w-2xl">{t.home.tracksSub}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => onNavigate('tracks')}>
            <span>{locale === 'ar' ? 'عرض جميع المسارات' : 'View all tracks'}</span>
            <DirArrow className="w-4 h-4" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tracks.map((track) => (
            <Card key={track.id} className="flex flex-col h-full hover:border-[#147F91]/60 transition-colors">
              <div className="flex items-center justify-between gap-2 mb-3">
                <StatusBadge
                  tone={track.category === 'data' ? 'teal' : track.category === 'web' ? 'info' : 'neutral'}
                  icon={false}
                  label={
                    track.category === 'data'
                      ? locale === 'ar' ? 'بيانات' : 'Data'
                      : track.category === 'web'
                      ? locale === 'ar' ? 'تطوير ويب' : 'Web'
                      : locale === 'ar' ? 'تطبيقات موبايل' : 'Mobile'
                  }
                />
                <span className="text-xs font-semibold text-[#64778A] tabular-nums">
                  {track.durationWeeks} {t.common.weeks} • {track.totalHours} {t.common.hours}
                </span>
              </div>
              <h3 className="text-lg font-bold text-[#153653]">{pick(track.title)}</h3>
              <p className="text-sm text-[#4F6478] mt-2 leading-relaxed flex-1">{pick(track.summary)}</p>
              <div className="flex flex-wrap gap-1.5 mt-4">
                {track.tools.slice(0, 4).map((tool) => (
                  <span
                    key={tool}
                    className="text-xs font-medium px-2 py-0.5 rounded bg-[#F1F5FA] text-[#18344E] border border-[#DCE5EE]"
                  >
                    <LtrText>{tool}</LtrText>
                  </span>
                ))}
              </div>
              <div className="pt-4 mt-4 border-t border-[#DCE5EE] flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#64778A]">{pick(track.pricePlaceholder)}</span>
                <button
                  type="button"
                  onClick={() => onNavigate('track-detail', track.slug)}
                  className="inline-flex items-center gap-1 text-sm font-bold text-[#147F91] hover:text-[#153653] cursor-pointer"
                >
                  <span>{t.common.details}</span>
                  <DirArrow className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 4-Step Journey */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 pt-16">
        <div className="mb-8">
          <h2 className="text-[28px] md:text-[32px] font-bold text-[#153653]">{t.home.journeyHeading}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { num: '01', title: t.home.step1Title, desc: t.home.step1Desc },
            { num: '02', title: t.home.step2Title, desc: t.home.step2Desc },
            { num: '03', title: t.home.step3Title, desc: t.home.step3Desc },
            { num: '04', title: t.home.step4Title, desc: t.home.step4Desc },
          ].map((step) => (
            <Card key={step.num} className="relative">
              <span className="text-3xl font-extrabold text-[#147F91]/25 font-mono-num block mb-3">
                {step.num}
              </span>
              <h3 className="text-base font-bold text-[#153653]">{step.title}</h3>
              <p className="text-sm text-[#4F6478] mt-2 leading-relaxed">{step.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Differentiators + Policy Integrity */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 pt-16">
        <div className="bg-white border border-[#DCE5EE] rounded-[20px] p-6 md:p-10 auj-shadow-card grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <img
              src="/src/assets/images/auj_capstone_review_1798221193783.jpg"
              alt={locale === 'ar' ? 'مناقشة مشروع التخرج أمام لجنة التقييم' : 'Capstone defense before review committee'}
              className="w-full h-[260px] object-cover rounded-[16px] border border-[#DCE5EE]"
            />
          </div>
          <div className="lg:col-span-7 space-y-5">
            <h2 className="text-[28px] font-bold text-[#153653]">{t.home.diffHeading}</h2>
            <div className="space-y-4">
              {[
                { title: t.home.diff1Title, desc: t.home.diff1Desc },
                { title: t.home.diff2Title, desc: t.home.diff2Desc },
                { title: t.home.diff3Title, desc: t.home.diff3Desc },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#16835D] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h3 className="font-bold text-[#153653] text-base">{item.title}</h3>
                    <p className="text-sm text-[#4F6478] mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="max-w-[900px] mx-auto px-4 md:px-6 pt-16">
        <h2 className="text-[28px] font-bold text-[#153653] mb-6 text-center">{t.home.faqHeading}</h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <Card key={idx} padding="none" className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="w-full px-5 py-4 text-start flex items-center justify-between gap-4 font-bold text-[#153653] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  <span>{pick(item.q)}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#147F91] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {open && (
                  <div className="px-5 pb-4 text-sm text-[#4F6478] leading-relaxed border-t border-[#DCE5EE]/70 pt-3">
                    {pick(item.a)}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 pt-16">
        <div className="bg-[#153653] text-white rounded-[20px] p-8 md:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-[26px] md:text-[32px] font-extrabold">{t.home.finalCtaTitle}</h2>
            <p className="text-white/80 text-base leading-relaxed">{t.home.finalCtaDesc}</p>
          </div>
          <Button variant="primary" size="lg" onClick={() => onNavigate('pricing')}>
            <span>{t.nav.joinWaitlist}</span>
            <DirArrow className="w-5 h-5" aria-hidden="true" />
          </Button>
        </div>
      </section>
    </div>
  );
}
