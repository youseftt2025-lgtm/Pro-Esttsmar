import { useState } from 'react';
import { ArrowLeft, ArrowRight, Award, Calendar, CheckCircle2, Clock, Users } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { Cohort, Track } from '../../types/domain';
import { Alert, Button, Card, LtrText, StatusBadge } from '../ui/primitives';
import type { PublicRoute } from '../layouts/PublicLayout';

export function TracksCatalogPage({
  tracks,
  cohorts,
  onNavigate,
}: {
  tracks: Track[];
  cohorts: Cohort[];
  onNavigate: (route: PublicRoute, param?: string) => void;
}) {
  const { t, locale, pick } = useI18n();
  const [filter, setFilter] = useState<'all' | 'data' | 'web' | 'mobile' | 'beginner'>('all');
  const DirArrow = locale === 'ar' ? ArrowLeft : ArrowRight;

  const filtered = tracks.filter((tr) => {
    if (filter === 'all') return true;
    if (filter === 'beginner') return tr.level === 'beginner';
    return tr.category === filter;
  });

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="text-[32px] md:text-[38px] font-extrabold text-[#153653]">
          {locale === 'ar' ? 'المسارات التعليمية (7 مسارات)' : 'Learning Tracks (7 Programs)'}
        </h1>
        <p className="text-[#64778A] max-w-2xl">
          {locale === 'ar'
            ? 'جميع المسارات بنظام دفعات محدودة (حتى 15 طالباً) ومشاريع عملية. الأسعار الحالية عناصر نائبة بانتظار الاعتماد الرسمي.'
            : 'All tracks run in small cohorts (up to 15 students) with hands-on capstone defenses. Tuition prices remain unapproved placeholders.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Track filters">
        {[
          { id: 'all', label: t.common.all },
          { id: 'data', label: locale === 'ar' ? 'البيانات' : 'Data' },
          { id: 'web', label: locale === 'ar' ? 'الويب' : 'Web' },
          { id: 'mobile', label: locale === 'ar' ? 'الموبايل' : 'Mobile' },
          { id: 'beginner', label: locale === 'ar' ? 'مناسب للمبتدئين' : 'Beginner-friendly' },
        ].map((chip) => (
          <button
            key={chip.id}
            role="tab"
            aria-selected={filter === chip.id}
            type="button"
            onClick={() => setFilter(chip.id as typeof filter)}
            className={`min-h-[40px] px-4 rounded-[10px] text-sm font-semibold border transition-colors cursor-pointer ${
              filter === chip.id
                ? 'bg-[#153653] text-white border-[#153653]'
                : 'bg-white text-[#18344E] border-[#DCE5EE] hover:border-[#147F91]'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((track) => {
          const cohort = cohorts.find((c) => c.trackId === track.id);
          return (
            <Card key={track.id} className="flex flex-col h-full">
              <div className="flex items-center justify-between gap-2 mb-3">
                <StatusBadge
                  tone={track.level === 'beginner' ? 'success' : 'info'}
                  icon={false}
                  label={
                    track.level === 'beginner'
                      ? locale === 'ar' ? 'مبتدئ → متقدم' : 'Beginner → Ready'
                      : locale === 'ar' ? 'مستوى متوسط' : 'Intermediate'
                  }
                />
                {cohort && (
                  <span className="text-xs font-mono-num font-semibold text-[#147F91]">
                    {cohort.code}
                  </span>
                )}
              </div>
              <h2 className="text-xl font-bold text-[#153653]">{pick(track.title)}</h2>
              <p className="text-sm text-[#4F6478] mt-2 leading-relaxed flex-1">{pick(track.summary)}</p>
              <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-[#DCE5EE] text-xs text-[#4F6478]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#147F91]" />
                  {track.durationWeeks} {t.common.weeks}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#147F91]" />
                  {t.common.upTo15}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#64778A]">{pick(track.pricePlaceholder)}</span>
                <Button variant="secondary" size="sm" onClick={() => onNavigate('track-detail', track.slug)}>
                  <span>{t.common.details}</span>
                  <DirArrow className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function TrackDetailPage({
  track,
  cohort,
  onNavigate,
}: {
  track: Track;
  cohort?: Cohort;
  onNavigate: (route: PublicRoute, param?: string) => void;
}) {
  const { t, locale, pick } = useI18n();
  const BackArrow = locale === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('tracks')}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#147F91] hover:text-[#153653] cursor-pointer"
      >
        <BackArrow className="w-4 h-4" />
        <span>{locale === 'ar' ? 'العودة إلى المسارات' : 'Back to Tracks'}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="teal" label={track.category.toUpperCase()} icon={false} />
              <StatusBadge tone="warning" label={pick(track.pricePlaceholder)} />
            </div>
            <h1 className="text-[32px] md:text-[38px] font-extrabold text-[#153653]">
              {pick(track.title)}
            </h1>
            <p className="text-base text-[#4F6478] leading-relaxed">{pick(track.summary)}</p>
          </div>

          <Card>
            <h2 className="text-lg font-bold text-[#153653] mb-4">
              {locale === 'ar' ? 'مخرجات التعلّم العملية' : 'Practical Learning Outcomes'}
            </h2>
            <ul className="space-y-2.5">
              {track.outcomes.map((o, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-[#18344E]">
                  <CheckCircle2 className="w-5 h-5 text-[#16835D] shrink-0 mt-0.5" />
                  <span>{pick(o)}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <h2 className="text-lg font-bold text-[#153653] mb-4">
              {locale === 'ar' ? 'المنهج الدراسي التفصيلي' : 'Curriculum Modules'}
            </h2>
            <div className="divide-y divide-[#DCE5EE]">
              {track.modules.map((mod, idx) => (
                <div key={idx} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="font-bold text-[#153653]">{pick(mod.title)}</h3>
                    <span className="text-xs font-mono-num font-semibold text-[#147F91] shrink-0">
                      {locale === 'ar' ? `الأسابيع ${mod.weeks}` : `Weeks ${mod.weeks}`}
                    </span>
                  </div>
                  <ul className="text-sm text-[#4F6478] space-y-1 mt-1.5 list-disc list-inside">
                    {mod.topics.map((topic, ti) => (
                      <li key={ti}>{pick(topic)}</li>
                    ))}
                  </ul>
                  {mod.miniProject && (
                    <p className="text-xs font-semibold text-[#116978] bg-[#E6F4F6] inline-block px-2.5 py-1 rounded mt-2">
                      {locale === 'ar' ? 'مشروع مصغّر: ' : 'Mini-project: '}
                      {pick(mod.miniProject)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card tone="subtle" className="border-[#147F91]/35">
            <div className="flex items-start gap-3">
              <Award className="w-6 h-6 text-[#147F91] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-bold text-[#153653]">
                  {locale === 'ar' ? 'مشروع التخرج ولجنة التقييم الثلاثية' : 'Capstone Project & 3-Member Committee'}
                </h2>
                <p className="text-sm text-[#4F6478] mt-1.5 leading-relaxed">{pick(track.finalProject)}</p>
                {track.certNote && (
                  <p className="text-xs font-semibold text-[#153653] mt-2">{pick(track.certNote)}</p>
                )}
              </div>
            </div>
          </Card>
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <Card className="space-y-4">
            <h2 className="text-lg font-bold text-[#153653]">
              {locale === 'ar' ? 'ملخص الدفعة' : 'Cohort Snapshot'}
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-2 pb-2 border-b border-[#DCE5EE]">
                <dt className="text-[#64778A]">{locale === 'ar' ? 'المدة' : 'Duration'}</dt>
                <dd className="font-bold tabular-nums">{track.durationWeeks} {t.common.weeks}</dd>
              </div>
              <div className="flex justify-between gap-2 pb-2 border-b border-[#DCE5EE]">
                <dt className="text-[#64778A]">{locale === 'ar' ? 'الساعات التدريبية' : 'Total Hours'}</dt>
                <dd className="font-bold tabular-nums">{track.totalHours} {t.common.hours}</dd>
              </div>
              <div className="flex justify-between gap-2 pb-2 border-b border-[#DCE5EE]">
                <dt className="text-[#64778A]">{locale === 'ar' ? 'الوتيرة' : 'Cadence'}</dt>
                <dd className="font-bold tabular-nums">{track.sessionsPerWeek} {t.common.sessionsPerWeek}</dd>
              </div>
              <div className="flex justify-between gap-2 pb-2 border-b border-[#DCE5EE]">
                <dt className="text-[#64778A]">{locale === 'ar' ? 'السعة القصوى' : 'Cohort Cap'}</dt>
                <dd className="font-bold">{t.common.upTo15}</dd>
              </div>
              {cohort && (
                <div className="flex flex-col gap-1 pb-2 border-b border-[#DCE5EE]">
                  <dt className="text-[#64778A] inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#147F91]" />
                    <span>{locale === 'ar' ? 'جدول الدفعة القادمة' : 'Next Cohort Schedule'}</span>
                  </dt>
                  <dd className="font-semibold text-[#153653]">
                    <LtrText>{cohort.code}</LtrText> — {pick(cohort.scheduleSummary)}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-[#64778A] mb-1">{locale === 'ar' ? 'الرسوم' : 'Tuition'}</dt>
                <dd className="font-bold text-[#8F5808]">{pick(track.pricePlaceholder)}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {track.tools.map((tool) => (
                <span key={tool} className="text-xs px-2 py-1 rounded bg-[#F1F5FA] border border-[#DCE5EE] font-medium">
                  <LtrText>{tool}</LtrText>
                </span>
              ))}
            </div>
            <Button variant="primary" size="lg" className="w-full" onClick={() => onNavigate('pricing', track.id)}>
              {t.nav.joinWaitlist}
            </Button>
          </Card>

          <Alert tone="info">
            {locale === 'ar'
              ? 'الأسعار الرسمية، قيمة الدفعة الأولى، وسياسة الاسترداد غير معتمدة بعد ومربوطة بـ OD-BIZ-06 وOD-LEG-04.'
              : 'Official prices, deposit gates, and refund percentages remain unapproved placeholders (OD-BIZ-06, OD-LEG-04).'}
          </Alert>
        </aside>
      </div>
    </div>
  );
}
