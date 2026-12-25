/**
 * AUJ Educational Platform — Shared REST API Contracts (/api/v1)
 * Mirrors AUJ-DOC-03 (OpenAPI 3.1 contract specification).
 * Zero Prisma / NestJS / server SDK imports allowed here.
 */

export type ApiErrorCode =
  | 'AUTH_INVALID_CREDENTIALS'
  | 'AUTH_MFA_REQUIRED'
  | 'AUTH_SESSION_REVOKED'
  | 'AUTH_FORBIDDEN'
  | 'RESOURCE_NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'ENROLLMENT_DUPLICATE_ACTIVE'
  | 'ENROLLMENT_COHORT_FULL'
  | 'INVALID_STATE_TRANSITION'
  | 'REFUND_EXCEEDS_BALANCE'
  | 'SEPARATION_OF_DUTIES_VIOLATION'
  | 'IDEMPOTENCY_KEY_REUSED_DIFF_PAYLOAD'
  | 'INVITE_EXPIRED_OR_USED'
  | 'PASSWORD_POLICY_VIOLATION'
  | 'FILE_SCAN_NOT_CLEAN'
  | 'RATE_LIMIT_EXCEEDED'
  | 'INTERNAL_ERROR';

export interface ApiErrorEnvelope {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Array<{ field: string; issue: string }>;
    correlationId: string;
    timestamp: string;
  };
}

export interface ApiPaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number; // capped at 100 per AUJ-DOC-03
  total: number;
}

export interface PublicEnrolledCounterDto {
  totalRegistered: number;
  currentlyStudying: number;
  activeTracks: number;
  dataSource: 'demo' | 'live';
  updatedAt: string;
}

export interface PublicCertificateVerificationDto {
  status: 'issued' | 'revoked' | 'not_found';
  certNumber?: string;
  holderDisplayName?: string;
  trackTitle?: { ar: string; en: string };
  hoursCompleted?: number;
  issuedAt?: string;
  revokedAt?: string;
  publicProjectUrl?: string;
  accreditationNotice: { ar: string; en: string };
}

export interface CreateWaitlistLeadRequest {
  fullName: string;
  email: string;
  phone: string;
  trackId: string;
  marketingConsent: boolean;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

export interface AcceptInvitationRequest {
  token: string;
  password: string;
  preferredLocale: 'ar' | 'en';
  consents: {
    terms: boolean;
    privacy: boolean;
    recording: boolean;
    showcase: boolean;
    marketing: boolean;
  };
}

export interface CreateEnrollmentRequest {
  studentId: string;
  cohortId: string;
  idempotencyKey: string;
}

export interface RequestRefundPayload {
  paymentId: string;
  amountMinor: number;
  reason: string;
  idempotencyKey: string;
}

export interface ApiResult<T> {
  ok: true;
  data: T;
  correlationId: string;
}

export interface ApiFailure {
  ok: false;
  status: number;
  error: ApiErrorEnvelope['error'];
}

export type ApiResponse<T> = ApiResult<T> | ApiFailure;
