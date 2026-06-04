// Hierarki error sesuai bagian "Error Handling" di design.md.
// Setiap error class memetakan ke HTTP status yang stabil. Komponen aplikasi
// (Next.js handler atau Insforge Function) memetakan ke response.

export type ErrorCode =
  | "VALIDATION"
  | "NOT_FOUND"
  | "CONFLICT"
  | "TENANT_MISMATCH"
  | "QUOTA_EXCEEDED"
  | "INVALID_TRANSITION"
  | "INVALID_SIGNATURE"
  | "RATE_LIMIT"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "INTERNAL";

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly httpStatus: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: ErrorCode,
    message: string,
    httpStatus: number,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super("VALIDATION", message, 400, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    // 404 alih-alih 403 untuk mencegah enumerasi tenant.
    super("NOT_FOUND", message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super("CONFLICT", message, 409, details);
  }
}

export class TenantMismatchError extends AppError {
  constructor(attemptedTenantId: string, currentTenantId: string) {
    super(
      "TENANT_MISMATCH",
      "Akses lintas tenant ditolak",
      404, // sengaja 404, bukan 403 (defense against enumeration)
      { attemptedTenantId, currentTenantId },
    );
  }
}

export class QuotaExceededError extends AppError {
  constructor(resource: string, limit: number) {
    super(
      "QUOTA_EXCEEDED",
      `Kuota ${resource} terlampaui (limit: ${limit})`,
      409,
      { resource, limit },
    );
  }
}

export class InvalidTransitionError extends AppError {
  constructor(fromStatus: string, event: string) {
    super(
      "INVALID_TRANSITION",
      `Transisi tidak diizinkan: ${fromStatus} -> event ${event}`,
      409,
      { fromStatus, event },
    );
  }
}

export class InvalidSignatureError extends AppError {
  constructor(provider: string) {
    super("INVALID_SIGNATURE", `Webhook signature tidak valid: ${provider}`, 401);
  }
}

export class RateLimitError extends AppError {
  constructor(retryAfterSeconds: number) {
    super("RATE_LIMIT", "Terlalu banyak permintaan", 429, { retryAfterSeconds });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Tidak terautentikasi") {
    super("UNAUTHORIZED", message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Akses ditolak") {
    super("FORBIDDEN", message, 403);
  }
}
