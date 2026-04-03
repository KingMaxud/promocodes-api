export type ErrorType =
	| "NOT_FOUND"
	| "VALIDATION"
	| "CONFLICT"
	| "EXPIRED"
	| "LIMIT_EXCEEDED"
	| "INTERNAL";

export class DomainError {
	constructor(
		public readonly type: ErrorType,
		public readonly message: string,
		public readonly detail?: unknown,
	) {}

	static notFound(msg = "Resource not found") {
		return new DomainError("NOT_FOUND", msg);
	}

	static validation(msg: string, detail?: unknown) {
		return new DomainError("VALIDATION", msg, detail);
	}

	static conflict(msg: string) {
		return new DomainError("CONFLICT", msg);
	}

	static expired(msg = "Promo code has expired") {
		return new DomainError("EXPIRED", msg);
	}

	static limitExceeded(msg = "Usage limit reached") {
		return new DomainError("LIMIT_EXCEEDED", msg);
	}

	static internal(msg = "Internal server error") {
		return new DomainError("INTERNAL", msg);
	}
}
