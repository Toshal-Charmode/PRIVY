import { isRepeatedDigitSequence, isValidLuhn } from './luhn.ts';
import {
  ALL_ENTITY_TYPES,
  EntityType,
  type DetectOptions,
  type PiiMatch,
} from './types.ts';

/**
 * Deterministic priority ranking for breaking equal-length overlap ties.
 * Higher number wins when two overlapping matches have identical span length.
 */
const ENTITY_PRIORITY: Record<EntityType, number> = {
  [EntityType.EMAIL]: 6,
  [EntityType.CREDIT_CARD]: 5,
  [EntityType.PAN]: 4,
  [EntityType.IPV4]: 3,
  [EntityType.PHONE]: 2,
  [EntityType.AADHAAR]: 1,
};

const EMAIL_CANDIDATE_RE =
  /(?<![A-Za-z0-9._%+@-])([A-Za-z0-9][A-Za-z0-9._%+-]{0,63}@[A-Za-z0-9.-]+\.[A-Za-z]{2,63})(?![A-Za-z0-9-]|\.[A-Za-z0-9])/g;

const IPV4_CANDIDATE_RE =
  /(?<![A-Za-z0-9.])(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})(?![A-Za-z0-9]|\.\d)/g;

const PAN_CANDIDATE_RE = /(?<![A-Za-z0-9])([A-Z]{5}\d{4}[A-Z])(?![A-Za-z0-9])/g;

const AADHAAR_CANDIDATE_RE =
  /(?<![\dA-Za-z])(?<!\d-)(?<!\d\.)(?:[2-9]\d{11}|[2-9]\d{3} \d{4} \d{4}|[2-9]\d{3}-\d{4}-\d{4})(?![\dA-Za-z])(?!\.\d)(?!-\d)/g;

const CREDIT_CARD_CANDIDATE_RE =
  /(?<![\dA-Za-z.])(?<!\d-)(?:\d{13,19}|\d{4}(?: \d{4}){3}(?: \d{3})?|\d{4}(?:-\d{4}){3}(?:-\d{3})?|\d{4} \d{6} \d{4,5}|\d{4}-\d{6}-\d{4,5})(?![\dA-Za-z])(?!\.\d)(?!-\d)/g;

const INDIAN_MOBILE_CANDIDATE_RE =
  /(?<![\dA-Za-z+])(?<!\d-)(?<!\d\.)(?:(?:\(\+91\)|\+91|0091|91|0)[ -]?)?(?:[6-9]\d{9}|[6-9]\d{4} \d{5}|[6-9]\d{4}-\d{5}|[6-9]\d{3} \d{3} \d{3}|[6-9]\d{3}-\d{3}-\d{3}|[6-9]\d{2} \d{3} \d{4}|[6-9]\d{2}-\d{3}-\d{4})(?![\dA-Za-z])(?!\.\d)(?!-\d)/g;

const INDIAN_LANDLINE_CANDIDATE_RE =
  /(?<![\dA-Za-z+])(?<!\d-)(?<!\d\.)(?:(?:\(\+91\)|\+91|0091)[ -]?|0[ -]?)(?:[1-9]\d{1,3} \d{6,8}|[1-9]\d{1,3}-\d{6,8})(?![\dA-Za-z])(?!\.\d)(?!-\d)/g;

/**
 * Validates email structure beyond the coarse candidate regex
 * (no consecutive dots, valid domain labels, alphabetic TLD).
 */
function isValidEmailCandidate(email: string): boolean {
  const atIndex = email.indexOf('@');
  if (atIndex <= 0 || atIndex !== email.lastIndexOf('@')) {
    return false;
  }

  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);

  if (local.length === 0 || local.length > 64) {
    return false;
  }
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return false;
  }

  if (domain.length < 3 || domain.length > 255 || domain.includes('..')) {
    return false;
  }

  const labels = domain.split('.');
  if (labels.length < 2) {
    return false;
  }

  const tld = labels[labels.length - 1];
  if (tld === undefined || !/^[A-Za-z]{2,63}$/.test(tld)) {
    return false;
  }

  for (let i = 0; i < labels.length - 1; i++) {
    const label = labels[i];
    if (
      label === undefined ||
      !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label)
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Validates that an IPv4 string has 4 octets in 0..255 with no leading zeros.
 */
export function isValidIpv4(candidate: string): boolean {
  const octets = candidate.split('.');
  if (octets.length !== 4) {
    return false;
  }
  for (const octet of octets) {
    if (!/^(?:0|[1-9]\d{0,2})$/.test(octet)) {
      return false;
    }
    if (Number(octet) > 255) {
      return false;
    }
  }
  return true;
}

/**
 * Validates Indian landline candidate length (10 digits after country/trunk prefix).
 */
function isValidIndianLandline(candidate: string): boolean {
  let digits = candidate.replace(/\D/g, '');
  if (digits.startsWith('0091')) {
    digits = digits.slice(4);
  } else if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.length === 10 && /^[1-9]\d{9}$/.test(digits);
}

function collectRegexMatches(
  text: string,
  regex: RegExp,
  type: EntityType,
  validate?: (value: string) => boolean
): PiiMatch[] {
  const matches: PiiMatch[] = [];
  regex.lastIndex = 0;

  let result: RegExpExecArray | null;
  while ((result = regex.exec(text)) !== null) {
    const value = result[0];
    if (validate !== undefined && !validate(value)) {
      continue;
    }
    matches.push({
      type,
      start: result.index,
      end: result.index + value.length,
    });
  }

  return matches;
}

/**
 * Resolves overlapping candidates deterministically:
 * 1. Longer span wins (more specific match).
 * 2. Higher entity priority breaks equal-length ties.
 * 3. Earlier start index breaks remaining ties.
 * 4. Type name breaks identical tie fallback.
 * Returns accepted non-overlapping matches sorted left-to-right.
 */
export function resolveOverlaps(candidates: readonly PiiMatch[]): PiiMatch[] {
  if (candidates.length <= 1) {
    return [...candidates];
  }

  const ranked = [...candidates].sort((a, b) => {
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) {
      return lenDiff;
    }
    const prioDiff = ENTITY_PRIORITY[b.type] - ENTITY_PRIORITY[a.type];
    if (prioDiff !== 0) {
      return prioDiff;
    }
    const startDiff = a.start - b.start;
    if (startDiff !== 0) {
      return startDiff;
    }
    return a.type.localeCompare(b.type);
  });

  const accepted: PiiMatch[] = [];

  for (const candidate of ranked) {
    let overlaps = false;
    for (const existing of accepted) {
      if (candidate.start < existing.end && existing.start < candidate.end) {
        overlaps = true;
        break;
      }
    }
    if (!overlaps) {
      accepted.push(candidate);
    }
  }

  accepted.sort((a, b) => a.start - b.start || a.end - b.end);
  return accepted;
}

/**
 * Detects PII entities in the input text without retaining raw sensitive substrings.
 * Returns deterministic, non-overlapping matches sorted by start offset.
 */
export function detectPii(text: string, options: DetectOptions = {}): PiiMatch[] {
  if (text.length === 0) {
    return [];
  }

  const enabled = new Set<EntityType>(options.enabledTypes ?? ALL_ENTITY_TYPES);
  const candidates: PiiMatch[] = [];

  if (enabled.has(EntityType.EMAIL)) {
    candidates.push(
      ...collectRegexMatches(text, EMAIL_CANDIDATE_RE, EntityType.EMAIL, isValidEmailCandidate)
    );
  }

  if (enabled.has(EntityType.IPV4)) {
    candidates.push(
      ...collectRegexMatches(text, IPV4_CANDIDATE_RE, EntityType.IPV4, isValidIpv4)
    );
  }

  if (enabled.has(EntityType.PAN)) {
    candidates.push(...collectRegexMatches(text, PAN_CANDIDATE_RE, EntityType.PAN));
  }

  if (enabled.has(EntityType.AADHAAR)) {
    candidates.push(
      ...collectRegexMatches(text, AADHAAR_CANDIDATE_RE, EntityType.AADHAAR, (value) => {
        const digits = value.replace(/\D/g, '');
        return digits.length === 12 && !isRepeatedDigitSequence(digits);
      })
    );
  }

  if (enabled.has(EntityType.CREDIT_CARD)) {
    candidates.push(
      ...collectRegexMatches(text, CREDIT_CARD_CANDIDATE_RE, EntityType.CREDIT_CARD, (value) =>
        isValidLuhn(value)
      )
    );
  }

  if (enabled.has(EntityType.PHONE)) {
    candidates.push(
      ...collectRegexMatches(text, INDIAN_MOBILE_CANDIDATE_RE, EntityType.PHONE),
      ...collectRegexMatches(
        text,
        INDIAN_LANDLINE_CANDIDATE_RE,
        EntityType.PHONE,
        isValidIndianLandline
      )
    );
  }

  return resolveOverlaps(candidates);
}
