import { detectPii } from './detector.ts';
import {
  ALL_ENTITY_TYPES,
  EntityType,
  RedactionMode,
  type EntityCounts,
  type PiiMatch,
  type PseudonymSession,
  type RedactionRecord,
  type SanitizeOptions,
  type SanitizeResult,
} from './types.ts';

const PSEUDONYM_PREFIX: Record<EntityType, string> = {
  [EntityType.EMAIL]: 'USER',
  [EntityType.PHONE]: 'PHONE',
  [EntityType.IPV4]: 'IP',
  [EntityType.PAN]: 'PAN',
  [EntityType.AADHAAR]: 'AADHAAR',
  [EntityType.CREDIT_CARD]: 'CARD',
};

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const SHA256_H0 = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
]);

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

/**
 * Pure TypeScript synchronous SHA-256 hash returning lowercase hex.
 * Used with a per-session random salt so raw PII is never stored in session maps.
 */
function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, highBits, false);
  view.setUint32(paddedLen - 4, lowBits, false);

  const hash = new Uint32Array(SHA256_H0);
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const w15 = w[i - 15]!;
      const w2 = w[i - 2]!;
      const s0 = rotr(w15, 7) ^ rotr(w15, 18) ^ (w15 >>> 3);
      const s1 = rotr(w2, 17) ^ rotr(w2, 19) ^ (w2 >>> 10);
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0;
    }

    let a = hash[0]!;
    let b = hash[1]!;
    let c = hash[2]!;
    let d = hash[3]!;
    let e = hash[4]!;
    let f = hash[5]!;
    let g = hash[6]!;
    let h = hash[7]!;

    for (let i = 0; i < 64; i++) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + s1 + ch + SHA256_K[i]! + w[i]!) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    hash[0] = (hash[0]! + a) >>> 0;
    hash[1] = (hash[1]! + b) >>> 0;
    hash[2] = (hash[2]! + c) >>> 0;
    hash[3] = (hash[3]! + d) >>> 0;
    hash[4] = (hash[4]! + e) >>> 0;
    hash[5] = (hash[5]! + f) >>> 0;
    hash[6] = (hash[6]! + g) >>> 0;
    hash[7] = (hash[7]! + h) >>> 0;
  }

  let hex = '';
  for (let i = 0; i < hash.length; i++) {
    hex += hash[i]!.toString(16).padStart(8, '0');
  }
  return hex;
}

function generateSessionSalt(): string {
  const words = new Uint32Array(4);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(words);
  } else {
    for (let i = 0; i < words.length; i++) {
      words[i] = Math.floor(Math.random() * 0x100000000);
    }
  }
  return Array.from(words, (n) => n.toString(16).padStart(8, '0')).join('');
}

export function createEmptyCounts(): EntityCounts {
  return {
    [EntityType.EMAIL]: 0,
    [EntityType.PHONE]: 0,
    [EntityType.IPV4]: 0,
    [EntityType.PAN]: 0,
    [EntityType.AADHAAR]: 0,
    [EntityType.CREDIT_CARD]: 0,
  };
}

/**
 * Normalizes semantically identical variants (e.g. phone formatting or email casing)
 * before hashing so recurring identifiers receive consistent pseudonyms.
 */
function canonicalizeEntityValue(type: EntityType, rawValue: string): string {
  switch (type) {
    case EntityType.EMAIL:
      return rawValue.trim().toLowerCase();
    case EntityType.PAN:
      return rawValue.trim().toUpperCase();
    case EntityType.IPV4:
      return rawValue.trim();
    case EntityType.AADHAAR:
    case EntityType.CREDIT_CARD:
      return rawValue.replace(/\D/g, '');
    case EntityType.PHONE: {
      let digits = rawValue.replace(/\D/g, '');
      if (digits.startsWith('0091') && digits.length === 14) {
        digits = digits.slice(4);
      } else if (digits.startsWith('91') && digits.length === 12) {
        digits = digits.slice(2);
      } else if (digits.startsWith('0') && digits.length === 11) {
        digits = digits.slice(1);
      }
      return digits;
    }
  }
}

/**
 * Creates a non-persistent in-memory pseudonymization session.
 * Raw sensitive values are hashed with an ephemeral per-session random salt
 * and are never stored in memory or persisted.
 */
export function createPseudonymSession(): PseudonymSession {
  let salt = generateSessionSalt();
  const counters = createEmptyCounts();
  const tokenMap = new Map<string, string>();

  return {
    getOrCreate(type: EntityType, rawValue: string): string {
      const canonical = canonicalizeEntityValue(type, rawValue);
      const key = `${type}:${sha256Hex(`${salt}:${type}:${canonical}`)}`;
      const existing = tokenMap.get(key);
      if (existing !== undefined) {
        return existing;
      }

      counters[type] += 1;
      const token = `${PSEUDONYM_PREFIX[type]}_${String(counters[type]).padStart(2, '0')}`;
      tokenMap.set(key, token);
      return token;
    },

    getCount(type: EntityType): number {
      return counters[type];
    },

    getCounts(): EntityCounts {
      const copy = createEmptyCounts();
      for (const type of ALL_ENTITY_TYPES) {
        copy[type] = counters[type];
      }
      return copy;
    },

    clear(): void {
      tokenMap.clear();
      for (const type of ALL_ENTITY_TYPES) {
        counters[type] = 0;
      }
      salt = generateSessionSalt();
    },
  };
}

/**
 * Replaces all digits in a string with '*' except the final `keepLast` digits,
 * preserving punctuation/separators.
 */
function maskDigitsExceptLast(value: string, keepLast: number): string {
  let totalDigits = 0;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code >= 48 && code <= 57) {
      totalDigits += 1;
    }
  }

  const maskLimit = Math.max(0, totalDigits - keepLast);
  let seenDigits = 0;
  let out = '';

  for (let i = 0; i < value.length; i++) {
    const ch = value[i]!;
    const code = value.charCodeAt(i);
    if (code >= 48 && code <= 57) {
      seenDigits += 1;
      out += seenDigits <= maskLimit ? '*' : ch;
    } else {
      out += ch;
    }
  }

  return out;
}

function partialMaskValue(type: EntityType, rawValue: string): string {
  switch (type) {
    case EntityType.CREDIT_CARD:
    case EntityType.AADHAAR:
    case EntityType.PHONE:
      return maskDigitsExceptLast(rawValue, 4);

    case EntityType.PAN: {
      if (rawValue.length <= 4) {
        return '*'.repeat(rawValue.length);
      }
      return '*'.repeat(rawValue.length - 4) + rawValue.slice(-4);
    }

    case EntityType.EMAIL: {
      const atIndex = rawValue.indexOf('@');
      if (atIndex <= 0) {
        return '***';
      }
      const local = rawValue.slice(0, atIndex);
      const domain = rawValue.slice(atIndex + 1);
      const prefix = local.length > 1 ? `${local[0]}***` : '*';
      return `${prefix}@${domain}`;
    }

    case EntityType.IPV4: {
      const lastDot = rawValue.lastIndexOf('.');
      if (lastDot < 0) {
        return '***.***.***.***';
      }
      return `***.***.***.${rawValue.slice(lastDot + 1)}`;
    }
  }
}

function formatReplacement(
  type: EntityType,
  rawValue: string,
  mode: RedactionMode,
  session: PseudonymSession | undefined
): string {
  switch (mode) {
    case RedactionMode.FULL_MASK:
      return '[REDACTED]';
    case RedactionMode.PARTIAL_MASK:
      return partialMaskValue(type, rawValue);
    case RedactionMode.PSEUDONYMIZE: {
      if (session === undefined) {
        throw new Error('Pseudonym session is required in PSEUDONYMIZE mode');
      }
      return session.getOrCreate(type, rawValue);
    }
  }
}

/**
 * Redacts pre-detected non-overlapping PII matches in `text` without altering surrounding characters.
 */
export function redactText(
  text: string,
  matches: readonly PiiMatch[],
  mode: RedactionMode = RedactionMode.FULL_MASK,
  session?: PseudonymSession
): SanitizeResult {
  const counts = createEmptyCounts();

  if (matches.length === 0) {
    return {
      sanitizedText: text,
      matches: [],
      counts,
      totalMatches: 0,
    };
  }

  const ordered = [...matches].sort((a, b) => a.start - b.start || a.end - b.end);
  const activeSession =
    mode === RedactionMode.PSEUDONYMIZE ? (session ?? createPseudonymSession()) : undefined;

  const records: RedactionRecord[] = [];
  let cursor = 0;
  let output = '';

  for (const match of ordered) {
    if (match.start < cursor || match.end < match.start || match.end > text.length) {
      throw new Error(`Invalid or overlapping match range [${match.start}, ${match.end})`);
    }

    output += text.slice(cursor, match.start);
    const rawSlice = text.slice(match.start, match.end);
    const replacement = formatReplacement(match.type, rawSlice, mode, activeSession);
    output += replacement;

    counts[match.type] += 1;
    records.push({
      type: match.type,
      start: match.start,
      end: match.end,
      replacement,
    });

    cursor = match.end;
  }

  output += text.slice(cursor);

  return {
    sanitizedText: output,
    matches: records,
    counts,
    totalMatches: records.length,
  };
}

/**
 * Detects and redacts PII in a single pass.
 */
export function sanitizeText(text: string, options: SanitizeOptions = {}): SanitizeResult {
  const mode = options.mode ?? RedactionMode.FULL_MASK;
  const detectOptions =
    options.enabledTypes !== undefined ? { enabledTypes: options.enabledTypes } : {};
  const matches = detectPii(text, detectOptions);
  return redactText(text, matches, mode, options.session);
}
