/**
 * AUJ Educational Platform — Pure Domain Business Logic
 * Framework-independent pure functions implementing Handbook v4.0 rules.
 * Covered by deterministic unit tests in src/domain/rules.test.ts.
 */

import type {
  AccountStatus,
  AttendanceRecord,
  ClassSession,
  Cohort,
  Enrollment,
  EnrollmentStatus,
  GradeRecord,
  Installment,
  Payment,
  PaymentAllocation,
  PermissionKey,
  Refund,
  Role,
  TicketStatus,
  UserAccount,
} from '../types/domain.ts';

export const ATTENDANCE_THRESHOLD_PERCENT = 80;
export const FINAL_GRADE_THRESHOLD_PERCENT = 70;
export const FINAL_PROJECT_THRESHOLD_PERCENT = 60;
export const LATE_ARRIVAL_MINUTES_THRESHOLD = 15;
export const EXCUSE_REVIEW_WINDOW_HOURS = 48;
export const INVITATION_TTL_HOURS = 72;
export const MAX_COHORT_CAPACITY = 15;
export const MIN_SINGLE_FACTOR_PASSWORD_LEN = 15;
export const MIN_MFA_PASSWORD_LEN = 8;

/**
 * Interim v4.0 Attendance Calculation (Handbook v4.0 Addendum Sec 6).
 * - Only sessions with status === 'held' (or 'makeup' marked 'held' without double-counting) enter denominator.
 * - Cancelled & scheduled sessions are excluded.
 * - Approved excused sessions are excluded from both numerator and denominator.
 * - If eligibleSessions === 0 -> status is 'not_measurable' (never 0% or 100%).
 * - OD-BIZ-02 (late credit weight) remains configurable; default interim is 1.0 (present/late) unless policy overrides.
 */
export interface AttendanceComputation {
  heldSessions: number;
  excusedSessions: number;
  eligibleSessions: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  percentage: number | null;
  status: 'not_measurable' | 'eligible' | 'at_risk' | 'below_threshold';
  policyNote: 'OD-BIZ-02_LATE_WEIGHT_OPEN';
}

export function calculateAttendance(
  sessions: readonly ClassSession[],
  records: readonly AttendanceRecord[],
  lateCreditWeight = 1
): AttendanceComputation {
  const heldIds = new Set(sessions.filter((s) => s.status === 'held').map((s) => s.id));
  const heldSessions = heldIds.size;

  let presentCount = 0;
  let lateCount = 0;
  let absentCount = 0;
  let excusedSessions = 0;

  for (const record of records) {
    if (!heldIds.has(record.sessionId)) continue;
    switch (record.status) {
      case 'present':
        presentCount += 1;
        break;
      case 'late':
        lateCount += 1;
        break;
      case 'absent':
        absentCount += 1;
        break;
      case 'excused':
        excusedSessions += 1;
        break;
    }
  }

  const eligibleSessions = Math.max(0, heldSessions - excusedSessions);
  if (eligibleSessions === 0) {
    return {
      heldSessions,
      excusedSessions,
      eligibleSessions: 0,
      presentCount,
      lateCount,
      absentCount,
      percentage: null,
      status: 'not_measurable',
      policyNote: 'OD-BIZ-02_LATE_WEIGHT_OPEN',
    };
  }

  const clampedLateWeight = Math.min(1, Math.max(0, lateCreditWeight));
  const rawPct = ((presentCount + lateCount * clampedLateWeight) / eligibleSessions) * 100;
  const percentage = Math.min(100, Math.round(rawPct * 10) / 10);

  return {
    heldSessions,
    excusedSessions,
    eligibleSessions,
    presentCount,
    lateCount,
    absentCount,
    percentage,
    status:
      percentage >= ATTENDANCE_THRESHOLD_PERCENT
        ? percentage < 85
          ? 'at_risk'
          : 'eligible'
        : 'below_threshold',
    policyNote: 'OD-BIZ-02_LATE_WEIGHT_OPEN',
  };
}

/**
 * REQ-FIN-02: Exact minor-unit (piaster/cent) currency arithmetic — zero JS float drift.
 */
export function splitIntoInstallments(totalMinor: number, parts: number): number[] {
  if (!Number.isInteger(totalMinor) || totalMinor < 0) {
    throw new Error('totalMinor must be a non-negative integer');
  }
  if (!Number.isInteger(parts) || parts <= 0) {
    throw new Error('parts must be a positive integer');
  }
  const base = Math.floor(totalMinor / parts);
  const remainder = totalMinor - base * parts;
  return Array.from({ length: parts }, (_, idx) => (idx === parts - 1 ? base + remainder : base));
}

export function formatMinorCurrency(amountMinor: number, currency: 'EGP' | 'USD', locale: 'ar' | 'en' = 'en'): string {
  const whole = Math.floor(Math.abs(amountMinor) / 100);
  const frac = Math.abs(amountMinor) % 100;
  const sign = amountMinor < 0 ? '-' : '';
  const numStr = `${sign}${whole.toLocaleString('en-US')}${frac > 0 ? '.' + String(frac).padStart(2, '0') : ''}`;
  if (currency === 'EGP') {
    return locale === 'ar' ? `${numStr} ج.م` : `${numStr} EGP`;
  }
  return `${sign}$${whole.toLocaleString('en-US')}${frac > 0 ? '.' + String(frac).padStart(2, '0') : ''}`;
}

export function getInstallmentBalanceMinor(
  installment: Pick<Installment, 'id' | 'amountDueMinor' | 'status'>,
  allocations: readonly PaymentAllocation[]
): number {
  if (installment.status === 'waived' || installment.status === 'cancelled') return 0;
  const allocated = allocations
    .filter((a) => a.installmentId === installment.id)
    .reduce((sum, a) => sum + a.allocatedAmountMinor, 0);
  return Math.max(0, installment.amountDueMinor - allocated);
}

export function getRefundableBalanceMinor(
  payment: Pick<Payment, 'id' | 'amountMinor' | 'status'>,
  refunds: readonly Refund[]
): number {
  if (payment.status !== 'confirmed') return 0;
  const committed = refunds
    .filter((r) => r.paymentId === payment.id && r.status !== 'rejected' && r.status !== 'failed')
    .reduce((sum, r) => sum + r.amountMinor, 0);
  return Math.max(0, payment.amountMinor - committed);
}

export function validateRefundRequest(
  payment: Payment,
  existingRefunds: readonly Refund[],
  requestedAmountMinor: number
): { ok: true } | { ok: false; code: 'INVALID_STATE_TRANSITION' | 'REFUND_EXCEEDS_BALANCE' } {
  if (payment.status !== 'confirmed' || requestedAmountMinor <= 0) {
    return { ok: false, code: 'INVALID_STATE_TRANSITION' };
  }
  const available = getRefundableBalanceMinor(payment, existingRefunds);
  if (requestedAmountMinor > available) {
    return { ok: false, code: 'REFUND_EXCEEDS_BALANCE' };
  }
  return { ok: true };
}

/**
 * Handbook v4.0 Separation of Duties:
 * Refund requester MUST NOT be the same user who approves the refund.
 * Only system_admin or accountant can approve refunds.
 */
export function canApproveRefund(
  approver: Pick<UserAccount, 'id' | 'role'>,
  refund: Pick<Refund, 'requesterId' | 'status'>
): { allowed: true } | { allowed: false; reason: 'wrong_role' | 'same_user' | 'invalid_status' } {
  if (refund.status !== 'requested') {
    return { allowed: false, reason: 'invalid_status' };
  }
  if (approver.role !== 'accountant' && approver.role !== 'system_admin') {
    return { allowed: false, reason: 'wrong_role' };
  }
  if (approver.id === refund.requesterId) {
    return { allowed: false, reason: 'same_user' };
  }
  return { allowed: true };
}

/**
 * REQ-BIZ-03: Overdue installments NEVER automatically suspend a student's Account.
 */
export function deriveAccountStatusAfterOverdue(currentStatus: AccountStatus, _overdueInstallmentCount: number): AccountStatus {
  // Explicitly preserve authentication status regardless of overdue count
  return currentStatus;
}

/**
 * REQ-BIZ-02: Draft grades MUST NEVER be exposed to student-facing views/APIs.
 */
export function filterGradesForActor(
  grades: readonly GradeRecord[],
  actor: Pick<UserAccount, 'id' | 'role' | 'assignedCohortIds'>
): GradeRecord[] {
  if (actor.role === 'student') {
    return grades.filter((g) => g.studentId === actor.id && g.status !== 'draft');
  }
  if (actor.role === 'instructor' || actor.role === 'ta') {
    const scope = new Set(actor.assignedCohortIds);
    return grades.filter((g) => scope.has(g.cohortId));
  }
  if (actor.role === 'academic_lead' || actor.role === 'system_admin') {
    return [...grades];
  }
  // Operations, Marketing, Accountant cannot read grades
  return [];
}

/**
 * REQ-BIZ-01: Atomic seat reservation check (pure simulation of PostgreSQL SELECT ... FOR UPDATE).
 */
export function canReserveSeat(
  cohort: Pick<Cohort, 'id' | 'capacity'>,
  enrollments: readonly Enrollment[],
  studentId: string
): { outcome: 'enroll' } | { outcome: 'duplicate_active' } | { outcome: 'waitlist_full' } {
  const seatHoldingStatuses = new Set<EnrollmentStatus>(['active', 'paused', 'pending_activation']);
  const cohortActive = enrollments.filter((e) => e.cohortId === cohort.id && seatHoldingStatuses.has(e.status));
  if (cohortActive.some((e) => e.studentId === studentId)) {
    return { outcome: 'duplicate_active' };
  }
  if (cohortActive.length >= cohort.capacity) {
    return { outcome: 'waitlist_full' };
  }
  return { outcome: 'enroll' };
}

/**
 * Certificate Eligibility Check (Handbook v4.0 Addendum Sec 6).
 * Academic eligibility and financial clearance remain separate checks (OD-BIZ-04 open).
 */
export interface CertificateEligibilityResult {
  attendancePercent: number | null;
  attendancePassed: boolean;
  totalGradePercent: number;
  gradePassed: boolean;
  finalProjectScore: number;
  projectPassed: boolean;
  financialCleared: boolean;
  academicEligible: boolean;
  paymentGateDecision: 'OD-BIZ-04_OPEN_MANUAL_CHECK';
}

export function evaluateCertificateEligibility(params: {
  attendancePercent: number | null;
  totalGradePercent: number;
  finalProjectScore: number;
  financialCleared: boolean;
}): CertificateEligibilityResult {
  const attendancePassed =
    params.attendancePercent !== null && params.attendancePercent >= ATTENDANCE_THRESHOLD_PERCENT;
  const gradePassed = params.totalGradePercent >= FINAL_GRADE_THRESHOLD_PERCENT;
  const projectPassed = params.finalProjectScore >= FINAL_PROJECT_THRESHOLD_PERCENT;
  return {
    attendancePercent: params.attendancePercent,
    attendancePassed,
    totalGradePercent: params.totalGradePercent,
    gradePassed,
    finalProjectScore: params.finalProjectScore,
    projectPassed,
    financialCleared: params.financialCleared,
    academicEligible: attendancePassed && gradePassed && projectPassed,
    paymentGateDecision: 'OD-BIZ-04_OPEN_MANUAL_CHECK',
  };
}

/**
 * NIST SP 800-63B-4 Password Policy Validator (Handbook Sec 48 & v4.0 Addendum Sec 8).
 * - Minimum 15 chars single-factor (or 8 chars with MFA)
 * - Accepts passphrases & 64+ chars
 * - NO arbitrary composition rules (uppercase/symbol requirements banned)
 * - Whole-password breached/common blocklist check
 */
const COMMON_BREACHED_PASSWORDS = new Set([
  'password',
  'password123',
  'password123456',
  '12345678',
  '123456789012345',
  'qwertyuiopasdfg',
  'letmein12345678',
  'welcome12345678',
  'admin1234567890',
  'aujplatform1234',
  'iloveyou1234567',
]);

export interface PasswordValidationResult {
  valid: boolean;
  minRequired: number;
  length: number;
  strengthLabel: 'weak' | 'fair' | 'strong' | 'excellent';
  issues: Array<'too_short' | 'breached_common'>;
}

export function validateNistPassword(password: string, withMfa: boolean): PasswordValidationResult {
  const normalized = password.normalize('NFC');
  const minRequired = withMfa ? MIN_MFA_PASSWORD_LEN : MIN_SINGLE_FACTOR_PASSWORD_LEN;
  const issues: Array<'too_short' | 'breached_common'> = [];

  if (normalized.length < minRequired) {
    issues.push('too_short');
  }
  if (COMMON_BREACHED_PASSWORDS.has(normalized.trim().toLowerCase())) {
    issues.push('breached_common');
  }

  let strengthLabel: PasswordValidationResult['strengthLabel'] = 'weak';
  if (issues.length === 0) {
    if (normalized.length >= 24) strengthLabel = 'excellent';
    else if (normalized.length >= 15) strengthLabel = 'strong';
    else strengthLabel = 'fair';
  }

  return {
    valid: issues.length === 0,
    minRequired,
    length: normalized.length,
    strengthLabel,
    issues,
  };
}

/**
 * RBAC Permission Matrix — strictly mirrors Handbook v4.0 Addendum Sec 3 & Appendix D.
 */
const ROLE_PERMISSIONS: Record<Role, ReadonlySet<PermissionKey>> = {
  system_admin: new Set<PermissionKey>([
    'invite:create',
    'students:read',
    'students:write',
    'tracks:read',
    'tracks:write',
    'cohorts:read',
    'cohorts:write',
    'attendance:read',
    'attendance:write',
    'excuses:review',
    'assignments:manage',
    'grades:draft',
    'grades:publish',
    'projects:evaluate',
    'tickets:read',
    'tickets:manage',
    'questions:read',
    'questions:moderate',
    'questions:post',
    'finance:read',
    'payments:verify',
    'refunds:request',
    'refunds:approve',
    'announcements:read',
    'announcements:write',
    'certificates:read',
    'certificates:prep',
    'certificates:approve',
    'certificates:revoke',
    'leads:read',
    'leads:write',
    'reports:academic',
    'reports:ops',
    'reports:marketing',
    'reports:finance',
    'users:manage',
    'audit:read',
    'system:monitor',
    'settings:manage',
  ]),
  academic_lead: new Set<PermissionKey>([
    'students:read',
    'tracks:read',
    'tracks:write',
    'cohorts:read',
    'cohorts:write',
    'attendance:read',
    'attendance:write',
    'excuses:review',
    'assignments:manage',
    'grades:draft',
    'grades:publish',
    'projects:evaluate',
    'tickets:read',
    'tickets:manage',
    'questions:read',
    'questions:moderate',
    'questions:post',
    'finance:read', // read-only summary
    'announcements:read',
    'announcements:write',
    'certificates:read',
    'certificates:approve',
    'certificates:revoke',
    'reports:academic',
    'audit:read', // read-only
  ]),
  instructor: new Set<PermissionKey>([
    'students:read', // scoped
    'tracks:read',
    'cohorts:read',
    'attendance:read',
    'attendance:write', // scoped
    'excuses:review', // scoped
    'assignments:manage', // scoped
    'grades:draft', // scoped
    'grades:publish', // scoped per policy
    'projects:evaluate',
    'tickets:read', // scoped
    'tickets:manage', // scoped
    'questions:read',
    'questions:moderate', // scoped
    'questions:post',
    'announcements:read',
    'announcements:write', // scoped
    'certificates:read',
    'reports:academic', // scoped
  ]),
  ta: new Set<PermissionKey>([
    // Explicitly NO excuse approval, NO final grade publish, NO finance, NO certificates
    'tracks:read',
    'cohorts:read',
    'attendance:read',
    'attendance:write', // scoped
    'assignments:manage', // feedback support
    'grades:draft', // feedback draft only, NOT final grade
    'tickets:read', // scoped
    'tickets:manage', // scoped reply
    'questions:read',
    'questions:moderate', // scoped
    'questions:post',
    'announcements:read',
  ]),
  operations: new Set<PermissionKey>([
    'invite:create',
    'students:read',
    'students:write',
    'tracks:read',
    'tracks:write',
    'cohorts:read',
    'cohorts:write',
    'attendance:read',
    'tickets:read',
    'tickets:manage',
    'questions:read',
    'finance:read',
    'payments:verify',
    'refunds:request', // CANNOT approve own refund
    'announcements:read',
    'announcements:write',
    'certificates:read',
    'certificates:prep',
    'leads:read',
    'leads:write',
    'reports:ops',
  ]),
  marketing: new Set<PermissionKey>([
    // Explicitly NO active student records, NO grades, NO payments, NO tickets
    'tracks:read',
    'leads:read',
    'leads:write',
    'reports:marketing',
  ]),
  accountant: new Set<PermissionKey>([
    // Explicitly NO grades, NO tickets, NO creating/confirming payments directly
    'finance:read',
    'refunds:approve', // separation of duties
    'reports:finance',
  ]),
  student: new Set<PermissionKey>([
    'tracks:read',
    'cohorts:read',
    'attendance:read',
    'excuses:submit',
    'assignments:submit',
    'grades:read_own',
    'tickets:create',
    'questions:read',
    'questions:post',
    'finance:read_own',
    'announcements:read',
    'certificates:read',
  ]),
};

export function hasPermission(role: Role, permission: PermissionKey): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}

/**
 * Valid Ticket State Transitions (Handbook v4.0 Addendum Sec 4).
 */
const ALLOWED_TICKET_TRANSITIONS: Record<TicketStatus, ReadonlySet<TicketStatus>> = {
  open: new Set(['in_progress', 'waiting_student', 'resolved']),
  in_progress: new Set(['waiting_student', 'resolved']),
  waiting_student: new Set(['in_progress', 'resolved', 'closed']),
  resolved: new Set(['closed', 'reopened']),
  closed: new Set(['reopened']),
  reopened: new Set(['in_progress', 'waiting_student', 'resolved']),
};

export function canTransitionTicket(from: TicketStatus, to: TicketStatus): boolean {
  return ALLOWED_TICKET_TRANSITIONS[from].has(to);
}

/**
 * Generate RFC-friendly correlation ID (safe fallback without node:crypto).
 */
export function makeCorrelationId(): string {
  const rand = Math.random().toString(16).slice(2, 10);
  return `auj-${Date.now().toString(36)}-${rand}`;
}

/**
 * Weighted Final Project score helper (25 / 20 / 20 / 25 / 10).
 */
export function calculateFinalProjectScore(scores: {
  problemFraming: number;
  technicalExecution: number;
  analysisAndClarity: number;
  solutionDesign: number;
  oralDefense: number;
}): number {
  const weighted =
    scores.problemFraming * 0.25 +
    scores.technicalExecution * 0.2 +
    scores.analysisAndClarity * 0.2 +
    scores.solutionDesign * 0.25 +
    scores.oralDefense * 0.1;
  return Math.round(weighted * 10) / 10;
}

/**
 * Compute .ics calendar text for Cairo-scheduled sessions.
 */
export function buildSessionIcs(session: ClassSession, cohortCode: string, locale: 'ar' | 'en'): string {
  const start = new Date(session.scheduledStartIso);
  const end = new Date(start.getTime() + session.durationMin * 60_000);
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const summary = locale === 'ar' ? session.title.ar : session.title.en;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AUJ Educational Platform//Cohort Schedule//EN',
    'BEGIN:VEVENT',
    `UID:${session.id}@auj-preview.local`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:[${cohortCode}] ${summary}`,
    `DESCRIPTION:AUJ live session (${cohortCode}) — Africa/Cairo reference`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
