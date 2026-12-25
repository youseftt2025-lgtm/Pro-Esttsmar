import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateAttendance,
  calculateFinalProjectScore,
  canApproveRefund,
  canReserveSeat,
  canTransitionTicket,
  deriveAccountStatusAfterOverdue,
  evaluateCertificateEligibility,
  filterGradesForActor,
  formatMinorCurrency,
  getInstallmentBalanceMinor,
  hasPermission,
  splitIntoInstallments,
  validateNistPassword,
  validateRefundRequest,
} from './rules.ts';
import type { AttendanceRecord, ClassSession, Enrollment, GradeRecord, Payment, Refund } from '../types/domain.ts';

function makeSession(id: string, status: ClassSession['status']): ClassSession {
  return {
    id,
    cohortId: 'c1',
    weekNumber: 1,
    sessionNumber: 1,
    title: { ar: id, en: id },
    status,
    scheduledStartIso: '2026-12-25T18:00:00Z',
    durationMin: 120,
    materials: [],
  };
}

function makeAttendance(sessionId: string, status: AttendanceRecord['status']): AttendanceRecord {
  return {
    id: `att-${sessionId}`,
    sessionId,
    enrollmentId: 'enr-1',
    studentId: 'stu-1',
    status,
    minutesLate: status === 'late' ? 20 : 0,
    recordedBy: 'ins-1',
    recordedAt: '2026-12-25T20:00:00Z',
    correctionHistory: [],
  };
}

test('TC-ATT-01: held-only attendance excludes cancelled and approved excused sessions', () => {
  const sessions = [
    makeSession('s1', 'held'),
    makeSession('s2', 'held'),
    makeSession('s3', 'held'),
    makeSession('s4', 'held'),
    makeSession('s5', 'cancelled'),
    makeSession('s6', 'scheduled'),
  ];
  const records = [
    makeAttendance('s1', 'present'),
    makeAttendance('s2', 'present'),
    makeAttendance('s3', 'excused'),
    makeAttendance('s4', 'absent'),
    makeAttendance('s5', 'absent'), // cancelled session must be ignored
  ];
  const res = calculateAttendance(sessions, records);
  assert.equal(res.heldSessions, 4);
  assert.equal(res.excusedSessions, 1);
  assert.equal(res.eligibleSessions, 3);
  assert.equal(res.percentage, 66.7);
  assert.equal(res.status, 'below_threshold');
});

test('TC-ATT-02: zero eligible sessions returns not_measurable rather than 0% or 100%', () => {
  const sessions = [makeSession('s1', 'cancelled'), makeSession('s2', 'scheduled')];
  const res = calculateAttendance(sessions, []);
  assert.equal(res.eligibleSessions, 0);
  assert.equal(res.percentage, null);
  assert.equal(res.status, 'not_measurable');
});

test('TC-FIN-01: exact minor-unit split preserves sum with zero floating-point drift', () => {
  const split = splitIntoInstallments(100000, 3); // 1000.00 EGP into 3 parts
  assert.deepEqual(split, [33333, 33333, 33334]);
  assert.equal(split.reduce((a, b) => a + b, 0), 100000);
  assert.equal(formatMinorCurrency(33334, 'EGP', 'en'), '333.34 EGP');
});

test('TC-FIN-01b: installment balance deducts partial allocations accurately', () => {
  const balance = getInstallmentBalanceMinor(
    { id: 'inst-1', amountDueMinor: 50000, status: 'partially_paid' },
    [
      { id: 'a1', paymentId: 'p1', installmentId: 'inst-1', allocatedAmountMinor: 20000, createdAt: '' },
      { id: 'a2', paymentId: 'p2', installmentId: 'inst-1', allocatedAmountMinor: 15000, createdAt: '' },
    ]
  );
  assert.equal(balance, 15000);
});

test('TC-FIN-02 / REQ-BIZ-03: overdue installment never suspends an active account', () => {
  assert.equal(deriveAccountStatusAfterOverdue('active', 3), 'active');
  assert.equal(deriveAccountStatusAfterOverdue('invited', 1), 'invited');
  assert.equal(deriveAccountStatusAfterOverdue('suspended', 0), 'suspended');
});

test('TC-FIN-04: refund cannot exceed unrefunded confirmed balance', () => {
  const payment: Payment = {
    id: 'p1',
    internalRef: 'PAY-001',
    enrollmentId: 'e1',
    studentId: 's1',
    currency: 'EGP',
    amountMinor: 100000,
    method: 'bank_transfer',
    status: 'confirmed',
    idempotencyKey: 'k1',
    submittedBy: 'ops-1',
    submittedAt: '',
  };
  const existing: Refund[] = [
    {
      id: 'r1',
      paymentId: 'p1',
      studentId: 's1',
      amountMinor: 30000,
      currency: 'EGP',
      reason: 'partial',
      status: 'succeeded',
      requesterId: 'ops-1',
      idempotencyKey: 'rk1',
      createdAt: '',
      updatedAt: '',
    },
  ];
  assert.deepEqual(validateRefundRequest(payment, existing, 70000), { ok: true });
  assert.deepEqual(validateRefundRequest(payment, existing, 70001), { ok: false, code: 'REFUND_EXCEEDS_BALANCE' });
});

test('v4.0 separation of duties: refund requester cannot approve their own refund', () => {
  const refund = { requesterId: 'ops-1', status: 'requested' as const };
  assert.deepEqual(canApproveRefund({ id: 'ops-1', role: 'operations' }, refund), {
    allowed: false,
    reason: 'wrong_role',
  });
  assert.deepEqual(canApproveRefund({ id: 'ops-1', role: 'system_admin' }, refund), {
    allowed: false,
    reason: 'same_user',
  });
  assert.deepEqual(canApproveRefund({ id: 'acc-1', role: 'accountant' }, refund), { allowed: true });
});

test('TC-GRD-01 / REQ-BIZ-02: student never sees draft grades', () => {
  const grades: GradeRecord[] = [
    {
      id: 'g1',
      submissionId: 'sub1',
      assignmentId: 'a1',
      studentId: 'stu-1',
      cohortId: 'c1',
      score: 90,
      maxScore: 100,
      feedback: 'Draft note',
      status: 'draft',
      version: 1,
      gradedBy: 'ins-1',
      revisions: [],
    },
    {
      id: 'g2',
      submissionId: 'sub2',
      assignmentId: 'a2',
      studentId: 'stu-1',
      cohortId: 'c1',
      score: 84,
      maxScore: 100,
      feedback: 'Great work',
      status: 'published',
      version: 1,
      gradedBy: 'ins-1',
      revisions: [],
    },
    {
      id: 'g3',
      submissionId: 'sub3',
      assignmentId: 'a2',
      studentId: 'stu-2',
      cohortId: 'c1',
      score: 77,
      maxScore: 100,
      feedback: 'Other student',
      status: 'published',
      version: 1,
      gradedBy: 'ins-1',
      revisions: [],
    },
  ];
  const studentVisible = filterGradesForActor(grades, { id: 'stu-1', role: 'student', assignedCohortIds: [] });
  assert.deepEqual(
    studentVisible.map((g) => g.id),
    ['g2']
  );
  const opsVisible = filterGradesForActor(grades, { id: 'ops-1', role: 'operations', assignedCohortIds: [] });
  assert.equal(opsVisible.length, 0);
});

test('TC-ENR-01 / REQ-BIZ-01: cohort capacity and duplicate enrollment checks', () => {
  const enrollments: Enrollment[] = [
    { id: 'e1', studentId: 's1', cohortId: 'c1', status: 'active', academicEligible: false, financialCleared: false, deferralsUsed: 0, enrolledAt: '' },
    { id: 'e2', studentId: 's2', cohortId: 'c1', status: 'paused', academicEligible: false, financialCleared: false, deferralsUsed: 1, enrolledAt: '' },
  ];
  assert.deepEqual(canReserveSeat({ id: 'c1', capacity: 2 }, enrollments, 's3'), { outcome: 'waitlist_full' });
  assert.deepEqual(canReserveSeat({ id: 'c1', capacity: 3 }, enrollments, 's1'), { outcome: 'duplicate_active' });
  assert.deepEqual(canReserveSeat({ id: 'c1', capacity: 3 }, enrollments, 's3'), { outcome: 'enroll' });
});

test('TC-AUTH-01: NIST SP 800-63B-4 password policy accepts 15+ passphrase & rejects breached', () => {
  const good = validateNistPassword('coffee desert nile morning', false);
  assert.equal(good.valid, true);
  assert.equal(good.strengthLabel, 'excellent');

  const shortSingle = validateNistPassword('shortpass1', false);
  assert.equal(shortSingle.valid, false);
  assert.ok(shortSingle.issues.includes('too_short'));

  const okMfa = validateNistPassword('shortpass1', true);
  assert.equal(okMfa.valid, true);

  const breached = validateNistPassword('password123456', true);
  assert.equal(breached.valid, false);
  assert.ok(breached.issues.includes('breached_common'));
});

test('RBAC matrix blocks TA from excuse approval, final grades, finance, and certificates', () => {
  assert.equal(hasPermission('ta', 'attendance:write'), true);
  assert.equal(hasPermission('ta', 'excuses:review'), false);
  assert.equal(hasPermission('ta', 'grades:publish'), false);
  assert.equal(hasPermission('ta', 'finance:read'), false);
  assert.equal(hasPermission('ta', 'certificates:approve'), false);

  assert.equal(hasPermission('marketing', 'leads:read'), true);
  assert.equal(hasPermission('marketing', 'students:read'), false);
  assert.equal(hasPermission('marketing', 'finance:read'), false);

  assert.equal(hasPermission('accountant', 'finance:read'), true);
  assert.equal(hasPermission('accountant', 'refunds:approve'), true);
  assert.equal(hasPermission('accountant', 'payments:verify'), false);
  assert.equal(hasPermission('accountant', 'grades:publish'), false);
});

test('Certificate eligibility keeps financial clearance separate from academic eligibility', () => {
  const res = evaluateCertificateEligibility({
    attendancePercent: 86,
    totalGradePercent: 82,
    finalProjectScore: 78,
    financialCleared: false,
  });
  assert.equal(res.academicEligible, true);
  assert.equal(res.financialCleared, false);
  assert.equal(res.paymentGateDecision, 'OD-BIZ-04_OPEN_MANUAL_CHECK');
});

test('Weighted final project rubric equals exact 25/20/20/25/10 sum', () => {
  assert.equal(
    calculateFinalProjectScore({
      problemFraming: 80,
      technicalExecution: 90,
      analysisAndClarity: 85,
      solutionDesign: 80,
      oralDefense: 100,
    }),
    85
  );
});

test('Ticket transition prevents direct open -> closed bypass', () => {
  assert.equal(canTransitionTicket('open', 'closed'), false);
  assert.equal(canTransitionTicket('open', 'in_progress'), true);
  assert.equal(canTransitionTicket('resolved', 'closed'), true);
  assert.equal(canTransitionTicket('closed', 'reopened'), true);
});
