import { useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileCheck2,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  MessageSquare,
  ScrollText,
  Settings,
  ShieldCheck,
  Target,
  UserPlus,
  Users,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  calculateFinalProjectScore,
  canApproveRefund,
  formatMinorCurrency,
  hasPermission,
} from '../../domain/rules';
import { aujDemoService } from '../../services/auj-service';
import type { AttendanceStatus, PlatformSnapshot, UserAccount } from '../../types/domain';
import { PortalLayout, type NavItem } from '../layouts/PortalLayout';
import { Alert, Button, Card, ConfirmDialog, EmptyState, LtrText, ProgressBar, StatusBadge } from '../ui/primitives';

interface StaffPortalProps {
  snapshot: PlatformSnapshot;
  user: UserAccount;
  onUpdateSnapshot: (next: PlatformSnapshot) => void;
  onNotify: (msg: string, tone?: 'success' | 'danger' | 'info') => void;
  onSwitchDemoRole: (role: UserAccount['role']) => void;
  onGoPublicHome: () => void;
  onLogout: () => void;
}

export function StaffPortal({
  snapshot,
  user,
  onUpdateSnapshot,
  onNotify,
  onSwitchDemoRole,
  onGoPublicHome,
  onLogout,
}: StaffPortalProps) {
  const { t, locale, pick, formatCairoDate } = useI18n();

  const navItems: NavItem[] = [
    { id: 'dashboard', label: t.admin.dashboard, icon: <LayoutDashboard className="w-4 h-4" /> },
    ...(hasPermission(user.role, 'students:read')
      ? [{ id: 'students', label: t.admin.students, icon: <Users className="w-4 h-4" /> }]
      : []),
    ...(hasPermission(user.role, 'cohorts:read')
      ? [{ id: 'cohorts', label: t.admin.cohorts, icon: <Layers className="w-4 h-4" /> }]
      : []),
    ...(hasPermission(user.role, 'attendance:read')
      ? [{ id: 'attendance', label: t.admin.attendance, icon: <CheckCircle2 className="w-4 h-4" />, badge: snapshot.excuseRequests.filter((e) => e.status === 'pending').length }]
      : []),
    ...(hasPermission(user.role, 'grades:draft')
      ? [{ id: 'grading', label: t.admin.grading, icon: <ClipboardList className="w-4 h-4" /> }]
      : []),
    ...(hasPermission(user.role, 'projects:evaluate')
      ? [{ id: 'capstones', label: t.admin.capstones, icon: <Award className="w-4 h-4" /> }]
      : []),
    ...(hasPermission(user.role, 'tickets:read')
      ? [{ id: 'tickets', label: t.admin.tickets, icon: <LifeBuoy className="w-4 h-4" />, badge: snapshot.tickets.filter((tk) => tk.status === 'open').length }]
      : []),
    ...(hasPermission(user.role, 'questions:read')
      ? [{ id: 'questions', label: t.admin.questions, icon: <MessageSquare className="w-4 h-4" /> }]
      : []),
    ...(hasPermission(user.role, 'finance:read')
      ? [{ id: 'finance', label: t.admin.finance, icon: <CreditCard className="w-4 h-4" />, badge: snapshot.payments.filter((p) => p.status === 'submitted').length }]
      : []),
    ...(hasPermission(user.role, 'certificates:read')
      ? [{ id: 'certificates', label: t.admin.certificates, icon: <FileCheck2 className="w-4 h-4" /> }]
      : []),
    ...(hasPermission(user.role, 'leads:read')
      ? [{ id: 'leads', label: t.admin.leads, icon: <Target className="w-4 h-4" /> }]
      : []),
    { id: 'reports', label: t.admin.reports, icon: <BarChart3 className="w-4 h-4" /> },
    ...(hasPermission(user.role, 'audit:read')
      ? [{ id: 'audit', label: t.admin.auditLog, icon: <ScrollText className="w-4 h-4" /> }]
      : []),
    ...(hasPermission(user.role, 'system:monitor')
      ? [{ id: 'monitoring', label: t.admin.monitoring, icon: <Activity className="w-4 h-4" /> }]
      : []),
    ...(hasPermission(user.role, 'settings:manage')
      ? [{ id: 'settings', label: t.admin.settings, icon: <Settings className="w-4 h-4" /> }]
      : []),
  ];

  const [tab, setTab] = useState(navItems[0]?.id ?? 'dashboard');
  const effectiveTab = navItems.some((i) => i.id === tab) ? tab : navItems[0]?.id ?? 'dashboard';

  // Local interactive states
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteCohort, setInviteCohort] = useState(snapshot.cohorts[0]?.id ?? '');
  const [confirmAction, setConfirmAction] = useState<{ title: string; desc: string; tone?: 'primary' | 'danger'; onConfirm: () => void } | null>(null);
  const [monitorTab, setMonitorTab] = useState<'health' | 'perf' | 'jobs' | 'sec' | 'backups' | 'alerts'>('health');
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [replyInternal, setReplyInternal] = useState<Record<string, boolean>>({});
  const [selectedRefundPaymentId, setSelectedRefundPaymentId] = useState('pay-1');
  const [refundAmountEgp, setRefundAmountEgp] = useState('500');
  const [refundReason, setRefundReason] = useState('');

  const students = snapshot.users.filter((u) => u.role === 'student');
  const pendingExcuses = snapshot.excuseRequests.filter((e) => e.status === 'pending');

  const handleInvite = (e: FormEvent) => {
    e.preventDefault();
    const res = aujDemoService.inviteStudent(snapshot, user, {
      fullName: inviteName,
      email: inviteEmail,
      cohortId: inviteCohort,
    });
    if (res.response.ok) {
      onUpdateSnapshot(res.snapshot);
      setInviteName('');
      setInviteEmail('');
      onNotify(locale === 'ar' ? 'تم إنشاء دعوة تفعيل صالحة 72 ساعة' : '72h activation invite issued');
    } else {
      onNotify(res.response.error.message, 'danger');
    }
  };

  const handleExcuseDecision = (excuseId: string, decision: 'approved' | 'rejected') => {
    const res = aujDemoService.reviewExcuse(snapshot, user, excuseId, decision, `Reviewed by ${user.role}`);
    if (res.response.ok) {
      onUpdateSnapshot(res.snapshot);
      onNotify(decision === 'approved' ? (locale === 'ar' ? 'تم قبول العذر وتحديث الحضور' : 'Excuse approved & attendance updated') : (locale === 'ar' ? 'تم رفض العذر' : 'Excuse rejected'));
    } else {
      onNotify(res.response.error.message, 'danger');
    }
  };

  const handleVerifyPayment = (paymentId: string) => {
    const res = aujDemoService.verifyManualPayment(snapshot, user, paymentId);
    if (res.response.ok) {
      onUpdateSnapshot(res.snapshot);
      onNotify(locale === 'ar' ? `تم التحقق وإصدار الإيصال ${res.response.data.receiptNumber}` : `Verified & issued receipt ${res.response.data.receiptNumber}`);
    } else {
      onNotify(res.response.error.message, 'danger');
    }
  };

  const handleRequestRefund = (e: FormEvent) => {
    e.preventDefault();
    const minor = Math.round(Number(refundAmountEgp) * 100);
    if (!Number.isFinite(minor) || minor <= 0 || !refundReason.trim()) return;
    const res = aujDemoService.requestRefund(snapshot, user, selectedRefundPaymentId, minor, refundReason);
    if (res.response.ok) {
      onUpdateSnapshot(res.snapshot);
      setRefundReason('');
      onNotify(locale === 'ar' ? 'تم رفع طلب الاسترداد (يتطلب موافقة شخص آخر)' : 'Refund requested — requires independent approver');
    } else {
      onNotify(res.response.error.message, 'danger');
    }
  };

  const handleApproveRefund = (refundId: string, decision: 'approved' | 'rejected') => {
    const res = aujDemoService.approveRefund(snapshot, user, refundId, decision);
    if (res.response.ok) {
      onUpdateSnapshot(res.snapshot);
      onNotify(locale === 'ar' ? `تم تحديث حالة الاسترداد إلى ${res.response.data.status}` : `Refund status updated: ${res.response.data.status}`);
    } else {
      onNotify(res.response.error.message, 'danger');
    }
  };

  return (
    <PortalLayout
      user={user}
      navItems={navItems}
      activeTab={effectiveTab}
      onSelectTab={setTab}
      onSwitchDemoRole={onSwitchDemoRole}
      onGoPublicHome={onGoPublicHome}
      onLogout={onLogout}
    >
      {effectiveTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-extrabold text-[#153653]">
                {t.admin.dashboard} — {t.roles[user.role]}
              </h1>
              <p className="text-sm text-[#64778A]">
                {locale === 'ar'
                  ? 'القائمة الجانبية والإجراءات مقيّدة حسب صلاحيات الدور الحالي (Appendix D / v4.0).'
                  : 'Sidebar modules and actions strictly reflect your active role boundaries (Appendix D / v4.0).'}
              </p>
            </div>
            <StatusBadge tone="info" label={t.common.demoBadge} />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card padding="sm">
              <p className="text-xs font-semibold text-[#64778A]">{locale === 'ar' ? 'المسجلون (تجريبي)' : 'Registered (Demo)'}</p>
              <p className="text-3xl font-extrabold text-[#153653] tabular-nums mt-1">{snapshot.homepageCounter.totalRegistered}</p>
            </Card>
            <Card padding="sm">
              <p className="text-xs font-semibold text-[#64778A]">{locale === 'ar' ? 'قائمة الانتظار' : 'Waitlist Leads'}</p>
              <p className="text-3xl font-extrabold text-[#147F91] tabular-nums mt-1">{snapshot.waitlistLeads.length}</p>
            </Card>
            <Card padding="sm">
              <p className="text-xs font-semibold text-[#64778A]">{locale === 'ar' ? 'تذاكر مفتوحة' : 'Open Tickets'}</p>
              <p className="text-3xl font-extrabold text-[#A96A12] tabular-nums mt-1">{snapshot.tickets.filter((tk) => tk.status === 'open').length}</p>
            </Card>
            <Card padding="sm">
              <p className="text-xs font-semibold text-[#64778A]">{locale === 'ar' ? 'أعذار بانتظار المراجعة' : 'Pending Excuses'}</p>
              <p className="text-3xl font-extrabold text-[#153653] tabular-nums mt-1">{pendingExcuses.length}</p>
            </Card>
          </div>

          <Alert tone="info" title={locale === 'ar' ? 'اختبر فصل الصلاحيات (Separation of Duties)' : 'Test Role & Separation-of-Duties Guardrails'}>
            {user.role === 'ta'
              ? locale === 'ar'
                ? 'أنت الآن بصلاحية مساعد تدريس (TA): لا يمكنك اعتماد الأعذار، ولا نشر الدرجات النهائية، ولا الوصول للمالية أو الشهادات.'
                : 'Active as TA: excused approval, final grade publishing, finance, and certificates are explicitly blocked.'
              : user.role === 'marketing'
              ? locale === 'ar'
                ? 'أنت الآن بصلاحية التسويق: يمكنك رؤية قائمة الانتظار وتحليلات UTM فقط بدون بيانات الطلاب أو الدرجات أو المدفوعات.'
                : 'Active as Marketing: restricted strictly to waitlist leads and UTM reports.'
              : user.role === 'accountant'
              ? locale === 'ar'
                ? 'أنت الآن بصلاحية المحاسب: عرض مالي للقراءة فقط + اعتماد طلبات الاسترداد المرفوعة من العمليات.'
                : 'Active as Accountant: read-only financial ledger + dual-approval refund sign-off.'
              : locale === 'ar'
              ? 'استخدم محوّل الأدوار في الأعلى لمشاهدة تغيّر الصلاحيات فوراً بين الأدوار الثمانية.'
              : 'Use the role selector in the top bar to test RBAC boundaries across all 8 roles.'}
          </Alert>
        </div>
      )}

      {effectiveTab === 'students' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.students}</h1>
          {hasPermission(user.role, 'invite:create') && (
            <Card>
              <h2 className="font-bold text-[#153653] flex items-center gap-2 mb-3">
                <UserPlus className="w-4 h-4 text-[#147F91]" />
                <span>{locale === 'ar' ? 'إصدار دعوة طالب (صلاحية 72 ساعة — فحص سعة ذري)' : 'Invite Student (72h Token — Atomic Capacity Check)'}</span>
              </h2>
              <form onSubmit={handleInvite} className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder={locale === 'ar' ? 'اسم الطالب' : 'Student name'}
                  className="min-h-[42px] px-3 rounded-[8px] border border-[#C8D4DF] text-sm"
                  required
                />
                <input
                  type="email"
                  dir="ltr"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="min-h-[42px] px-3 rounded-[8px] border border-[#C8D4DF] text-sm"
                  required
                />
                <select
                  value={inviteCohort}
                  onChange={(e) => setInviteCohort(e.target.value)}
                  className="min-h-[42px] px-3 rounded-[8px] border border-[#C8D4DF] text-sm bg-white"
                >
                  {snapshot.cohorts.map((c) => (
                    <option key={c.id} value={c.id}>{c.code}</option>
                  ))}
                </select>
                <Button type="submit" variant="primary" size="sm">
                  {locale === 'ar' ? 'إرسال الدعوة' : 'Send Invite'}
                </Button>
              </form>
            </Card>
          )}

          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#F8FAFC] border-b border-[#DCE5EE]">
                <tr>
                  <th className="p-3.5 text-start font-bold">ID</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'الاسم' : 'Name'}</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'البريد' : 'Email'}</th>
                  <th className="p-3.5 text-start font-bold">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5EE]">
                {students.map((st) => (
                  <tr key={st.id}>
                    <td className="p-3.5 font-mono-num text-xs font-bold">{st.userCode}</td>
                    <td className="p-3.5 font-semibold text-[#153653]">{locale === 'ar' ? st.fullNameAr : st.fullName}</td>
                    <td className="p-3.5 font-mono-num text-xs text-[#64778A]"><LtrText>{st.email}</LtrText></td>
                    <td className="p-3.5">
                      <StatusBadge tone={st.accountStatus === 'active' ? 'success' : st.accountStatus === 'invited' ? 'info' : 'danger'} label={st.accountStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {effectiveTab === 'cohorts' && (
        <div className="space-y-4">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.cohorts}</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {snapshot.cohorts.map((coh) => {
              const track = snapshot.tracks.find((tr) => tr.id === coh.trackId);
              const enrolledCount = snapshot.enrollments.filter((e) => e.cohortId === coh.id && (e.status === 'active' || e.status === 'paused' || e.status === 'pending_activation')).length;
              return (
                <Card key={coh.id} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num font-extrabold text-[#153653]">{coh.code}</span>
                    <StatusBadge tone={coh.status === 'running' ? 'success' : coh.status === 'registration' ? 'info' : 'neutral'} label={coh.status} />
                  </div>
                  <p className="font-bold text-[#153653]">{track ? pick(track.title) : coh.trackId}</p>
                  <p className="text-xs text-[#64778A]">{pick(coh.scheduleSummary)}</p>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{locale === 'ar' ? 'المقاعد المشغولة' : 'Seats occupied'}</span>
                      <span className="tabular-nums">{enrolledCount} / {coh.capacity}</span>
                    </div>
                    <ProgressBar value={(enrolledCount / coh.capacity) * 100} />
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {effectiveTab === 'attendance' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.attendance}</h1>
            <StatusBadge tone="teal" label={locale === 'ar' ? 'رمز تسجيل الحضور الذاتي: 4821' : 'Self Check-In Code: 4821'} icon={false} />
          </div>

          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#F8FAFC] border-b border-[#DCE5EE]">
                <tr>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'الطالب' : 'Student'}</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'حالة الحصة الأخيرة (ses-6)' : 'Latest Session (ses-6)'}</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'تحديث سريع' : 'Quick Mark'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5EE]">
                {students.slice(0, 3).map((st) => {
                  const rec = snapshot.attendanceRecords.find((a) => a.sessionId === 'ses-6' && a.studentId === st.id);
                  return (
                    <tr key={st.id}>
                      <td className="p-3.5 font-semibold text-[#153653]">{locale === 'ar' ? st.fullNameAr : st.fullName}</td>
                      <td className="p-3.5"><StatusBadge tone={rec?.status === 'present' ? 'success' : rec?.status === 'late' ? 'warning' : rec?.status === 'excused' ? 'teal' : 'danger'} label={rec?.status ?? 'absent'} /></td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {(['present', 'late', 'absent'] as AttendanceStatus[]).map((stVal) => (
                            <Button
                              key={stVal}
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const res = aujDemoService.updateAttendance(snapshot, user, 'ses-6', st.id, stVal, 'Roll call matrix');
                                if (res.response.ok) {
                                  onUpdateSnapshot(res.snapshot);
                                  onNotify(`${st.userCode} → ${stVal}`);
                                }
                              }}
                            >
                              {stVal}
                            </Button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-bold text-[#153653]">{locale === 'ar' ? 'طابور مراجعة الأعذار (48 ساعة)' : 'Excuse Review Queue (48h SLA)'}</h2>
            {!hasPermission(user.role, 'excuses:review') && (
              <Alert tone="warning">
                {locale === 'ar'
                  ? 'مساعد التدريس (TA) أو دورك الحالي غير مصرح له باعتماد أو رفض الأعذار (v4.0).'
                  : 'Your current role (e.g., TA / Operations) is NOT authorized to approve or reject excuses (v4.0).'}
              </Alert>
            )}
            {pendingExcuses.length === 0 ? (
              <EmptyState title={locale === 'ar' ? 'لا توجد أعذار معلّقة' : 'No pending excuses'} />
            ) : (
              pendingExcuses.map((ex) => (
                <div key={ex.id} className="p-4 rounded-[12px] bg-[#F8FAFC] border border-[#DCE5EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm text-[#153653]">{ex.reason}</p>
                    <p className="text-xs text-[#64778A]">{ex.attachmentName} • SLA: {formatCairoDate(ex.slaDueAt, true)}</p>
                  </div>
                  {hasPermission(user.role, 'excuses:review') && (
                    <div className="flex gap-2 shrink-0">
                      <Button variant="secondary" size="sm" onClick={() => handleExcuseDecision(ex.id, 'approved')}>
                        {locale === 'ar' ? 'قبول العذر' : 'Approve'}
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => handleExcuseDecision(ex.id, 'rejected')}>
                        {locale === 'ar' ? 'رفض' : 'Reject'}
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      {effectiveTab === 'grading' && (
        <div className="space-y-5">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.grading}</h1>
          <Alert tone="info">
            {locale === 'ar'
              ? 'الدرجات ذات الحالة draft مخفية تماماً عن الطلاب (REQ-BIZ-02). مساعد التدريس يحفظ مسوّدة فقط ولا يملك صلاحية النشر النهائي.'
              : 'Draft grades are strictly stripped from student APIs (REQ-BIZ-02). TAs may save drafts only and cannot publish final grades.'}
          </Alert>
          <div className="space-y-3">
            {snapshot.grades.map((grd) => (
              <Card key={grd.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-mono-num text-xs font-bold text-[#147F91]">{grd.id}</span>
                    <StatusBadge tone={grd.status === 'published' ? 'success' : 'warning'} label={`${grd.status} (v${grd.version})`} />
                  </div>
                  <p className="font-bold text-[#153653]">{grd.score} / {grd.maxScore}</p>
                  <p className="text-sm text-[#4F6478]">{grd.feedback}</p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  {grd.status === 'draft' && hasPermission(user.role, 'grades:publish') && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        setConfirmAction({
                          title: locale === 'ar' ? 'تأكيد نشر الدرجة للطالب' : 'Confirm Publish Grade',
                          desc: locale === 'ar' ? 'ستصبح الدرجة والملاحظات مرئية للطالب فوراً ويُسجّل الحدث في سجل التعديلات.' : 'Grade and feedback will become visible to the student and logged in AuditLog.',
                          tone: 'primary',
                          onConfirm: () => {
                            const res = aujDemoService.saveGrade(snapshot, user, grd.id, grd.score, grd.feedback.replace('[مسوّدة داخلية للمدرب — غير ظاهرة للطالب] ', ''), 'published', 'Final review approved');
                            if (res.response.ok) {
                              onUpdateSnapshot(res.snapshot);
                              onNotify(locale === 'ar' ? 'تم نشر الدرجة بنجاح' : 'Grade published');
                            }
                          },
                        })
                      }
                    >
                      {locale === 'ar' ? 'نشر الدرجة النهائية' : 'Publish Final'}
                    </Button>
                  )}
                  {grd.status === 'draft' && !hasPermission(user.role, 'grades:publish') && (
                    <StatusBadge tone="neutral" label={locale === 'ar' ? 'مسوّدة فقط (مطلوب مدرب)' : 'Draft only (Instructor required)'} icon={false} />
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {effectiveTab === 'capstones' && (
        <div className="space-y-4">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.capstones}</h1>
          {snapshot.finalProjects.map((fp) => {
            const ev = fp.committeeEvaluations[0];
            const score = ev ? calculateFinalProjectScore(ev.scores) : 0;
            return (
              <Card key={fp.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-lg text-[#153653]">{pick(fp.title)}</h2>
                  <StatusBadge tone="teal" label={`${score} / 100`} />
                </div>
                <p className="text-xs text-[#64778A]">
                  {locale === 'ar'
                    ? 'الأوزان المعتمدة: صياغة المشكلة 25% • التنفيذ التقني 20% • التحليل 20% • التصميم 25% • المناقشة الفردية 10%'
                    : 'Rubric weights: Problem Framing 25% • Execution 20% • Analysis 20% • Design 25% • Oral Defense 10%'}
                </p>
                {ev && (
                  <p className="text-sm text-[#4F6478] bg-[#F8FAFC] p-3 rounded-[10px] border border-[#DCE5EE]">
                    {ev.comment}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {effectiveTab === 'tickets' && (
        <div className="space-y-4">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.tickets}</h1>
          {snapshot.tickets.map((tk) => (
            <Card key={tk.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono-num text-xs font-bold text-[#147F91]">{tk.ticketCode} • {tk.category}</span>
                  <h2 className="font-bold text-[#153653]">{tk.subject}</h2>
                </div>
                <StatusBadge tone={tk.status === 'resolved' ? 'success' : 'warning'} label={tk.status} />
              </div>
              <div className="space-y-2">
                {tk.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-[10px] text-sm ${
                      m.isInternalNote ? 'bg-[#FFF4DC] border border-[#A96A12]/25' : 'bg-[#F8FAFC] border border-[#DCE5EE]'
                    }`}
                  >
                    <p className="text-[11px] font-bold text-[#64778A]">
                      {t.roles[m.authorRole]} {m.isInternalNote && (locale === 'ar' ? '• ملاحظة داخلية' : '• Internal Note')}
                    </p>
                    <p>{m.body}</p>
                  </div>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <input
                  type="text"
                  value={replyText[tk.id] ?? ''}
                  onChange={(e) => setReplyText((prev) => ({ ...prev, [tk.id]: e.target.value }))}
                  placeholder={locale === 'ar' ? 'اكتب رداً أو ملاحظة داخلية...' : 'Write a reply or internal note...'}
                  className="flex-1 min-h-[40px] px-3 rounded-[8px] border border-[#C8D4DF] text-sm"
                />
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64778A] px-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(replyInternal[tk.id])}
                    onChange={(e) => setReplyInternal((prev) => ({ ...prev, [tk.id]: e.target.checked }))}
                    className="accent-[#147F91]"
                  />
                  {locale === 'ar' ? 'داخلية' : 'Internal'}
                </label>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const txt = replyText[tk.id]?.trim();
                    if (!txt) return;
                    const res = aujDemoService.replyTicket(snapshot, user, tk.id, txt, Boolean(replyInternal[tk.id]), 'in_progress');
                    if (res.response.ok) {
                      onUpdateSnapshot(res.snapshot);
                      setReplyText((prev) => ({ ...prev, [tk.id]: '' }));
                      onNotify(locale === 'ar' ? 'تمت إضافة الرد' : 'Reply added');
                    }
                  }}
                >
                  {t.common.submit}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {effectiveTab === 'questions' && (
        <div className="space-y-4">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.questions}</h1>
          {snapshot.questions.map((q) => (
            <Card key={q.id} tone={q.isHidden ? 'dangerSoft' : 'white'}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h2 className="font-bold text-[#153653]">{q.title}</h2>
                <div className="flex gap-1.5">
                  {q.isHidden && <StatusBadge tone="danger" label={locale === 'ar' ? 'مخفي — للفريق فقط' : 'Hidden (Staff Only)'} />}
                  <StatusBadge tone={q.status === 'resolved' ? 'success' : 'info'} label={q.status} />
                </div>
              </div>
              <p className="text-sm text-[#4F6478]">{q.body}</p>
            </Card>
          ))}
        </div>
      )}

      {effectiveTab === 'finance' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.finance}</h1>
          <Alert tone="warning" title={locale === 'ar' ? 'فصل المهام المالية + حساب عشري دقيق (piasters)' : 'Separation of Duties + Exact Minor-Unit Ledger'}>
            {locale === 'ar'
              ? 'جميع المبالغ أرقام تجريبية وليست أسعاراً معتمدة. مُقدم طلب الاسترداد (العمليات) لا يستطيع اعتماده بنفسه؛ يجب أن يعتمد المحاسب أو مدير النظام. المحاسب لا ينشئ ولا يؤكد مدفوعات.'
              : 'All amounts are synthetic placeholders (not approved tuition). Refund requester CANNOT self-approve; Accountant/Admin approves. Accountant cannot confirm payments directly.'}
          </Alert>

          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#F8FAFC] border-b border-[#DCE5EE]">
                <tr>
                  <th className="p-3.5 text-start font-bold">Ref</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'المبلغ (تجريبي)' : 'Amount (Demo)'}</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'الطريقة' : 'Method'}</th>
                  <th className="p-3.5 text-start font-bold">{t.common.status}</th>
                  <th className="p-3.5 text-start font-bold">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5EE]">
                {snapshot.payments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="p-3.5 font-mono-num text-xs font-bold">{pay.internalRef}</td>
                    <td className="p-3.5 font-mono-num font-bold"><LtrText>{formatMinorCurrency(pay.amountMinor, pay.currency, locale)}</LtrText></td>
                    <td className="p-3.5 text-xs">{pay.method}</td>
                    <td className="p-3.5"><StatusBadge tone={pay.status === 'confirmed' ? 'success' : 'warning'} label={pay.status} /></td>
                    <td className="p-3.5">
                      {pay.status === 'submitted' && hasPermission(user.role, 'payments:verify') ? (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            setConfirmAction({
                              title: locale === 'ar' ? 'تأكيد استلام الدفعة وإصدار إيصال' : 'Verify Manual Payment & Issue Receipt',
                              desc: locale === 'ar' ? `سيتم اعتماد ${pay.internalRef} وإصدار رقم إيصال متسلسل وتخصيص المبلغ.` : `Confirm ${pay.internalRef}, allocate to installment, and issue sequential receipt.`,
                              tone: 'primary',
                              onConfirm: () => handleVerifyPayment(pay.id),
                            })
                          }
                        >
                          {locale === 'ar' ? 'اعتماد وإصدار إيصال' : 'Verify & Receipt'}
                        </Button>
                      ) : (
                        <span className="text-xs text-[#64778A]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-7 space-y-3">
              <h2 className="font-bold text-[#153653]">{locale === 'ar' ? 'طلبات الاسترداد (موافقة مزدوجة إلزامية)' : 'Refund Requests (Dual Approval Required)'}</h2>
              {snapshot.refunds.map((ref) => {
                const guard = canApproveRefund(user, ref);
                return (
                  <div key={ref.id} className="p-3.5 rounded-[12px] bg-[#F8FAFC] border border-[#DCE5EE] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-num text-xs font-bold"><LtrText>{formatMinorCurrency(ref.amountMinor, ref.currency, locale)}</LtrText></span>
                      <StatusBadge tone={ref.status === 'succeeded' ? 'success' : ref.status === 'rejected' ? 'danger' : 'warning'} label={ref.status} />
                    </div>
                    <p className="text-xs text-[#4F6478]">{ref.reason}</p>
                    {ref.status === 'requested' && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {guard.allowed ? (
                          <div className="flex gap-2">
                            <Button variant="secondary" size="sm" onClick={() => handleApproveRefund(ref.id, 'approved')}>{locale === 'ar' ? 'اعتماد الاسترداد' : 'Approve Refund'}</Button>
                            <Button variant="danger" size="sm" onClick={() => handleApproveRefund(ref.id, 'rejected')}>{locale === 'ar' ? 'رفض' : 'Reject'}</Button>
                          </div>
                        ) : (
                          <span className="text-xs font-semibold text-[#B93838]">
                            {guard.reason === 'same_user'
                              ? locale === 'ar' ? 'ممنوع اعتماد طلبك الشخصي — مطلوب مراجع مستقل' : 'Blocked: cannot approve your own refund'
                              : locale === 'ar' ? 'مطلوب دور المحاسب أو مدير النظام للاعتماد' : 'Accountant or System Admin required'}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </Card>

            <Card className="lg:col-span-5 space-y-3 h-fit">
              <h2 className="font-bold text-[#153653]">{locale === 'ar' ? 'طلب استرداد جديد (العمليات)' : 'Request Refund (Ops/Admin)'}</h2>
              {hasPermission(user.role, 'refunds:request') ? (
                <form onSubmit={handleRequestRefund} className="space-y-3">
                  <select value={selectedRefundPaymentId} onChange={(e) => setSelectedRefundPaymentId(e.target.value)} className="w-full min-h-[40px] px-3 rounded-[8px] border border-[#C8D4DF] text-sm bg-white">
                    {snapshot.payments.filter((p) => p.status === 'confirmed').map((p) => (
                      <option key={p.id} value={p.id}>{p.internalRef} — {formatMinorCurrency(p.amountMinor, p.currency, locale)}</option>
                    ))}
                  </select>
                  <input type="number" min="1" value={refundAmountEgp} onChange={(e) => setRefundAmountEgp(e.target.value)} className="w-full min-h-[40px] px-3 rounded-[8px] border border-[#C8D4DF] text-sm font-mono-num" />
                  <input type="text" value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder={locale === 'ar' ? 'سبب الاسترداد...' : 'Refund reason...'} className="w-full min-h-[40px] px-3 rounded-[8px] border border-[#C8D4DF] text-sm" required />
                  <Button type="submit" variant="primary" size="sm" className="w-full">{t.common.submit}</Button>
                </form>
              ) : (
                <p className="text-xs text-[#64778A]">
                  {locale === 'ar' ? 'إنشاء طلب استرداد متاح فقط للعمليات أو مدير النظام.' : 'Only Operations or System Admin can request refunds.'}
                </p>
              )}
            </Card>
          </div>
        </div>
      )}

      {effectiveTab === 'certificates' && (
        <div className="space-y-4">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.certificates}</h1>
          {snapshot.certificates.map((cert) => (
            <Card key={cert.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-mono-num text-xs font-bold text-[#147F91]">{cert.certNumber}</p>
                <p className="font-bold text-[#153653]">{locale === 'ar' ? cert.holderNameArSnapshot : cert.holderNameSnapshot}</p>
                <p className="text-xs text-[#64778A]">{pick(cert.trackTitleSnapshot)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={cert.status === 'issued' ? 'success' : cert.status === 'revoked' ? 'danger' : 'warning'} label={cert.status} />
                {cert.status === 'pending_approval' && hasPermission(user.role, 'certificates:approve') && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      setConfirmAction({
                        title: locale === 'ar' ? 'تأكيد إصدار الشهادة' : 'Confirm Certificate Issuance',
                        desc: `${cert.certNumber} — ${cert.holderNameSnapshot}`,
                        tone: 'primary',
                        onConfirm: () => {
                          const res = aujDemoService.updateCertificateStatus(snapshot, user, cert.id, 'issue', 'Academic approval granted');
                          if (res.response.ok) {
                            onUpdateSnapshot(res.snapshot);
                            onNotify(locale === 'ar' ? 'تم إصدار الشهادة' : 'Certificate issued');
                          }
                        },
                      })
                    }
                  >
                    {locale === 'ar' ? 'اعتماد وإصدار' : 'Approve & Issue'}
                  </Button>
                )}
                {cert.status === 'issued' && hasPermission(user.role, 'certificates:revoke') && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      setConfirmAction({
                        title: locale === 'ar' ? 'تأكيد إلغاء الشهادة' : 'Confirm Certificate Revocation',
                        desc: locale === 'ar' ? 'ستظهر الشهادة كـ ملغاة على صفحة التحقق العام مع حفظ السجل.' : 'Certificate will show as REVOKED on public lookup while retaining audit trail.',
                        tone: 'danger',
                        onConfirm: () => {
                          const res = aujDemoService.updateCertificateStatus(snapshot, user, cert.id, 'revoke', 'Revoked in demo');
                          if (res.response.ok) {
                            onUpdateSnapshot(res.snapshot);
                            onNotify(locale === 'ar' ? 'تم إلغاء الشهادة' : 'Certificate revoked');
                          }
                        },
                      })
                    }
                  >
                    {locale === 'ar' ? 'إلغاء الشهادة' : 'Revoke'}
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {effectiveTab === 'leads' && (
        <div className="space-y-4">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.leads}</h1>
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#F8FAFC] border-b border-[#DCE5EE]">
                <tr>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'الاسم' : 'Name'}</th>
                  <th className="p-3.5 text-start font-bold">UTM / Source</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'موافقة تسويق' : 'Mkt Consent'}</th>
                  <th className="p-3.5 text-start font-bold">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5EE]">
                {snapshot.waitlistLeads.map((ld) => (
                  <tr key={ld.id}>
                    <td className="p-3.5">
                      <p className="font-semibold text-[#153653]">{ld.fullName}</p>
                      <p className="text-xs text-[#64778A] font-mono-num"><LtrText>{ld.email}</LtrText></p>
                    </td>
                    <td className="p-3.5 text-xs font-mono-num">{ld.source}{ld.utmCampaign ? ` / ${ld.utmCampaign}` : ''}</td>
                    <td className="p-3.5"><StatusBadge tone={ld.marketingConsent ? 'success' : 'neutral'} label={ld.marketingConsent ? t.common.yes : t.common.no} icon={false} /></td>
                    <td className="p-3.5"><StatusBadge tone="info" label={ld.status} icon={false} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {effectiveTab === 'reports' && (
        <div className="space-y-5">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.reports}</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: locale === 'ar' ? 'متوسط الحضور — تحليل البيانات' : 'Avg Attendance — Data Analysis', pct: 88 },
              { label: locale === 'ar' ? 'متوسط الحضور — MERN' : 'Avg Attendance — MERN', pct: 84 },
              { label: locale === 'ar' ? 'متوسط الحضور — Flutter' : 'Avg Attendance — Flutter', pct: 91 },
              { label: locale === 'ar' ? 'الرد على التذاكر ضمن 24 ساعة' : 'Tickets Answered Within 24h SLA', pct: 95 },
            ].map((row) => (
              <Card key={row.label} padding="sm" className="space-y-2">
                <div className="flex justify-between text-sm font-semibold">
                  <span>{row.label}</span>
                  <span className="tabular-nums text-[#153653]">{row.pct}%</span>
                </div>
                <ProgressBar value={row.pct} tone={row.pct >= 90 ? 'success' : 'teal'} />
              </Card>
            ))}
          </div>
          <p className="text-xs text-[#64778A]">{locale === 'ar' ? 'مؤشرات تجريبية (DEMO DATA) وليست تقارير تشغيلية فعلية.' : 'Synthetic DEMO DATA metrics for layout verification.'}</p>
        </div>
      )}

      {effectiveTab === 'audit' && (
        <div className="space-y-4">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.auditLog}</h1>
          <Alert tone="info">
            {locale === 'ar'
              ? 'سجل تعديلات للقراءة فقط (Append-Only). في الإنتاج تُمنع صلاحيات UPDATE/DELETE/TRUNCATE على مستوى قاعدة البيانات.'
              : 'Append-only read-only Audit Log. In production PostgreSQL, UPDATE/DELETE/TRUNCATE are revoked from auj_api_role.'}
          </Alert>
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#F8FAFC] border-b border-[#DCE5EE]">
                <tr>
                  <th className="p-3.5 text-start font-bold">Action</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'الدور' : 'Role'}</th>
                  <th className="p-3.5 text-start font-bold">{locale === 'ar' ? 'الوصف' : 'Summary'}</th>
                  <th className="p-3.5 text-start font-bold">Correlation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5EE]">
                {snapshot.auditLogs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="p-3.5 font-mono-num text-xs font-bold text-[#153653]">{entry.action}</td>
                    <td className="p-3.5 text-xs">{t.roles[entry.actorRole]}</td>
                    <td className="p-3.5 text-xs text-[#4F6478]">{entry.summary}</td>
                    <td className="p-3.5 font-mono-num text-[11px] text-[#64778A]">{entry.correlationId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {effectiveTab === 'monitoring' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.monitoring}</h1>
            <StatusBadge tone="warning" label={locale === 'ar' ? 'قيم محاكاة تجريبية — لا خادم إنتاج' : 'Simulated preview — no live server'} />
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'health', label: locale === 'ar' ? 'الصحة' : 'Overview/Health' },
              { id: 'perf', label: locale === 'ar' ? 'الأداء والأخطاء' : 'Performance' },
              { id: 'jobs', label: locale === 'ar' ? 'المهام والبريد' : 'pg-boss Jobs' },
              { id: 'sec', label: locale === 'ar' ? 'أحداث الأمان' : 'Security Events' },
              { id: 'backups', label: locale === 'ar' ? 'النسخ والإصدارات' : 'Backups/Releases' },
              { id: 'alerts', label: locale === 'ar' ? 'التنبيهات والصيانة' : 'Alerts/Flags' },
            ].map((mt) => (
              <button
                key={mt.id}
                type="button"
                onClick={() => setMonitorTab(mt.id as typeof monitorTab)}
                className={`px-3.5 py-2 rounded-[8px] text-xs font-bold cursor-pointer ${
                  monitorTab === mt.id ? 'bg-[#153653] text-white' : 'bg-white border border-[#DCE5EE] text-[#18344E]'
                }`}
              >
                {mt.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { name: 'web (Preview Vite)', status: 'demo', note: 'Target: Next.js :3000' },
              { name: 'api (Mock Adapter)', status: 'not_running', note: 'Target: NestJS :4000' },
              { name: 'worker (pg-boss)', status: 'not_running', note: 'Target: pg-boss queue' },
              { name: 'postgres (16+)', status: 'not_running', note: 'Target: Private Docker net' },
            ].map((svc) => (
              <Card key={svc.name} padding="sm" className="space-y-1.5">
                <p className="font-mono-num text-xs font-bold text-[#153653]">{svc.name}</p>
                <StatusBadge
                  tone={svc.status === 'demo' ? 'info' : 'neutral'}
                  label={svc.status === 'demo' ? 'DEMO ACTIVE' : 'NOT DEPLOYED'}
                  icon={svc.status === 'demo'}
                />
                <p className="text-[11px] text-[#64778A]">{svc.note}</p>
              </Card>
            ))}
          </div>
          <Alert tone="info">
            <AlertTriangle className="w-4 h-4 inline me-1" />
            {locale === 'ar'
              ? `التبويب النشط: ${monitorTab}. النشر المبدئي المعتمد (Docker Compose على خادم واحد) لا يوفر High Availability كما هو موثق صراحة في Handbook Sec 39.`
              : `Active console view: ${monitorTab}. Target Day-1 single-server Docker Compose explicitly does NOT provide High Availability (Handbook Sec 39).`}
          </Alert>
        </div>
      )}

      {effectiveTab === 'settings' && (
        <div className="space-y-4 max-w-2xl">
          <h1 className="text-2xl font-extrabold text-[#153653]">{t.admin.settings}</h1>
          <Card className="space-y-3">
            <p className="font-bold text-[#153653] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#147F91]" />
              <span>{locale === 'ar' ? 'إعدادات العداد العام والسياسات' : 'Public Counter & Thresholds'}</span>
            </p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-[10px] bg-[#F8FAFC] border border-[#DCE5EE]">
                <p className="text-xs text-[#64778A]">Attendance Min</p>
                <p className="font-mono-num font-bold text-[#153653]">80%</p>
              </div>
              <div className="p-3 rounded-[10px] bg-[#F8FAFC] border border-[#DCE5EE]">
                <p className="text-xs text-[#64778A]">Invite TTL</p>
                <p className="font-mono-num font-bold text-[#153653]">72 hours</p>
              </div>
              <div className="p-3 rounded-[10px] bg-[#F8FAFC] border border-[#DCE5EE]">
                <p className="text-xs text-[#64778A]">Excuse SLA</p>
                <p className="font-mono-num font-bold text-[#153653]">48 hours</p>
              </div>
              <div className="p-3 rounded-[10px] bg-[#F8FAFC] border border-[#DCE5EE]">
                <p className="text-xs text-[#64778A]">Cohort Cap</p>
                <p className="font-mono-num font-bold text-[#153653]">15 learners</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title ?? ''}
        description={confirmAction?.desc ?? ''}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        tone={confirmAction?.tone ?? 'primary'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          confirmAction?.onConfirm();
          setConfirmAction(null);
        }}
      />
    </PortalLayout>
  );
}
