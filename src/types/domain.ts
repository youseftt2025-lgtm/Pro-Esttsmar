/**
 * AUJ Educational Platform — Canonical Domain Types & State Machines
 * Aligned with AUJ System Handbook v4.0 (Addendum Section 4) and AUJ-DOC-02 (49 Entities).
 * Note: This module has ZERO dependency on React, Prisma, NestJS, or browser APIs.
 */

export type Locale = 'ar' | 'en';

export type Role =
  | 'system_admin'
  | 'academic_lead'
  | 'instructor'
  | 'ta'
  | 'operations'
  | 'marketing'
  | 'accountant'
  | 'student';

export type PermissionKey =
  | 'invite:create'
  | 'students:read'
  | 'students:write'
  | 'tracks:read'
  | 'tracks:write'
  | 'cohorts:read'
  | 'cohorts:write'
  | 'attendance:read'
  | 'attendance:write'
  | 'excuses:review'
  | 'excuses:submit'
  | 'assignments:manage'
  | 'assignments:submit'
  | 'grades:draft'
  | 'grades:publish'
  | 'grades:read_own'
  | 'projects:evaluate'
  | 'tickets:read'
  | 'tickets:manage'
  | 'tickets:create'
  | 'questions:read'
  | 'questions:moderate'
  | 'questions:post'
  | 'finance:read'
  | 'finance:read_own'
  | 'payments:verify'
  | 'refunds:request'
  | 'refunds:approve'
  | 'announcements:read'
  | 'announcements:write'
  | 'certificates:read'
  | 'certificates:prep'
  | 'certificates:approve'
  | 'certificates:revoke'
  | 'leads:read'
  | 'leads:write'
  | 'reports:academic'
  | 'reports:ops'
  | 'reports:marketing'
  | 'reports:finance'
  | 'users:manage'
  | 'audit:read'
  | 'system:monitor'
  | 'settings:manage';

// Independent canonical lifecycles (Handbook v4.0 Addendum Sec 4)
export type AccountStatus = 'invited' | 'active' | 'suspended' | 'archived';
export type WaitlistLeadStatus = 'new' | 'contacted' | 'qualified' | 'converted' | 'rejected' | 'withdrawn';
export type EnrollmentStatus =
  | 'draft'
  | 'pending_payment'
  | 'pending_activation'
  | 'active'
  | 'paused'
  | 'completed'
  | 'withdrawn'
  | 'failed';
export type CohortStatus = 'planned' | 'registration' | 'running' | 'finished' | 'archived' | 'cancelled';
export type SessionStatus = 'scheduled' | 'held' | 'cancelled' | 'makeup';
export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';
export type ExcuseStatus = 'pending' | 'approved' | 'rejected';
export type InstallmentStatus = 'scheduled' | 'due' | 'paid' | 'partially_paid' | 'overdue' | 'waived' | 'cancelled';
export type PaymentStatus = 'created' | 'submitted' | 'processing' | 'confirmed' | 'failed' | 'cancelled';
export type PaymentMethod = 'bank_transfer' | 'e_wallet' | 'cash' | 'online_gateway';
export type RefundStatus = 'requested' | 'approved' | 'processing' | 'succeeded' | 'failed' | 'rejected';
export type GradeStatus = 'draft' | 'published' | 'revised';
export type CertificateStatus = 'draft' | 'pending_approval' | 'issued' | 'revoked';
export type TicketStatus = 'open' | 'in_progress' | 'waiting_student' | 'resolved' | 'closed' | 'reopened';
export type QuestionStatus = 'open' | 'answered' | 'resolved';

export type TrackCategory = 'data' | 'web' | 'mobile';

export interface BilingualText {
  ar: string;
  en: string;
}

export interface UserAccount {
  id: string;
  userCode: string;
  fullName: string;
  fullNameAr: string;
  email: string;
  phone: string;
  role: Role;
  preferredLocale: Locale;
  accountStatus: AccountStatus;
  mfaEnabled: boolean;
  assignedCohortIds: string[];
  title?: BilingualText;
  createdAt: string;
  lastLoginAt?: string;
}

export interface ConsentRecord {
  id: string;
  userId: string;
  policyCode: 'recording' | 'showcase' | 'marketing' | 'terms' | 'privacy';
  policyVersion: string;
  granted: boolean;
  required: boolean;
  updatedAt: string;
}

export interface InvitationRecord {
  id: string;
  email: string;
  fullName: string;
  cohortId: string;
  tokenHash: string;
  expiresAt: string; // +72h
  reminderSentAt?: string;
  acceptedAt?: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  createdBy: string;
  createdAt: string;
}

export interface TrackModule {
  weeks: string;
  title: BilingualText;
  topics: BilingualText[];
  miniProject?: BilingualText;
}

export interface Track {
  id: string;
  slug: string;
  category: TrackCategory;
  level: 'beginner' | 'intermediate';
  title: BilingualText;
  summary: BilingualText;
  durationWeeks: number;
  totalHours: number;
  sessionsPerWeek: number;
  maxCohortSize: number; // up to 15 per handbook
  pricePlaceholder: BilingualText; // Unapproved placeholder per OD-BIZ-06 / AUJ-DOC-08
  certNote?: BilingualText;
  tools: string[];
  outcomes: BilingualText[];
  modules: TrackModule[];
  finalProject: BilingualText;
  isPublished: boolean;
}

export interface Cohort {
  id: string;
  code: string;
  trackId: string;
  status: CohortStatus;
  capacity: number;
  minLaunchSize: number;
  startDate: string; // ISO date
  endDate: string;
  scheduleSummary: BilingualText;
  instructorId: string;
  taId?: string;
  substituteInstructorId?: string;
  selfCheckInCode?: string;
}

export interface Enrollment {
  id: string;
  studentId: string;
  cohortId: string;
  status: EnrollmentStatus;
  academicEligible: boolean;
  financialCleared: boolean;
  deferralsUsed: number;
  enrolledAt: string;
  withdrawnAt?: string;
}

export interface WaitlistLead {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  trackId: string;
  status: WaitlistLeadStatus;
  source: string;
  utmCampaign?: string;
  utmMedium?: string;
  marketingConsent: boolean;
  notes: string;
  createdAt: string;
}

export interface ClassSession {
  id: string;
  cohortId: string;
  weekNumber: number;
  sessionNumber: number;
  title: BilingualText;
  status: SessionStatus;
  scheduledStartIso: string; // UTC ISO, displayed in Africa/Cairo
  durationMin: number;
  meetingUrl?: string;
  recordingUrl?: string;
  materials: Array<{ id: string; title: BilingualText; type: 'pdf' | 'xlsx' | 'notebook' | 'repo' | 'slides'; sizeLabel: string }>;
  makeupForSessionId?: string;
}

export interface AttendanceCorrection {
  previousStatus: AttendanceStatus;
  newStatus: AttendanceStatus;
  reason: string;
  actorId: string;
  timestamp: string;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  enrollmentId: string;
  studentId: string;
  status: AttendanceStatus;
  minutesLate: number;
  recordedBy: string;
  recordedAt: string;
  correctionHistory: AttendanceCorrection[];
}

export interface ExcuseRequest {
  id: string;
  sessionId: string;
  studentId: string;
  cohortId: string;
  reason: string;
  attachmentName?: string;
  status: ExcuseStatus;
  slaDueAt: string; // +48h
  reviewedBy?: string;
  reviewNote?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface AssignmentRubricItem {
  id: string;
  label: BilingualText;
  weightPercent: number;
}

export interface Assignment {
  id: string;
  cohortId: string;
  weekNumber: number;
  title: BilingualText;
  description: BilingualText;
  dueAtIso: string;
  maxScore: number; // integer basis e.g. 100
  rubric: AssignmentRubricItem[];
  isPublished: boolean;
}

export interface SubmissionVersion {
  attemptNo: number;
  submittedAtIso: string;
  isLate: boolean;
  usedGraceSubmission: boolean;
  linkUrl?: string;
  fileName?: string;
  notes?: string;
}

export interface GradeRevision {
  version: number;
  score: number;
  feedback: string;
  status: GradeStatus;
  reason: string;
  actorId: string;
  timestamp: string;
}

export interface GradeRecord {
  id: string;
  submissionId: string;
  assignmentId: string;
  studentId: string;
  cohortId: string;
  score: number;
  maxScore: number;
  feedback: string;
  status: GradeStatus; // REQ-BIZ-02: draft strictly hidden from students
  version: number;
  gradedBy: string;
  publishedAt?: string;
  revisions: GradeRevision[];
}

export interface Submission {
  id: string;
  assignmentId: string;
  enrollmentId: string;
  studentId: string;
  cohortId: string;
  versions: SubmissionVersion[];
  status: 'submitted' | 'late_submitted' | 'graded' | 'resubmitted';
}

export interface FinalProjectCommitteeScore {
  evaluatorId: string;
  evaluatorRole: 'track_instructor' | 'cross_track_instructor' | 'external_specialist';
  conflictDeclaredFree: boolean;
  scores: {
    problemFraming: number; // 25%
    technicalExecution: number; // 20%
    analysisAndClarity: number; // 20%
    solutionDesign: number; // 25%
    oralDefense: number; // 10%
  };
  comment: string;
}

export interface FinalProject {
  id: string;
  enrollmentId: string;
  studentId: string;
  cohortId: string;
  title: BilingualText;
  repoUrl?: string;
  demoUrl?: string;
  stage: 'proposal' | 'data_prep' | 'build' | 'draft_review' | 'oral_defense' | 'approved';
  defenseDateIso?: string;
  committeeEvaluations: FinalProjectCommitteeScore[];
  finalScore?: number; // out of 100
  status: 'in_progress' | 'under_review' | 'passed' | 'revision_required';
}

// Financial Ledger — integer minor units (piasters, 1 EGP = 100 piasters) to avoid float drift (REQ-FIN-02)
export interface Charge {
  id: string;
  enrollmentId: string;
  studentId: string;
  currency: 'EGP' | 'USD';
  grossAmountMinor: number;
  discountAmountMinor: number;
  netAmountMinor: number;
  isPlaceholderAmount: boolean;
  policySnapshot: string;
}

export interface Installment {
  id: string;
  chargeId: string;
  enrollmentId: string;
  studentId: string;
  sequenceNo: number;
  label: BilingualText;
  amountDueMinor: number;
  dueDate: string;
  status: InstallmentStatus;
  remindersSent: Array<'T-3' | 'T0' | 'T+3'>;
}

export interface PaymentAllocation {
  id: string;
  paymentId: string;
  installmentId: string;
  allocatedAmountMinor: number;
  createdAt: string;
}

export interface Payment {
  id: string;
  internalRef: string;
  externalRef?: string;
  enrollmentId: string;
  studentId: string;
  currency: 'EGP' | 'USD';
  amountMinor: number;
  method: PaymentMethod;
  status: PaymentStatus;
  proofFileName?: string;
  idempotencyKey: string;
  submittedBy: string;
  confirmedBy?: string;
  submittedAt: string;
  confirmedAt?: string;
  notes?: string;
}

export interface Refund {
  id: string;
  paymentId: string;
  studentId: string;
  amountMinor: number;
  currency: 'EGP' | 'USD';
  reason: string;
  status: RefundStatus;
  requesterId: string;
  approverId?: string;
  idempotencyKey: string;
  processorRef?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Receipt {
  id: string;
  paymentId: string;
  receiptNumber: string;
  studentId: string;
  amountMinor: number;
  currency: 'EGP' | 'USD';
  issuedAt: string;
}

export interface Certificate {
  id: string;
  certNumber: string;
  verifyToken: string;
  enrollmentId: string;
  studentId: string;
  cohortId: string;
  holderNameSnapshot: string;
  holderNameArSnapshot: string;
  trackTitleSnapshot: BilingualText;
  hoursSnapshot: number;
  status: CertificateStatus;
  publicShowcaseConsented: boolean;
  publicProjectUrl?: string;
  preparedBy?: string;
  approvedBy?: string;
  issuedAt?: string;
  revokedAt?: string;
  revocationReason?: string;
}

export interface TicketMessage {
  id: string;
  authorId: string;
  authorRole: Role;
  body: string;
  isInternalNote: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketCode: string;
  studentId: string;
  cohortId?: string;
  category: 'technical' | 'academic' | 'billing' | 'complaint';
  subject: string;
  status: TicketStatus;
  priority: 'normal' | 'high' | 'urgent';
  assignedTo?: string;
  slaFirstReplyDueAt: string;
  slaResolveDueAt: string;
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface QuestionAnswer {
  id: string;
  authorId: string;
  authorRole: Role;
  body: string;
  isOfficialAnswer: boolean;
  createdAt: string;
}

export interface QuestionPost {
  id: string;
  cohortId: string;
  authorId: string;
  title: string;
  body: string;
  tags: string[];
  status: QuestionStatus;
  isPinned: boolean;
  isHidden: boolean; // staff-only when true
  isDuplicateOf?: string;
  isFlagged: boolean;
  upvotes: number;
  answers: QuestionAnswer[];
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: BilingualText;
  body: BilingualText;
  targetScope: 'all' | 'cohort' | 'staff';
  targetCohortId?: string;
  channel: 'in_app' | 'email' | 'both';
  authorId: string;
  deliveredCount: number;
  failedCount: number;
  publishedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  category: 'session' | 'attendance' | 'assignment' | 'payment' | 'ticket' | 'certificate' | 'system';
  title: BilingualText;
  body: BilingualText;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string;
  actorRole: Role;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  beforeValue?: string;
  afterValue?: string;
  correlationId: string;
  createdAt: string;
}

export interface DataSubjectRequest {
  id: string;
  userId: string;
  type: 'access' | 'export' | 'correction' | 'erasure';
  status: 'received' | 'in_review' | 'completed';
  statutoryDueDate: string; // +6 working days ref (subject to legal counsel)
  requestedAt: string;
  notes?: string;
}

export interface PolicyDraft {
  code: string; // POL-01 .. POL-20
  title: BilingualText;
  audience: BilingualText;
  owner: string;
  status: 'pending_counsel' | 'draft_ready' | 'pending_qa';
  linkedDecisions: string[];
  summary: BilingualText;
  hasPlaceholders: boolean;
}

export interface OpenDecision {
  id: string; // OD-BIZ-01, etc.
  category: 'business' | 'finance' | 'ops' | 'security' | 'ux' | 'legal' | 'arch' | 'nfr' | 'data';
  title: BilingualText;
  owner: string;
  blocksLaunch: 'yes' | 'partial' | 'no';
  defaultUntilApproved: BilingualText;
}

export interface SecurityControlItem {
  id: string; // SEC-AUTH-001 .. SEC-CLIENT-001
  priority: 'P0' | 'P1' | 'P2';
  title: BilingualText;
  status: 'not_implemented' | 'demo_simulated' | 'not_tested';
  note: BilingualText;
}

export interface PlatformSnapshot {
  homepageCounter: {
    totalRegistered: number;
    currentlyStudying: number;
    tracksCount: number;
    isDemo: boolean;
  };
  tracks: Track[];
  cohorts: Cohort[];
  users: UserAccount[];
  invitations: InvitationRecord[];
  consents: ConsentRecord[];
  enrollments: Enrollment[];
  waitlistLeads: WaitlistLead[];
  sessions: ClassSession[];
  attendanceRecords: AttendanceRecord[];
  excuseRequests: ExcuseRequest[];
  assignments: Assignment[];
  submissions: Submission[];
  grades: GradeRecord[];
  finalProjects: FinalProject[];
  charges: Charge[];
  installments: Installment[];
  payments: Payment[];
  paymentAllocations: PaymentAllocation[];
  refunds: Refund[];
  receipts: Receipt[];
  certificates: Certificate[];
  tickets: SupportTicket[];
  questions: QuestionPost[];
  announcements: Announcement[];
  notifications: AppNotification[];
  auditLogs: AuditLogEntry[];
  dsrRequests: DataSubjectRequest[];
}
