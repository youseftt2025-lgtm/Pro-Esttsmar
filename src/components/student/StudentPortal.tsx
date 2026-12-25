import { useState, type FormEvent } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Copy,
  CreditCard,
  Download,
  HelpCircle,
  Home,
  LifeBuoy,
  MessageSquare,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  buildSessionIcs,
  calculateAttendance,
  evaluateCertificateEligibility,
  formatMinorCurrency,
  getInstallmentBalanceMinor,
} from '../../domain/rules';
import { aujDemoService } from '../../services/auj-service';
import type { PlatformSnapshot, UserAccount } from '../../types/domain';
import { PortalLayout, type NavItem } from '../layouts/PortalLayout';
import { Alert, Button, Card, ConfirmDialog, EmptyState, LtrText, ProgressBar, StatusBadge } from '../ui/primitives';

interface StudentPortalProps {
  snapshot: PlatformSnapshot;
  user: UserAccount;
  onUpdateSnapshot: (next: PlatformSnapshot) => void;
  onNotify: (msg: string, tone?: 'success' | 'danger' | 'info') => void;
  onSwitchDemoRole: (role: UserAccount['role']) => void;
  onGoPublicHome: () => void;
  onLogout: () => void;
}

export function StudentPortal({
  snapshot,
  user,
  onUpdateSnapshot,
  onNotify,
  onSwitchDemoRole,
  onGoPublicHome,
  onLogout,
}: StudentPortalProps) {
  const { t, locale, pick, formatCairoDate, toggleLocale } = useI18n();
  const [tab, setTab] = useState('dashboard');
  const [excuseSessionId, setExcuseSessionId] = useState('ses-6');
  const [excuseReason, setExcuseReason] = useState('');
  const [questionTitle, setQuestionTitle] = useState('');
  const [questionBody, setQuestionBody] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketBody, setTicketBody] = useState('');
  const [ticketCategory, setTicketCategory] = useState<'technical' | 'academic' | 'billing' | 'complaint'>('technical');
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  const studentId = user.id === 'usr-stu-1' || user.role === 'student' ? user.id : 'usr-stu-1';
  const enrollment = snapshot.enrollments.find((e) => e.studentId === studentId) ?? snapshot.enrollments[0];
  const cohort = snapshot.cohorts.find((c) => c.id === enrollment?.cohortId) ?? snapshot.cohorts[0];
  const track = snapshot.tracks.find((tr) => tr.id === cohort?.trackId) ?? snapshot.tracks[0];
  const cohortSessions = snapshot.sessions.filter((s) => s.cohortId === cohort?.id);
  const myAttendanceRecords = snapshot.attendanceRecords.filter((a) => a.studentId === studentId);
  const attendanceStats = calculateAttendance(cohortSessions, myAttendanceRecords);
  const nextSession = cohortSessions.find((s) => s.status === 'scheduled');
  // REQ-BIZ-02 enforced inside service layer: draft grades strictly stripped!
  const visibleGrades = aujDemoService.getVisibleGrades(snapshot, { ...user, id: studentId, role: 'student' });
  const myAssignments = snapshot.assignments.filter((a) => a.cohortId === cohort?.id);
  const myExcuses = snapshot.excuseRequests.filter((e) => e.studentId === studentId);
  const myInstallments = snapshot.installments.filter((i) => i.studentId === studentId);
  const myReceipts = snapshot.receipts.filter((r) => r.studentId === studentId);
  const myOverdue = myInstallments.some((i) => i.status === 'overdue');
  const myCert = snapshot.certificates.find((c) => c.studentId === studentId);
  const myNotifications = snapshot.notifications.filter((n) => n.userId === studentId);
  const unreadCount = myNotifications.filter((n) => !n.isRead).length;
  const myTickets = snapshot.tickets.filter((tk) => tk.studentId === studentId);
  const visibleQuestions = snapshot.questions.filter((q) => q.cohortId === cohort?.id && !q.isHidden);
  const myProject = snapshot.finalProjects.find((p) => p.studentId === studentId);

  const avgPublishedGrade =
    visibleGrades.length > 0
      ? Math.round(visibleGrades.reduce((s, g) => s + (g.score / g.maxScore) * 100, 0) / visibleGrades.length)
      : 0;

  const eligibility = evaluateCertificateEligibility({
    attendancePercent: attendanceStats.percentage,
    totalGradePercent: avgPublishedGrade,
    finalProjectScore: myProject?.finalScore ?? 0,
    financialCleared: enrollment?.financialCleared ?? false,
  });

  const navItems: NavItem[] = [
    { id: 'dashboard', label: t.student.dashboard, icon: <Home className="w-4 h-4" /> },
    { id: 'schedule', label: t.student.schedule, icon: <Calendar className="w-4 h-4" /> },
    { id: 'attendance', label: t.student.attendance, icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'assignments', label: t.student.assignments, icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'questions', label: t.student.questions, icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'support', label: t.student.support, icon: <LifeBuoy className="w-4 h-4" /> },
    { id: 'installments', label: t.student.installments, icon: <CreditCard className="w-4 h-4" /> },
    { id: 'certificate', label: t.student.certificate, icon: <Award className="w-4 h-4" /> },
    { id: 'notifications', label: t.student.notifications, icon: <Bell className="w-4 h-4" />, badge: unreadCount },
    { id: 'settings', label: t.student.settings, icon: <Settings className="w-4 h-4" /> },
  ];

  const downloadIcs = (sessionId: string) => {
    const ses = cohortSessions.find((s) => s.id === sessionId);
    if (!ses) return;
    const content = buildSessionIcs(ses, cohort.code, locale);
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cohort.code}-${ses.id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(locale === 'ar' ? 'تم تنزيل ملف التقويم .ics' : '.ics calendar file downloaded');
  };

  const handleExcuseSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!excuseReason.trim()) return;
    const res = aujDemoService.submitExcuseRequest(snapshot, { ...user, id: studentId, role: 'student' }, excuseSessionId, cohort.id, excuseReason, 'demo_excuse_attachment.pdf');
    if (res.response.ok) {
      onUpdateSnapshot(res.snapshot);
      setExcuseReason('');
      onNotify(locale === 'ar' ? 'تم إرسال طلب العذر للمراجعة خلال 48 ساعة' : 'Excuse request submitted for 48h review');
    }
  };

  const handleQuestionSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!questionTitle.trim() || !questionBody.trim()) return;
    const next: PlatformSnapshot = {
      ...snapshot,
      questions: [
        {
          id: `q-${Date.now()}`,
          cohortId: cohort.id,
          authorId: studentId,
          title: questionTitle.trim(),
          body: questionBody.trim(),
          tags: ['cohort'],
          status: 'open',
          isPinned: false,
          isHidden: false,
          isFlagged: false,
          upvotes: 1,
          answers: [],
          createdAt: new Date().toISOString(),
        },
        ...snapshot.questions,
      ],
    };
    onUpdateSnapshot(next);
    setQuestionTitle('');
    setQuestionBody('');
    onNotify(locale === 'ar' ? 'تم نشر سؤالك في مركز أسئلة الدفعة' : 'Question posted to cohort Questions Hub');
  };

  const handleTicketSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketBody.trim()) return;
    const res = aujDemoService.createTicket(snapshot, { ...user, id: studentId, role: 'student' }, ticketCategory, ticketSubject, ticketBody);
    if (res.response.ok) {
      onUpdateSnapshot(res.snapshot);
      setTicketSubject('');
      setTicketBody('');
      onNotify(locale === 'ar' ? 'تم فتح تذكرة الدعم بنجاح (SLA: 24 ساعة)' : 'Support ticket opened (24h first-reply SLA)');
    }
  };

  const markAllRead = () => {
    onUpdateSnapshot({
      ...snapshot,
      notifications: snapshot.notifications.map((n) => (n.userId === studentId ? { ...n, isRead: true } : n)),
    });
    onNotify(locale === 'ar' ? 'تم تعليم جميع الإشعارات كمقروءة' : 'All notifications marked read');
  };

  return (
    <PortalLayout
      user={user}
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
      onSwitchDemoRole={onSwitchDemoRole}
      onGoPublicHome={onGoPublicHome}
      onLogout={onLogout}
      showStudentBottomNav
    >
      {tab === 'dashboard' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-extrabold text-[#153653]">
                {locale === 'ar' ? `أهلاً ${user.fullNameAr}` : `Welcome, ${user.fullName}`}
              </h1>
              <p className="text-sm text-[#64778A]">
                {pick(track.title)} — <LtrText className="font-mono-num font-semibold text-[#147F91]">{cohort.code}</LtrText>
              </p>
            </div>
            <StatusBadge tone="success" label={locale === 'ar' ? 'الحساب نشط (Active)' : 'Account Active'} />
          </div>

          {myOverdue && (
            <Alert tone="warning" title={locale === 'ar' ? 'تنبيه قسط متأخر (بدون تجميد)' : 'Overdue Installment Reminder (Account Active)'}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{t.student.overdueNonSuspend}</span>
                <Button variant="outline" size="sm" onClick={() => setTab('installments')}>
                  {t.student.installments}
                </Button>
              </div>
            </Alert>
          )}

          {/* Hero Next Action + Metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card tone="navy" className="lg:col-span-7 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#7AD6E3]">
                  {locale === 'ar' ? 'أهم إجراء قادم' : 'Next Primary Action'}
                </p>
                <h2 className="text-xl font-bold">
                  {nextSession ? pick(nextSession.title) : locale === 'ar' ? 'لا توجد حصص قادمة مجدولة' : 'No upcoming sessions'}
                </h2>
                {nextSession && (
                  <p className="text-sm text-white/80">
                    {formatCairoDate(nextSession.scheduledStartIso, true)} ({t.common.cairoTime})
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                <Button variant="primary" size="md" onClick={() => setTab('schedule')}>
                  {locale === 'ar' ? 'فتح الجدول والمواد' : 'Open Schedule & Materials'}
                </Button>
                {nextSession && (
                  <Button
                    variant="outlineInverse"
                    size="md"
                    onClick={() => downloadIcs(nextSession.id)}
                  >
                    <Download className="w-4 h-4" />
                    <span>{t.common.downloadIcs}</span>
                  </Button>
                )}
              </div>
            </Card>

            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              <Card padding="sm" className="flex flex-col justify-between">
                <p className="text-xs font-semibold text-[#64778A]">{locale === 'ar' ? 'نسبة الحضور المؤهّل' : 'Eligible Attendance'}</p>
                <p className="text-3xl font-extrabold text-[#153653] tabular-nums mt-2">
                  {attendanceStats.percentage === null ? '—' : `${attendanceStats.percentage}%`}
                </p>
                <p className="text-[11px] text-[#64778A] mt-1">
                  {attendanceStats.percentage === null
                    ? t.common.notMeasurable
                    : `${attendanceStats.heldSessions} ${locale === 'ar' ? 'حصص منعقدة' : 'held'} • ${attendanceStats.excusedSessions} ${locale === 'ar' ? 'عذر مقبول' : 'excused'}`}
                </p>
              </Card>
              <Card padding="sm" className="flex flex-col justify-between">
                <p className="text-xs font-semibold text-[#64778A]">{locale === 'ar' ? 'الدرجات المنشورة' : 'Published Avg'}</p>
                <p className="text-3xl font-extrabold text-[#153653] tabular-nums mt-2">{avgPublishedGrade}%</p>
                <p className="text-[11px] text-[#64778A] mt-1">
                  {visibleGrades.length} {locale === 'ar' ? 'درجة منشورة فقط' : 'published only'}
                </p>
              </Card>
              <Card padding="sm" className="col-span-2 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#64778A]">{locale === 'ar' ? 'أهلية الشهادة' : 'Certificate Status'}</p>
                  <p className="font-bold text-[#153653] text-sm mt-0.5">
                    {eligibility.academicEligible
                      ? locale === 'ar' ? 'مستوفٍ أكاديمياً (بانتظار الاعتماد)' : 'Academically eligible (pending lead)'
                      : locale === 'ar' ? 'قيد الاستكمال' : 'In progress'}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setTab('certificate')}>
                  {t.student.certificate}
                </Button>
              </Card>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <h3 className="font-bold text-[#153653] mb-3">{locale === 'ar' ? 'أحدث الإعلانات' : 'Latest Announcements'}</h3>
              <div className="space-y-3">
                {snapshot.announcements.map((ann) => (
                  <div key={ann.id} className="p-3.5 rounded-[12px] bg-[#F8FAFC] border border-[#DCE5EE]">
                    <p className="font-bold text-sm text-[#153653]">{pick(ann.title)}</p>
                    <p className="text-xs text-[#4F6478] mt-1 leading-relaxed">{pick(ann.body)}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h3 className="font-bold text-[#153653] mb-3">{locale === 'ar' ? 'الواجبات الحالية' : 'Assignments'}</h3>
              <div className="space-y-2.5">
                {myAssignments.map((asg) => {
                  const pubGrade = visibleGrades.find((g) => g.assignmentId === asg.id);
                  return (
                    <div key={asg.id} className="p-3 rounded-[12px] border border-[#DCE5EE] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#153653] truncate">{pick(asg.title)}</p>
                        <p className="text-xs text-[#64778A]">{formatCairoDate(asg.dueAtIso, true)}</p>
                      </div>
                      {pubGrade ? (
                        <StatusBadge tone="success" label={`${pubGrade.score}/${pubGrade.maxScore}`} />
                      ) : (
                        <StatusBadge tone="neutral" label={locale === 'ar' ? 'قيد المراجعة / مفتوح' : 'Open / Under Review'} icon={false} />
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'schedule' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-extrabold text-[#153653]">{t.student.schedule}</h1>
            <StatusBadge tone="info" label={`${t.common.cairoTime} (Africa/Cairo)`} icon={false} />
          </div>
          <div className="space-y-3">
            {cohortSessions.map((ses) => (
              <Card key={ses.id} padding="sm" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono-num font-bold text-[#147F91]">W{ses.weekNumber} • #{ses.sessionNumber}</span>
                    <StatusBadge
                      tone={ses.status === 'held' ? 'success' : ses.status === 'cancelled' ? 'danger' : 'info'}
                      label={ses.status.toUpperCase()}
                    />
                  </div>
                  <h2 className="font-bold text-[#153653]">{pick(ses.title)}</h2>
                  <p className="text-xs text-[#64778A]">
                    {formatCairoDate(ses.scheduledStartIso, true)} • {ses.durationMin} min
                  </p>
                  {ses.materials.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {ses.materials.map((m) => (
                        <span key={m.id} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-[#F1F5FA] border border-[#DCE5EE] text-[#18344E]">
                          <BookOpen className="w-3 h-3 text-[#147F91]" />
                          {pick(m.title)} ({m.sizeLabel})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => downloadIcs(ses.id)}>
                    <Download className="w-4 h-4" />
                    <span>.ics</span>
                  </Button>
                  {ses.recordingUrl && (
                    <Button variant="secondary" size="sm" onClick={() => onNotify(locale === 'ar' ? 'في الإنتاج: رابط تسجيل خاص مؤقت (5 دقائق)' : 'In prod: short-lived private signed recording URL', 'info')}>
                      {locale === 'ar' ? 'التسجيل (خاص)' : 'Recording'}
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.student.attendance}</h1>
          <Alert tone="info">
            {locale === 'ar'
              ? 'الصيغة المؤقتة (v4.0): الحضور يُحسب من الحصص المنعقدة فقط (held) مطروحاً منها الأعذار المقبولة. الحصص الملغاة لا تدخل في الحساب. وزن التأخير (OD-BIZ-02) قرار مفتوح.'
              : 'Interim v4.0 formula: held sessions minus approved excused sessions. Cancelled sessions excluded. Late-weight policy (OD-BIZ-02) remains OPEN.'}
          </Alert>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card padding="sm"><p className="text-xs text-[#64778A]">{locale === 'ar' ? 'النسبة الحالية' : 'Percentage'}</p><p className="text-3xl font-extrabold text-[#16835D] tabular-nums mt-1">{attendanceStats.percentage === null ? t.common.notMeasurable : `${attendanceStats.percentage}%`}</p></Card>
            <Card padding="sm"><p className="text-xs text-[#64778A]">{locale === 'ar' ? 'حضور / تأخير' : 'Present / Late'}</p><p className="text-3xl font-extrabold text-[#153653] tabular-nums mt-1">{attendanceStats.presentCount} / {attendanceStats.lateCount}</p></Card>
            <Card padding="sm"><p className="text-xs text-[#64778A]">{locale === 'ar' ? 'أعذار مقبولة' : 'Approved Excused'}</p><p className="text-3xl font-extrabold text-[#147F91] tabular-nums mt-1">{attendanceStats.excusedSessions}</p></Card>
            <Card padding="sm"><p className="text-xs text-[#64778A]">{locale === 'ar' ? 'غياب' : 'Absent'}</p><p className="text-3xl font-extrabold text-[#B93838] tabular-nums mt-1">{attendanceStats.absentCount}</p></Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-7 overflow-x-auto p-0">
              <table className="w-full text-sm text-start">
                <thead className="bg-[#F8FAFC] border-b border-[#DCE5EE]">
                  <tr>
                    <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'الحصة' : 'Session'}</th>
                    <th className="p-3.5 text-start font-bold">{t.common.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5EE]">
                  {cohortSessions.filter((s) => s.status !== 'scheduled').map((ses) => {
                    const rec = myAttendanceRecords.find((a) => a.sessionId === ses.id);
                    return (
                      <tr key={ses.id}>
                        <td className="p-3.5">
                          <p className="font-semibold text-[#153653]">{pick(ses.title)}</p>
                          <p className="text-xs text-[#64778A]">{formatCairoDate(ses.scheduledStartIso)}</p>
                        </td>
                        <td className="p-3.5">
                          {ses.status === 'cancelled' ? (
                            <StatusBadge tone="neutral" label={locale === 'ar' ? 'ملغاة (مستبعدة)' : 'Cancelled (excl.)'} icon={false} />
                          ) : rec ? (
                            <StatusBadge
                              tone={rec.status === 'present' ? 'success' : rec.status === 'late' ? 'warning' : rec.status === 'excused' ? 'teal' : 'danger'}
                              label={rec.status}
                            />
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>

            <Card className="lg:col-span-5 space-y-4">
              <h2 className="font-bold text-[#153653]">{locale === 'ar' ? 'تقديم طلب عذر (مراجعة خلال 48 ساعة)' : 'Submit Excuse Request (48h SLA)'}</h2>
              <form onSubmit={handleExcuseSubmit} className="space-y-3">
                <select
                  value={excuseSessionId}
                  onChange={(e) => setExcuseSessionId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-[8px] border border-[#C8D4DF] text-sm bg-white"
                >
                  {cohortSessions.filter((s) => s.status === 'held').map((s) => (
                    <option key={s.id} value={s.id}>{pick(s.title)}</option>
                  ))}
                </select>
                <textarea
                  rows={3}
                  value={excuseReason}
                  onChange={(e) => setExcuseReason(e.target.value)}
                  placeholder={locale === 'ar' ? 'اكتب سبب العذر بوضوح...' : 'Explain the reason for your absence...'}
                  className="w-full p-3 rounded-[8px] border border-[#C8D4DF] text-sm bg-white"
                  required
                />
                <Button type="submit" variant="primary" size="md" className="w-full">
                  {t.common.submit}
                </Button>
              </form>
              {myExcuses.length > 0 && (
                <div className="pt-3 border-t border-[#DCE5EE] space-y-2">
                  {myExcuses.map((ex) => (
                    <div key={ex.id} className="p-2.5 rounded-[8px] bg-[#F8FAFC] border border-[#DCE5EE] text-xs flex items-center justify-between gap-2">
                      <span className="truncate">{ex.reason}</span>
                      <StatusBadge tone={ex.status === 'approved' ? 'success' : ex.status === 'rejected' ? 'danger' : 'warning'} label={ex.status} />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {tab === 'assignments' && (
        <div className="space-y-5">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.student.assignments}</h1>
          <Alert tone="info">{t.student.draftHiddenNote}</Alert>
          <div className="space-y-4">
            {myAssignments.map((asg) => {
              const pubGrade = visibleGrades.find((g) => g.assignmentId === asg.id);
              const mySub = snapshot.submissions.find((s) => s.assignmentId === asg.id && s.studentId === studentId);
              return (
                <Card key={asg.id} className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono-num text-[#147F91] font-bold">W{asg.weekNumber}</p>
                      <h2 className="font-bold text-lg text-[#153653]">{pick(asg.title)}</h2>
                      <p className="text-sm text-[#4F6478] mt-1">{pick(asg.description)}</p>
                    </div>
                    {pubGrade ? (
                      <StatusBadge tone="success" label={`${pubGrade.score}/${pubGrade.maxScore} (${locale === 'ar' ? 'منشورة' : 'Published'})`} />
                    ) : mySub ? (
                      <StatusBadge tone="info" label={locale === 'ar' ? 'تم التسليم — قيد المراجعة' : 'Submitted — Pending Publish'} />
                    ) : (
                      <StatusBadge tone="warning" label={locale === 'ar' ? 'بانتظار التسليم' : 'Pending'} />
                    )}
                  </div>
                  {pubGrade && (
                    <div className="p-3 rounded-[10px] bg-[#E7F5EF] border border-[#16835D]/20 text-sm text-[#0F5139]">
                      <strong>{locale === 'ar' ? 'ملاحظات المدرب:' : 'Instructor Feedback:'}</strong> {pubGrade.feedback}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 text-xs text-[#64778A]">
                    <span>{locale === 'ar' ? 'الموعد النهائي:' : 'Due:'} {formatCairoDate(asg.dueAtIso, true)}</span>
                    {mySub && <span>• {mySub.versions.length} {locale === 'ar' ? 'نسخ محفوظة' : 'version(s)'}</span>}
                  </div>
                </Card>
              );
            })}
          </div>

          {myProject && (
            <Card className="border-[#147F91]/40 space-y-3">
              <h2 className="font-bold text-lg text-[#153653]">{locale === 'ar' ? 'مشروع التخرج (5 مراحل)' : 'Final Capstone Project'}</h2>
              <p className="text-sm font-semibold text-[#18344E]">{pick(myProject.title)}</p>
              <ProgressBar value={myProject.stage === 'approved' ? 100 : 72} label="Capstone progress" />
              <p className="text-xs text-[#64778A]">
                {locale === 'ar' ? 'موعد المناقشة:' : 'Defense date:'} {myProject.defenseDateIso ? formatCairoDate(myProject.defenseDateIso, true) : '—'}
              </p>
            </Card>
          )}
        </div>
      )}

      {tab === 'questions' && (
        <div className="space-y-5">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.student.questions}</h1>
          <Card>
            <form onSubmit={handleQuestionSubmit} className="space-y-3">
              <input
                type="text"
                value={questionTitle}
                onChange={(e) => setQuestionTitle(e.target.value)}
                placeholder={locale === 'ar' ? 'عنوان سؤالك...' : 'Your question title...'}
                className="w-full min-h-[42px] px-3.5 rounded-[8px] border border-[#C8D4DF] text-sm"
                required
              />
              <textarea
                rows={2}
                value={questionBody}
                onChange={(e) => setQuestionBody(e.target.value)}
                placeholder={locale === 'ar' ? 'اشرح التفاصيل (لا تشارك كلمات مرور أو بيانات شخصية)...' : 'Add details (never share passwords or personal data)...'}
                className="w-full p-3 rounded-[8px] border border-[#C8D4DF] text-sm"
                required
              />
              <Button type="submit" variant="primary" size="sm">{locale === 'ar' ? 'نشر السؤال' : 'Post Question'}</Button>
            </form>
          </Card>
          <div className="space-y-3">
            {visibleQuestions.map((q) => (
              <Card key={q.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-[#153653] flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-[#147F91] shrink-0" />
                    <span>{q.title}</span>
                  </h2>
                  <StatusBadge tone={q.status === 'resolved' ? 'success' : 'info'} label={q.status} />
                </div>
                <p className="text-sm text-[#4F6478]">{q.body}</p>
                {q.answers.map((ans) => (
                  <div key={ans.id} className="p-3 rounded-[10px] bg-[#E6F4F6] border border-[#147F91]/25 text-sm space-y-1">
                    {ans.isOfficialAnswer && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#116978]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {locale === 'ar' ? 'جواب رسمي من المدرب' : 'Official Instructor Answer'}
                      </span>
                    )}
                    <p className="text-[#18344E]">{ans.body}</p>
                  </div>
                ))}
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            <h1 className="text-2xl font-extrabold text-[#153653]">{t.student.support}</h1>
            {myTickets.length === 0 ? (
              <EmptyState title={t.common.emptyTitle} />
            ) : (
              myTickets.map((tk) => (
                <Card key={tk.id} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-num text-xs font-bold text-[#147F91]">{tk.ticketCode}</span>
                      <h2 className="font-bold text-[#153653]">{tk.subject}</h2>
                    </div>
                    <StatusBadge tone={tk.status === 'resolved' ? 'success' : 'warning'} label={tk.status} />
                  </div>
                  <div className="space-y-2 border-t border-[#DCE5EE] pt-3">
                    {/* Students NEVER see internal staff notes */}
                    {tk.messages.filter((m) => !m.isInternalNote).map((m) => (
                      <div key={m.id} className={`p-3 rounded-[10px] text-sm ${m.authorRole === 'student' ? 'bg-[#F8FAFC] border border-[#DCE5EE]' : 'bg-[#EAF2FC] border border-[#2463A6]/20'}`}>
                        <p className="text-[11px] font-bold text-[#64778A] mb-0.5">{t.roles[m.authorRole]}</p>
                        <p>{m.body}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              ))
            )}
          </div>
          <Card className="lg:col-span-5 h-fit space-y-3">
            <h2 className="font-bold text-[#153653]">{locale === 'ar' ? 'فتح تذكرة جديدة' : 'Open New Ticket'}</h2>
            <form onSubmit={handleTicketSubmit} className="space-y-3">
              <select
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value as typeof ticketCategory)}
                className="w-full min-h-[42px] px-3 rounded-[8px] border border-[#C8D4DF] text-sm bg-white"
              >
                <option value="technical">{locale === 'ar' ? 'تقني' : 'Technical'}</option>
                <option value="academic">{locale === 'ar' ? 'أكاديمي' : 'Academic'}</option>
                <option value="billing">{locale === 'ar' ? 'مدفوعات وأقساط' : 'Billing'}</option>
                <option value="complaint">{locale === 'ar' ? 'شكوى (تُصعّد للقائد)' : 'Complaint (escalates)'}</option>
              </select>
              <input
                type="text"
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder={locale === 'ar' ? 'الموضوع' : 'Subject'}
                className="w-full min-h-[42px] px-3 rounded-[8px] border border-[#C8D4DF] text-sm"
                required
              />
              <textarea
                rows={3}
                value={ticketBody}
                onChange={(e) => setTicketBody(e.target.value)}
                placeholder={locale === 'ar' ? 'اشرح المشكلة...' : 'Describe your issue...'}
                className="w-full p-3 rounded-[8px] border border-[#C8D4DF] text-sm"
                required
              />
              <Button type="submit" variant="primary" size="md" className="w-full">{t.common.submit}</Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'installments' && (
        <div className="space-y-5">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.student.installments}</h1>
          <Alert tone="success" title={locale === 'ar' ? 'ضمان عدم التجميد التلقائي (REQ-BIZ-03)' : 'Non-Suspension Guarantee (REQ-BIZ-03)'}>
            {t.student.overdueNonSuspend}
          </Alert>
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#F8FAFC] border-b border-[#DCE5EE]">
                <tr>
                  <th className="p-3.5 text-start font-bold">#</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'الوصف (قيم تجريبية)' : 'Label (Demo Placeholder)'}</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'المستحق' : 'Due Date'}</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'المتبقي' : 'Balance'}</th>
                  <th className="p-3.5 text-start font-bold">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5EE]">
                {myInstallments.map((inst) => {
                  const bal = getInstallmentBalanceMinor(inst, snapshot.paymentAllocations);
                  return (
                    <tr key={inst.id}>
                      <td className="p-3.5 font-mono-num">{inst.sequenceNo}</td>
                      <td className="p-3.5 font-semibold text-[#153653]">{pick(inst.label)}</td>
                      <td className="p-3.5 font-mono-num">{inst.dueDate}</td>
                      <td className="p-3.5 font-mono-num font-bold"><LtrText>{formatMinorCurrency(bal, 'EGP', locale)}</LtrText></td>
                      <td className="p-3.5">
                        <StatusBadge
                          tone={inst.status === 'paid' ? 'success' : inst.status === 'overdue' ? 'danger' : inst.status === 'partially_paid' ? 'warning' : 'neutral'}
                          label={inst.status}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          <Card>
            <h2 className="font-bold text-[#153653] mb-3">{locale === 'ar' ? 'الإيصالات الصادرة' : 'Issued Receipts'}</h2>
            {myReceipts.length === 0 ? (
              <EmptyState title={t.common.emptyTitle} />
            ) : (
              <div className="space-y-2">
                {myReceipts.map((r) => (
                  <div key={r.id} className="p-3 rounded-[10px] bg-[#F8FAFC] border border-[#DCE5EE] flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-mono-num font-bold text-[#153653]">{r.receiptNumber}</span>
                    <span className="font-mono-num"><LtrText>{formatMinorCurrency(r.amountMinor, r.currency, locale)}</LtrText></span>
                    <span className="text-xs text-[#64778A]">{formatCairoDate(r.issuedAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'certificate' && (
        <div className="space-y-5">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.student.certificate}</h1>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-5 space-y-3">
              <h2 className="font-bold text-[#153653]">{locale === 'ar' ? 'قائمة الأهلية المستقلة' : 'Eligibility Checklist'}</h2>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between items-center">
                  <span>{locale === 'ar' ? 'الحضور ≥ 80%' : 'Attendance ≥ 80%'}</span>
                  <StatusBadge tone={eligibility.attendancePassed ? 'success' : 'warning'} label={eligibility.attendancePercent === null ? t.common.notMeasurable : `${eligibility.attendancePercent}%`} />
                </div>
                <div className="flex justify-between items-center">
                  <span>{locale === 'ar' ? 'المجموع الكلي ≥ 70%' : 'Total Score ≥ 70%'}</span>
                  <StatusBadge tone={eligibility.gradePassed ? 'success' : 'warning'} label={`${eligibility.totalGradePercent}%`} />
                </div>
                <div className="flex justify-between items-center">
                  <span>{locale === 'ar' ? 'المشروع النهائي ≥ 60%' : 'Capstone ≥ 60%'}</span>
                  <StatusBadge tone={eligibility.projectPassed ? 'success' : 'warning'} label={`${eligibility.finalProjectScore}%`} />
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-[#DCE5EE]">
                  <span>{locale === 'ar' ? 'التخليص المالي (OD-BIZ-04)' : 'Financial Clearance (OD-BIZ-04)'}</span>
                  <StatusBadge tone={eligibility.financialCleared ? 'success' : 'info'} label={eligibility.financialCleared ? t.common.yes : locale === 'ar' ? 'مراجعة يدوية' : 'Manual Check'} />
                </div>
              </div>
            </Card>
            <Card tone="subtle" className="lg:col-span-7 border-[#153653]/25 space-y-4">
              <div className="border-2 border-[#153653] bg-white rounded-[12px] p-6 text-center space-y-2">
                <p className="text-xs font-bold tracking-widest text-[#147F91]">AUJ EDUCATIONAL PLATFORM • أوج</p>
                <p className="text-sm text-[#64778A]">{locale === 'ar' ? 'معاينة شهادة إتمام مسار' : 'Certificate of Completion Preview'}</p>
                <p className="text-2xl font-extrabold text-[#153653] pt-2">{locale === 'ar' ? user.fullNameAr : user.fullName}</p>
                <p className="text-base font-bold text-[#147F91]">{pick(track.title)} — {track.totalHours} {t.common.hours}</p>
                <p className="text-xs font-mono-num text-[#64778A] pt-2">{myCert?.certNumber ?? 'PENDING-APPROVAL'}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge tone={myCert?.status === 'issued' ? 'success' : 'warning'} label={myCert?.status ?? 'pending_approval'} />
                <Button variant="outline" size="sm" onClick={() => { navigator.clipboard?.writeText(myCert?.certNumber ?? ''); onNotify(t.common.copied); }}>
                  <Copy className="w-4 h-4" />
                  <span>{t.common.copyLink}</span>
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-2xl font-extrabold text-[#153653]">{t.student.notifications}</h1>
            <Button variant="outline" size="sm" onClick={markAllRead}>{t.common.markAllRead}</Button>
          </div>
          <div className="space-y-2.5">
            {myNotifications.map((n) => (
              <Card key={n.id} padding="sm" className={!n.isRead ? 'border-s-4 border-s-[#147F91]' : ''}>
                <p className="font-bold text-sm text-[#153653]">{pick(n.title)}</p>
                <p className="text-xs text-[#4F6478] mt-1">{pick(n.body)}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="space-y-5 max-w-2xl">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.student.settings}</h1>
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-[#153653]">{locale === 'ar' ? 'لغة الواجهة' : 'Interface Language'}</p>
                <p className="text-xs text-[#64778A]">{locale === 'ar' ? 'العربية (RTL) / الإنجليزية (LTR)' : 'Arabic (RTL) / English (LTR)'}</p>
              </div>
              <Button variant="outline" size="sm" onClick={toggleLocale}>{t.nav.switchLang}</Button>
            </div>
            <div className="pt-3 border-t border-[#DCE5EE] flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-[#153653] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#147F91]" />
                  <span>{locale === 'ar' ? 'طلب تصدير بياناتي (DSR)' : 'Request Data Export (DSR)'}</span>
                </p>
                <p className="text-xs text-[#64778A]">{locale === 'ar' ? 'وفق مسودة قانون 151/2020 (هدف 6 أيام عمل رهن مراجعة المستشار)' : 'Per PDPL 151/2020 draft (target 6 working days)'}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => onNotify(locale === 'ar' ? 'تم تسجيل طلب تصدير البيانات (تجريبي)' : 'Demo DSR export request logged')}>
                {locale === 'ar' ? 'طلب تصدير' : 'Request'}
              </Button>
            </div>
            <div className="pt-3 border-t border-[#DCE5EE] flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-[#B93838]">{locale === 'ar' ? 'إنهاء جميع الجلسات' : 'Log out all devices'}</p>
                <p className="text-xs text-[#64778A]">{locale === 'ar' ? 'يُلغي الجلسة فوراً في الخادم' : 'Revokes active server sessions immediately'}</p>
              </div>
              <Button variant="danger" size="sm" onClick={() => setConfirmLogoutAll(true)}>
                {locale === 'ar' ? 'خروج من الكل' : 'Log out all'}
              </Button>
            </div>
          </Card>
          <ConfirmDialog
            open={confirmLogoutAll}
            title={locale === 'ar' ? 'تأكيد تسجيل الخروج من جميع الأجهزة' : 'Confirm Logout From All Devices'}
            description={locale === 'ar' ? 'سيتم إنهاء جميع الجلسات النشطة فوراً.' : 'All active sessions will be terminated immediately.'}
            confirmLabel={t.common.confirm}
            cancelLabel={t.common.cancel}
            tone="danger"
            onCancel={() => setConfirmLogoutAll(false)}
            onConfirm={() => { setConfirmLogoutAll(false); onLogout(); }}
          />
        </div>
      )}
    </PortalLayout>
  );
}
