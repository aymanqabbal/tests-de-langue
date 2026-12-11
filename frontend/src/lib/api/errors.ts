import axios from "axios";

export type Violation = {
  propertyPath: string;
  message: string;
  /** Stable code of the rule, when the API sends one (e.g. "session_in_the_past") */
  code?: string;
};

/**
 * Every failed API call ends up as an ApiError: built from the API's
 * problem+json body when there is one, with a synthetic code otherwise
 * (network_error, timeout...). Components switch on `code`, never on messages.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly violations: Violation[];

  constructor(status: number, code: string, detail: string, violations: Violation[] = []) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.violations = violations;
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (!axios.isAxiosError(error)) {
    return new ApiError(0, "unknown_error", error instanceof Error ? error.message : String(error));
  }
  if (axios.isCancel(error)) {
    return new ApiError(0, "aborted", error.message);
  }
  if (!error.response) {
    const timedOut = error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";
    return new ApiError(0, timedOut ? "timeout" : "network_error", error.message);
  }

  const { status, data } = error.response;
  const body = isRecord(data) ? data : {};

  return new ApiError(
    status,
    typeof body.code === "string" ? body.code : "http_error",
    typeof body.detail === "string" ? body.detail : error.message,
    parseViolations(body.violations),
  );
}

/** The given form fields that the API reported as invalid */
export function violationFields<Field extends string>(error: ApiError, fields: readonly Field[]): Field[] {
  return fields.filter((field) => error.violations.some((violation) => violation.propertyPath === field));
}

function parseViolations(value: unknown): Violation[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item): Violation[] => {
    if (!isRecord(item) || typeof item.propertyPath !== "string" || typeof item.message !== "string") {
      return [];
    }
    const violation: Violation = { propertyPath: item.propertyPath, message: item.message };
    if (typeof item.code === "string") {
      violation.code = item.code;
    }

    return [violation];
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
