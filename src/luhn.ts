const MIN_CARD_DIGITS = 13;
const MAX_CARD_DIGITS = 19;

/**
 * Options for Luhn card candidate validation.
 */
export interface LuhnOptions {
  readonly minLength?: number;
  readonly maxLength?: number;
}

/**
 * Returns true if the string consists of two or more identical characters (e.g. "0000000000000000").
 */
export function isRepeatedDigitSequence(digits: string): boolean {
  if (digits.length === 0) {
    return false;
  }
  const first = digits[0];
  for (let i = 1; i < digits.length; i++) {
    if (digits[i] !== first) {
      return false;
    }
  }
  return true;
}

/**
 * Extracts raw digits from a card candidate if it only contains digits, spaces, or hyphens
 * with no malformed leading/trailing/consecutive separators. Returns null otherwise.
 */
function extractCandidateDigits(candidate: string): string | null {
  if (candidate.length === 0) {
    return null;
  }
  if (!/^\d+(?:[ -]\d+)*$/.test(candidate)) {
    return null;
  }
  return candidate.replace(/[ -]/g, '');
}

/**
 * Validates a payment card candidate using the Luhn mod-10 checksum.
 * Rejects non-digit/malformed strings, out-of-range lengths, and repeated-digit sequences.
 */
export function isValidLuhn(candidate: string, options: LuhnOptions = {}): boolean {
  const minLength = options.minLength ?? MIN_CARD_DIGITS;
  const maxLength = options.maxLength ?? MAX_CARD_DIGITS;

  const digits = extractCandidateDigits(candidate);
  if (digits === null) {
    return false;
  }

  if (digits.length < minLength || digits.length > maxLength) {
    return false;
  }

  if (isRepeatedDigitSequence(digits)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = digits.charCodeAt(i) - 48;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}
