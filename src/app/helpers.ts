import { EntityType, RedactionMode, type PiiMatch } from '../types.ts';

export type InputSourceType = 'text' | 'txt' | 'csv';

export interface HighlightSegment {
  readonly text: string;
  readonly entityType: EntityType | null;
}

export interface AuditLogEntry {
  readonly id: number;
  readonly timestamp: string;
  readonly activity: string;
  readonly mode: RedactionMode;
  readonly entityCount: number;
}

export const ENTITY_LABELS: Record<EntityType, string> = {
  [EntityType.EMAIL]: 'Email',
  [EntityType.PHONE]: 'Phone',
  [EntityType.IPV4]: 'IPv4',
  [EntityType.PAN]: 'PAN',
  [EntityType.AADHAAR]: 'Aadhaar',
  [EntityType.CREDIT_CARD]: 'Credit Card',
};

export const MODE_LABELS: Record<RedactionMode, string> = {
  [RedactionMode.FULL_MASK]: 'Full Mask',
  [RedactionMode.PARTIAL_MASK]: 'Partial Mask',
  [RedactionMode.PSEUDONYMIZE]: 'Pseudonymization',
};

export const MODE_DESCRIPTIONS: Record<RedactionMode, string> = {
  [RedactionMode.FULL_MASK]: 'Replaces every match with [REDACTED].',
  [RedactionMode.PARTIAL_MASK]: 'Masks sensitive prefixes while preserving last 4 digits where applicable.',
  [RedactionMode.PSEUDONYMIZE]: 'Assigns deterministic session tokens (USER_01, PHONE_01...) for recurring entities.',
};

export const SAMPLE_TEXT = `Customer Support Escalation (Synthetic Data)
Primary User: ananya.sharma@example.in | Backup: dev.ops@acme-corp.co.in
Repeat User: ananya.sharma@example.in
Phone: +91-98765-43210 (alt format: 9876543210, landline: 011-23456789)
Client IP: 192.168.1.42 | Edge Node: 10.24.8.15
PAN: ABCDE1234F | Aadhaar: 2345 6789 0123
Test Card: 4532-0151-1283-0366 (same card: 4532 0151 1283 0366)`;

/**
 * Splits text into plain and entity-highlighted segments using non-overlapping matches.
 */
export function buildHighlightSegments(
  text: string,
  matches: readonly PiiMatch[]
): HighlightSegment[] {
  if (text.length === 0) {
    return [];
  }
  if (matches.length === 0) {
    return [{ text, entityType: null }];
  }

  const ordered = [...matches].sort((a, b) => a.start - b.start || a.end - b.end);
  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const match of ordered) {
    if (match.start < cursor || match.end > text.length) {
      continue;
    }
    if (match.start > cursor) {
      segments.push({ text: text.slice(cursor, match.start), entityType: null });
    }
    segments.push({
      text: text.slice(match.start, match.end),
      entityType: match.type,
    });
    cursor = match.end;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), entityType: null });
  }

  return segments;
}

/**
 * Generates a meaningful sanitized download filename preserving base name when uploaded.
 */
export function buildDownloadFilename(
  uploadedFileName: string | null,
  extension: 'txt' | 'csv',
  mode: RedactionMode
): string {
  const modeSlug = mode.toLowerCase();
  if (uploadedFileName === null || uploadedFileName.trim().length === 0) {
    return `privy-sanitized-${modeSlug}.${extension}`;
  }

  const trimmed = uploadedFileName.trim();
  const dotIndex = trimmed.lastIndexOf('.');
  const base = dotIndex > 0 ? trimmed.slice(0, dotIndex) : trimmed;
  const safeBase = base.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'privy';
  return `${safeBase}-sanitized-${modeSlug}.${extension}`;
}

/**
 * Validates supported file extensions (.txt, .csv) and returns the detected source type or null.
 */
export function detectUploadedFileType(fileName: string): 'txt' | 'csv' | null {
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith('.csv')) {
    return 'csv';
  }
  if (lower.endsWith('.txt')) {
    return 'txt';
  }
  return null;
}

/**
 * Formats a local HH:MM:SS timestamp for the in-memory audit log.
 */
export function formatAuditTimestamp(date: Date = new Date()): string {
  return date.toLocaleTimeString('en-GB', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
