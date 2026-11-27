/**
 * Supported PII entity categories detected by the PRIVY engine.
 */
export const EntityType = {
  EMAIL: 'EMAIL',
  PHONE: 'PHONE',
  IPV4: 'IPV4',
  PAN: 'PAN',
  AADHAAR: 'AADHAAR',
  CREDIT_CARD: 'CREDIT_CARD',
} as const;

export type EntityType = (typeof EntityType)[keyof typeof EntityType];

/**
 * All supported entity types in canonical order.
 */
export const ALL_ENTITY_TYPES: readonly EntityType[] = [
  EntityType.EMAIL,
  EntityType.PHONE,
  EntityType.IPV4,
  EntityType.PAN,
  EntityType.AADHAAR,
  EntityType.CREDIT_CARD,
];

/**
 * Redaction strategies supported by the sanitization engine.
 */
export const RedactionMode = {
  FULL_MASK: 'FULL_MASK',
  PARTIAL_MASK: 'PARTIAL_MASK',
  PSEUDONYMIZE: 'PSEUDONYMIZE',
} as const;

export type RedactionMode = (typeof RedactionMode)[keyof typeof RedactionMode];

/**
 * Match metadata returned by the detector.
 * Intentionally excludes raw matched text so sensitive data is never retained.
 */
export interface PiiMatch {
  readonly type: EntityType;
  readonly start: number;
  readonly end: number;
}

/**
 * Record describing one applied redaction without retaining raw sensitive text.
 */
export interface RedactionRecord {
  readonly type: EntityType;
  readonly start: number;
  readonly end: number;
  readonly replacement: string;
}

/**
 * Per-entity match counts.
 */
export type EntityCounts = Record<EntityType, number>;

/**
 * Options controlling PII detection.
 */
export interface DetectOptions {
  readonly enabledTypes?: readonly EntityType[];
}

/**
 * In-memory, non-persistent session for consistent pseudonymization.
 */
export interface PseudonymSession {
  getOrCreate(type: EntityType, rawValue: string): string;
  getCount(type: EntityType): number;
  getCounts(): EntityCounts;
  clear(): void;
}

/**
 * Options controlling text sanitization.
 */
export interface SanitizeOptions extends DetectOptions {
  readonly mode?: RedactionMode;
  readonly session?: PseudonymSession;
}

/**
 * Result returned by text redaction and sanitization functions.
 */
export interface SanitizeResult {
  readonly sanitizedText: string;
  readonly matches: readonly RedactionRecord[];
  readonly counts: EntityCounts;
  readonly totalMatches: number;
}

/**
 * Options controlling CSV sanitization.
 */
export interface CsvSanitizeOptions extends SanitizeOptions {
  readonly delimiter?: string;
  readonly skipHeader?: boolean;
}

/**
 * Result returned by CSV sanitization.
 */
export interface CsvSanitizeResult {
  readonly sanitizedCsv: string;
  readonly counts: EntityCounts;
  readonly totalMatches: number;
  readonly rowCount: number;
}
