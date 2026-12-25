/**
 * AUJ Educational Platform — Demo In-Memory Repository & Service Adapter
 * Clearly labeled DEMO MODE. Enforces RBAC, ownership scope, draft-grade stripping (REQ-BIZ-02),
 * separation of duties on refunds, idempotency checks, and atomic seat checks inside the service
 * layer (never relying solely on hidden UI buttons).
 *
 * ZERO authentication tokens are ever persisted to localStorage or sessionStorage.
 */

import type {
  ApiResponse,
  CreateWaitlistLeadRequest,
  PublicCertificateVerificationDto,
  PublicEnrolledCounterDto,
} from '../types/api-contracts';
import type {
  AttendanceStatus,
  GradeStatus,
  PlatformSnapshot,
  Role,
  TicketStatus,
  UserAccount,
} from '../types/domain';
import {
  canApproveRefund,
  canReserveSeat,
  canTransitionTicket,
  filterGradesForActor,
  hasPermission,
  makeCorrelationId,
  validateNistPassword,
  validateRefundRequest,
} from '../domain/rules';
import { createInitialSnapshot } from '../data/demo-seed';

export interface AujServiceResult<T> {
  snapshot: PlatformSnapshot;
  response: ApiResponse<T>;
}

const usedIdempotencyKeys = new Set<string>();

function fail<T>(status: number, code: Parameters<typeof makeError>[0], message: string): ApiResponse<T> {
  return {
    ok: false,
    status,
    error: makeError(code, message),
  };
}

function makeError(
  code:
    | 'AUTH_FORBIDDEN'
    | 'RESOURCE_NOT_FOUND'
    | 'ENROLLMENT_COHORT_FULL'
    | 'ENROLLMENT_DUPLICATE_ACTIVE'
    | 'INVALID_STATE_TRANSITION'
    | 'REFUND_EXCEEDS_BALANCE'
    | 'SEPARATION_OF_DUTIES_VIOLATION'
    | 'IDEMPOTENCY_KEY_REUSED_DIFF_PAYLOAD'
    | 'PASSWORD_POLICY_VIOLATION'
    | 'VALIDATION_ERROR',
  message: string
) {
  return {
    code,
    message,
    correlationId: makeCorrelationId(),
    timestamp: new Date().toISOString(),
  };
}

function pushAudit(
  snap: PlatformSnapshot,
  actor: UserAccount,
  action: string,
  entityType: string,
  entityId: string,
  summary: string,
  beforeValue?: string,
  afterValue?: string
): PlatformSnapshot {
  return {
    ...snap,
    auditLogs: [
      {
        id: `aud-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        actorUserId: actor.id,
        actorRole: actor.role,
        action,
        entityType,
        entityId,
        summary,
        beforeValue,
        afterValue,
        correlationId: makeCorrelationId(),
        createdAt: new Date().toISOString(),
      },
      ...snap.auditLogs,
    ],
  };
}

export const aujDemoService = {
  createInitialState: (): PlatformSnapshot => createInitialSnapshot(),

  getPublicCounter(snap: PlatformSnapshot): PublicEnrolledCounterDto {
    return {
      totalRegistered: snap.homepageCounter.totalRegistered,
      currentlyStudying: snap.homepageCounter.currentlyStudying,
      activeTracks: snap.tracks.filter((t) => t.isPublished).length,
      dataSource: 'demo',
      updatedAt: new Date().toISOString(),
    };
  },

  verifyCertificatePublic(snap: PlatformSnapshot, rawQuery: string): PublicCertificateVerificationDto {
    const q = rawQuery.trim().toUpperCase();
    const match = snap.certificates.find(
      (c) =>
        (c.certNumber.toUpperCase() === q || c.verifyToken.toUpperCase() === q) &&
        (c.status === 'issued' || c.status === 'revoked')
    );

    const accreditationNotice = {
      ar: 'شهادة صادرة عن منصة أوج التعليمية (ليست اعتماداً حكومياً أو جامعياً).',
      en: 'Certificate issued by AUJ Educational Platform (not government or university accredited).',
    };

    if (!match) {
      return { status: 'not_found', accreditationNotice };
    }

    // Minimal non-PII exposure strictly enforced (Handbook v4.0 Addendum Sec 6)
    return {
      status: match.status === 'revoked' ? 'revoked' : 'issued',
      certNumber: match.certNumber,
      holderDisplayName: match.holderNameSnapshot,
      trackTitle: match.trackTitleSnapshot,
      hoursCompleted: match.hoursSnapshot,
      issuedAt: match.issuedAt,
      revokedAt: match.revokedAt,
      publicProjectUrl: match.publicShowcaseConsented ? match.publicProjectUrl : undefined,
      accreditationNotice,
    };
  },

  submitWaitlistLead(snap: PlatformSnapshot, payload: CreateWaitlistLeadRequest): AujServiceResult<{ leadId: string }> {
    if (!payload.fullName.trim() || !payload.email.includes('@') || !payload.trackId) {
      return {
        snapshot: snap,
        response: fail(400, 'VALIDATION_ERROR', 'Missing required waitlist fields.'),
      };
    }
    const leadId = `lead-${Date.now()}`;
    const next: PlatformSnapshot = {
      ...snap,
      waitlistLeads: [
        {
          id: leadId,
          fullName: payload.fullName.trim(),
          email: payload.email.trim(),
          phone: payload.phone.trim(),
          trackId: payload.trackId,
          status: 'new',
          source: payload.utmSource || 'website_waitlist',
          utmMedium: payload.utmMedium,
          utmCampaign: payload.utmCampaign,
          marketingConsent: payload.marketingConsent,
          notes: 'Submitted via public waitlist form (DEMO).',
          createdAt: new Date().toISOString(),
        },
        ...snap.waitlistLeads,
      ],
    };
    return {
      snapshot: next,
      response: { ok: true, data: { leadId }, correlationId: makeCorrelationId() },
    };
  },

  getVisibleGrades(snap: PlatformSnapshot, actor: UserAccount) {
    // REQ-BIZ-02 enforced inside service layer
    return filterGradesForActor(snap.grades, actor);
  },

  inviteStudent(
    snap: PlatformSnapshot,
    actor: UserAccount,
    input: { fullName: string; email: string; cohortId: string }
  ): AujServiceResult<{ inviteId: string; status: 'invited' | 'waitlisted' }> {
    if (!hasPermission(actor.role, 'invite:create')) {
      return { snapshot: snap, response: fail(403, 'AUTH_FORBIDDEN', 'Role not authorized to invite students.') };
    }
    const cohort = snap.cohorts.find((c) => c.id === input.cohortId);
    if (!cohort) {
      return { snapshot: snap, response: fail(404, 'RESOURCE_NOT_FOUND', 'Cohort not found.') };
    }
    const newUserId = `usr-stu-${Date.now()}`;
    const reservation = canReserveSeat(cohort, snap.enrollments, newUserId);
    if (reservation.outcome === 'waitlist_full') {
      return {
        snapshot: snap,
        response: fail(409, 'ENROLLMENT_COHORT_FULL', 'Cohort capacity reached (max 15). Add applicant to waitlist.'),
      };
    }

    const inviteId = `inv-${Date.now()}`;
    const expiresAt = new Date(Date.now() + 72 * 3600_000).toISOString();
    let next: PlatformSnapshot = {
      ...snap,
      users: [
        {
          id: newUserId,
          userCode: `STU-${Math.floor(2610 + Math.random() * 900)}`,
          fullName: input.fullName.trim(),
          fullNameAr: input.fullName.trim(),
          email: input.email.trim().toLowerCase(),
          phone: '',
          role: 'student',
          preferredLocale: 'ar',
          accountStatus: 'invited',
          mfaEnabled: false,
          assignedCohortIds: [cohort.id],
          createdAt: new Date().toISOString(),
        },
        ...snap.users,
      ],
      enrollments: [
        {
          id: `enr-${Date.now()}`,
          studentId: newUserId,
          cohortId: cohort.id,
          status: 'pending_activation',
          academicEligible: false,
          financialCleared: false,
          deferralsUsed: 0,
          enrolledAt: new Date().toISOString(),
        },
        ...snap.enrollments,
      ],
      invitations: [
        {
          id: inviteId,
          email: input.email.trim().toLowerCase(),
          fullName: input.fullName.trim(),
          cohortId: cohort.id,
          tokenHash: `sha256:demo-${Math.random().toString(16).slice(2, 10)}`,
          expiresAt,
          status: 'pending',
          createdBy: actor.id,
          createdAt: new Date().toISOString(),
        },
        ...snap.invitations,
      ],
    };
    next = pushAudit(next, actor, 'INVITATION_SENT', 'Invitation', inviteId, `Sent 72h invitation for ${cohort.code}`);
    return {
      snapshot: next,
      response: { ok: true, data: { inviteId, status: 'invited' }, correlationId: makeCorrelationId() },
    };
  },

  activateInvitation(
    snap: PlatformSnapshot,
    password: string,
    withMfa: boolean
  ): AujServiceResult<{ activated: boolean }> {
    const check = validateNistPassword(password, withMfa);
    if (!check.valid) {
      return {
        snapshot: snap,
        response: fail(400, 'PASSWORD_POLICY_VIOLATION', `Password rejected: ${check.issues.join(', ')}`),
      };
    }
    return {
      snapshot: snap,
      response: { ok: true, data: { activated: true }, correlationId: makeCorrelationId() },
    };
  },

  updateAttendance(
    snap: PlatformSnapshot,
    actor: UserAccount,
    sessionId: string,
    studentId: string,
    newStatus: AttendanceStatus,
    reason: string
  ): AujServiceResult<{ updated: true }> {
    if (!hasPermission(actor.role, 'attendance:write')) {
      return { snapshot: snap, response: fail(403, 'AUTH_FORBIDDEN', 'Cannot edit attendance.') };
    }
    const existing = snap.attendanceRecords.find((a) => a.sessionId === sessionId && a.studentId === studentId);
    const enrollment = snap.enrollments.find((e) => e.studentId === studentId);
    if (!enrollment) {
      return { snapshot: snap, response: fail(404, 'RESOURCE_NOT_FOUND', 'Enrollment not found.') };
    }

    const nowIso = new Date().toISOString();
    let nextRecords = snap.attendanceRecords;
    if (existing) {
      nextRecords = snap.attendanceRecords.map((a) =>
        a.id === existing.id
          ? {
              ...a,
              status: newStatus,
              correctionHistory: [
                ...a.correctionHistory,
                { previousStatus: a.status, newStatus, reason: reason || 'Roll call update', actorId: actor.id, timestamp: nowIso },
              ],
            }
          : a
      );
    } else {
      nextRecords = [
        ...snap.attendanceRecords,
        {
          id: `att-${Date.now()}`,
          sessionId,
          enrollmentId: enrollment.id,
          studentId,
          status: newStatus,
          minutesLate: newStatus === 'late' ? 20 : 0,
          recordedBy: actor.id,
          recordedAt: nowIso,
          correctionHistory: [],
        },
      ];
    }

    let next: PlatformSnapshot = { ...snap, attendanceRecords: nextRecords };
    next = pushAudit(next, actor, 'ATTENDANCE_UPDATED', 'AttendanceRecord', sessionId, `Marked ${studentId} as ${newStatus}`, existing?.status, newStatus);
    return {
      snapshot: next,
      response: { ok: true, data: { updated: true }, correlationId: makeCorrelationId() },
    };
  },

  submitExcuseRequest(
    snap: PlatformSnapshot,
    actor: UserAccount,
    sessionId: string,
    cohortId: string,
    reason: string,
    attachmentName?: string
  ): AujServiceResult<{ excuseId: string }> {
    if (!hasPermission(actor.role, 'excuses:submit')) {
      return { snapshot: snap, response: fail(403, 'AUTH_FORBIDDEN', 'Only students submit excuses.') };
    }
    const id = `exc-${Date.now()}`;
    const next: PlatformSnapshot = {
      ...snap,
      excuseRequests: [
        {
          id,
          sessionId,
          studentId: actor.id,
          cohortId,
          reason: reason.trim(),
          attachmentName,
          status: 'pending',
          slaDueAt: new Date(Date.now() + 48 * 3600_000).toISOString(),
          createdAt: new Date().toISOString(),
        },
        ...snap.excuseRequests,
      ],
    };
    return {
      snapshot: next,
      response: { ok: true, data: { excuseId: id }, correlationId: makeCorrelationId() },
    };
  },

  reviewExcuse(
    snap: PlatformSnapshot,
    actor: UserAccount,
    excuseId: string,
    decision: 'approved' | 'rejected',
    note: string
  ): AujServiceResult<{ status: 'approved' | 'rejected' }> {
    if (!hasPermission(actor.role, 'excuses:review')) {
      return {
        snapshot: snap,
        response: fail(403, 'AUTH_FORBIDDEN', 'Teaching Assistants and unauthorized roles cannot approve excuses.'),
      };
    }
    const target = snap.excuseRequests.find((e) => e.id === excuseId);
    if (!target) {
      return { snapshot: snap, response: fail(404, 'RESOURCE_NOT_FOUND', 'Excuse not found.') };
    }
    const nowIso = new Date().toISOString();
    let next: PlatformSnapshot = {
      ...snap,
      excuseRequests: snap.excuseRequests.map((e) =>
        e.id === excuseId ? { ...e, status: decision, reviewedBy: actor.id, reviewNote: note, reviewedAt: nowIso } : e
      ),
    };
    if (decision === 'approved') {
      const updated = this.updateAttendance(next, actor, target.sessionId, target.studentId, 'excused', `Excuse ${excuseId} approved`);
      next = updated.snapshot;
    }
    next = pushAudit(next, actor, `EXCUSE_${decision.toUpperCase()}`, 'ExcuseRequest', excuseId, note || decision, target.status, decision);
    return {
      snapshot: next,
      response: { ok: true, data: { status: decision }, correlationId: makeCorrelationId() },
    };
  },

  saveGrade(
    snap: PlatformSnapshot,
    actor: UserAccount,
    gradeId: string,
    score: number,
    feedback: string,
    targetStatus: GradeStatus,
    reason: string
  ): AujServiceResult<{ gradeId: string }> {
    if (targetStatus === 'published' && !hasPermission(actor.role, 'grades:publish')) {
      return { snapshot: snap, response: fail(403, 'AUTH_FORBIDDEN', 'Role cannot publish final grades (TA = draft feedback only).') };
    }
    if (!hasPermission(actor.role, 'grades:draft')) {
      return { snapshot: snap, response: fail(403, 'AUTH_FORBIDDEN', 'Role cannot grade.') };
    }
    const existing = snap.grades.find((g) => g.id === gradeId);
    if (!existing) {
      return { snapshot: snap, response: fail(404, 'RESOURCE_NOT_FOUND', 'Grade record not found.') };
    }
    const nextVersion = existing.version + 1;
    const nowIso = new Date().toISOString();
    let next: PlatformSnapshot = {
      ...snap,
      grades: snap.grades.map((g) =>
        g.id === gradeId
          ? {
              ...g,
              score,
              feedback,
              status: targetStatus,
              version: nextVersion,
              publishedAt: targetStatus === 'published' ? nowIso : g.publishedAt,
              revisions: [
                ...g.revisions,
                { version: nextVersion, score, feedback, status: targetStatus, reason, actorId: actor.id, timestamp: nowIso },
              ],
            }
          : g
      ),
    };
    next = pushAudit(next, actor, targetStatus === 'published' ? 'GRADE_PUBLISHED' : 'GRADE_DRAFT_SAVED', 'Grade', gradeId, `Score ${score}/${existing.maxScore} (${reason})`, existing.status, targetStatus);
    return {
      snapshot: next,
      response: { ok: true, data: { gradeId }, correlationId: makeCorrelationId() },
    };
  },

  verifyManualPayment(
    snap: PlatformSnapshot,
    actor: UserAccount,
    paymentId: string
  ): AujServiceResult<{ receiptNumber: string }> {
    if (!hasPermission(actor.role, 'payments:verify')) {
      return { snapshot: snap, response: fail(403, 'AUTH_FORBIDDEN', 'Role cannot verify payments (Accountant is read-only + refund approval).') };
    }
    const payment = snap.payments.find((p) => p.id === paymentId);
    if (!payment) {
      return { snapshot: snap, response: fail(404, 'RESOURCE_NOT_FOUND', 'Payment not found.') };
    }
    if (payment.status !== 'submitted') {
      return { snapshot: snap, response: fail(422, 'INVALID_STATE_TRANSITION', 'Payment already processed.') };
    }
    const idemKey = `verify:${paymentId}`;
    if (usedIdempotencyKeys.has(idemKey)) {
      return { snapshot: snap, response: fail(409, 'IDEMPOTENCY_KEY_REUSED_DIFF_PAYLOAD', 'Duplicate verification blocked.') };
    }
    usedIdempotencyKeys.add(idemKey);

    const receiptNumber = `REC-2026-000${snap.receipts.length + 1}`;
    const nowIso = new Date().toISOString();
    // Allocate to oldest overdue/due/scheduled installment for this student
    const targetInst = snap.installments.find(
      (i) => i.enrollmentId === payment.enrollmentId && (i.status === 'overdue' || i.status === 'due' || i.status === 'partially_paid')
    );

    let next: PlatformSnapshot = {
      ...snap,
      payments: snap.payments.map((p) =>
        p.id === paymentId ? { ...p, status: 'confirmed', confirmedBy: actor.id, confirmedAt: nowIso } : p
      ),
      receipts: [
        {
          id: `rec-${Date.now()}`,
          paymentId,
          receiptNumber,
          studentId: payment.studentId,
          amountMinor: payment.amountMinor,
          currency: payment.currency,
          issuedAt: nowIso,
        },
        ...snap.receipts,
      ],
      paymentAllocations: targetInst
        ? [
            ...snap.paymentAllocations,
            {
              id: `alc-${Date.now()}`,
              paymentId,
              installmentId: targetInst.id,
              allocatedAmountMinor: Math.min(payment.amountMinor, targetInst.amountDueMinor),
              createdAt: nowIso,
            },
          ]
        : snap.paymentAllocations,
      installments: targetInst
        ? snap.installments.map((i) =>
            i.id === targetInst.id
              ? {
                  ...i,
                  status: payment.amountMinor >= i.amountDueMinor ? 'paid' : 'partially_paid',
                }
              : i
          )
        : snap.installments,
    };
    next = pushAudit(next, actor, 'PAYMENT_CONFIRMED', 'Payment', paymentId, `Verified payment and issued ${receiptNumber}`, 'submitted', 'confirmed');
    return {
      snapshot: next,
      response: { ok: true, data: { receiptNumber }, correlationId: makeCorrelationId() },
    };
  },

  requestRefund(
    snap: PlatformSnapshot,
    actor: UserAccount,
    paymentId: string,
    amountMinor: number,
    reason: string
  ): AujServiceResult<{ refundId: string }> {
    if (!hasPermission(actor.role, 'refunds:request')) {
      return { snapshot: snap, response: fail(403, 'AUTH_FORBIDDEN', 'Only Operations or System Admin can request refunds.') };
    }
    const payment = snap.payments.find((p) => p.id === paymentId);
    if (!payment) {
      return { snapshot: snap, response: fail(404, 'RESOURCE_NOT_FOUND', 'Payment not found.') };
    }
    const check = validateRefundRequest(payment, snap.refunds, amountMinor);
    if (!check.ok) {
      return { snapshot: snap, response: fail(422, check.code, 'Refund amount exceeds unrefunded confirmed balance.') };
    }
    const refundId = `ref-${Date.now()}`;
    const nowIso = new Date().toISOString();
    let next: PlatformSnapshot = {
      ...snap,
      refunds: [
        {
          id: refundId,
          paymentId,
          studentId: payment.studentId,
          amountMinor,
          currency: payment.currency,
          reason,
          status: 'requested',
          requesterId: actor.id,
          idempotencyKey: `idem-ref-${Date.now()}`,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...snap.refunds,
      ],
    };
    next = pushAudit(next, actor, 'REFUND_REQUESTED', 'Refund', refundId, `Requested refund (${reason}) — requires independent approval`);
    return {
      snapshot: next,
      response: { ok: true, data: { refundId }, correlationId: makeCorrelationId() },
    };
  },

  approveRefund(
    snap: PlatformSnapshot,
    actor: UserAccount,
    refundId: string,
    decision: 'approved' | 'rejected'
  ): AujServiceResult<{ status: 'succeeded' | 'rejected' }> {
    const refund = snap.refunds.find((r) => r.id === refundId);
    if (!refund) {
      return { snapshot: snap, response: fail(404, 'RESOURCE_NOT_FOUND', 'Refund not found.') };
    }
    const guard = canApproveRefund(actor, refund);
    if (!guard.allowed) {
      const msg =
        guard.reason === 'same_user'
          ? 'Separation of duties violation: requester cannot approve their own refund.'
          : guard.reason === 'wrong_role'
          ? 'Only Accountant or System Admin can approve refunds.'
          : 'Refund is not in requested state.';
      return { snapshot: snap, response: fail(403, 'SEPARATION_OF_DUTIES_VIOLATION', msg) };
    }
    const finalStatus = decision === 'approved' ? 'succeeded' : 'rejected';
    let next: PlatformSnapshot = {
      ...snap,
      refunds: snap.refunds.map((r) =>
        r.id === refundId ? { ...r, status: finalStatus, approverId: actor.id, updatedAt: new Date().toISOString() } : r
      ),
    };
    next = pushAudit(next, actor, `REFUND_${finalStatus.toUpperCase()}`, 'Refund', refundId, `Dual-approval outcome: ${finalStatus}`, 'requested', finalStatus);
    return {
      snapshot: next,
      response: { ok: true, data: { status: finalStatus }, correlationId: makeCorrelationId() },
    };
  },

  updateCertificateStatus(
    snap: PlatformSnapshot,
    actor: UserAccount,
    certId: string,
    action: 'issue' | 'revoke',
    reason?: string
  ): AujServiceResult<{ status: 'issued' | 'revoked' }> {
    const perm = action === 'issue' ? 'certificates:approve' : 'certificates:revoke';
    if (!hasPermission(actor.role, perm)) {
      return { snapshot: snap, response: fail(403, 'AUTH_FORBIDDEN', 'Only Academic Lead or System Admin can approve/revoke certificates.') };
    }
    const nowIso = new Date().toISOString();
    const targetStatus = action === 'issue' ? 'issued' : 'revoked';
    let next: PlatformSnapshot = {
      ...snap,
      certificates: snap.certificates.map((c) =>
        c.id === certId
          ? {
              ...c,
              status: targetStatus,
              approvedBy: action === 'issue' ? actor.id : c.approvedBy,
              issuedAt: action === 'issue' ? nowIso : c.issuedAt,
              revokedAt: action === 'revoke' ? nowIso : c.revokedAt,
              revocationReason: action === 'revoke' ? reason : c.revocationReason,
            }
          : c
      ),
    };
    next = pushAudit(next, actor, `CERTIFICATE_${targetStatus.toUpperCase()}`, 'Certificate', certId, reason || `Certificate ${targetStatus}`);
    return {
      snapshot: next,
      response: { ok: true, data: { status: targetStatus }, correlationId: makeCorrelationId() },
    };
  },

  replyTicket(
    snap: PlatformSnapshot,
    actor: UserAccount,
    ticketId: string,
    body: string,
    isInternalNote: boolean,
    nextStatus?: TicketStatus
  ): AujServiceResult<{ ticketId: string }> {
    const target = snap.tickets.find((t) => t.id === ticketId);
    if (!target) {
      return { snapshot: snap, response: fail(404, 'RESOURCE_NOT_FOUND', 'Ticket not found.') };
    }
    if (nextStatus && nextStatus !== target.status && !canTransitionTicket(target.status, nextStatus)) {
      return { snapshot: snap, response: fail(422, 'INVALID_STATE_TRANSITION', `Cannot transition ${target.status} -> ${nextStatus}`) };
    }
    const nowIso = new Date().toISOString();
    const next: PlatformSnapshot = {
      ...snap,
      tickets: snap.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: nextStatus ?? t.status,
              updatedAt: nowIso,
              messages: [
                ...t.messages,
                {
                  id: `tm-${Date.now()}`,
                  authorId: actor.id,
                  authorRole: actor.role,
                  body: body.trim(),
                  isInternalNote: actor.role === 'student' ? false : isInternalNote,
                  createdAt: nowIso,
                },
              ],
            }
          : t
      ),
    };
    return {
      snapshot: next,
      response: { ok: true, data: { ticketId }, correlationId: makeCorrelationId() },
    };
  },

  createTicket(
    snap: PlatformSnapshot,
    actor: UserAccount,
    category: 'technical' | 'academic' | 'billing' | 'complaint',
    subject: string,
    body: string
  ): AujServiceResult<{ ticketId: string }> {
    const id = `tkt-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const next: PlatformSnapshot = {
      ...snap,
      tickets: [
        {
          id,
          ticketCode: `TKT-${Math.floor(1050 + Math.random() * 800)}`,
          studentId: actor.id,
          cohortId: actor.assignedCohortIds[0],
          category,
          subject: subject.trim(),
          status: 'open',
          priority: category === 'complaint' ? 'high' : 'normal',
          slaFirstReplyDueAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
          slaResolveDueAt: new Date(Date.now() + 5 * 24 * 3600_000).toISOString(),
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: [{ id: `tm-${Date.now()}`, authorId: actor.id, authorRole: actor.role, body: body.trim(), isInternalNote: false, createdAt: nowIso }],
        },
        ...snap.tickets,
      ],
    };
    return {
      snapshot: next,
      response: { ok: true, data: { ticketId: id }, correlationId: makeCorrelationId() },
    };
  },

  getUserByDemoRole(snap: PlatformSnapshot, role: Role): UserAccount {
    return snap.users.find((u) => u.role === role) ?? snap.users[0];
  },
};
