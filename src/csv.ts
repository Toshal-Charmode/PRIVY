import { createEmptyCounts, createPseudonymSession, sanitizeText } from './redactor.ts';
import {
  ALL_ENTITY_TYPES,
  RedactionMode,
  type CsvSanitizeOptions,
  type CsvSanitizeResult,
  type SanitizeOptions,
} from './types.ts';

export interface CsvCell {
  readonly value: string;
  readonly quoted: boolean;
}

export type CsvLineEnding = '\r\n' | '\n' | '\r' | '';

export interface CsvRow {
  readonly cells: readonly CsvCell[];
  readonly lineEnding: CsvLineEnding;
}

function validateDelimiter(delimiter: string): void {
  if (delimiter.length !== 1 || delimiter === '"' || delimiter === '\n' || delimiter === '\r') {
    throw new Error('CSV delimiter must be a single character other than quote or newline');
  }
}

/**
 * Parses RFC 4180 CSV text into structured rows while preserving quoting metadata,
 * escaped quotes (""), embedded delimiters, embedded newlines, and row line endings.
 */
export function parseCsv(input: string, delimiter = ','): CsvRow[] {
  validateDelimiter(delimiter);

  const normalized = input.startsWith('\uFEFF') ? input.slice(1) : input;
  if (normalized.length === 0) {
    return [];
  }

  const rows: CsvRow[] = [];
  let i = 0;

  while (i < normalized.length) {
    const cells: CsvCell[] = [];
    let lineEnding: CsvLineEnding = '';

    while (true) {
      if (normalized[i] === '"') {
        i += 1;
        let value = '';
        while (i < normalized.length) {
          const ch = normalized[i]!;
          if (ch === '"') {
            if (normalized[i + 1] === '"') {
              value += '"';
              i += 2;
            } else {
              i += 1;
              break;
            }
          } else {
            value += ch;
            i += 1;
          }
        }
        // Tolerate any unexpected characters after closing quote up to delimiter/EOL
        while (
          i < normalized.length &&
          normalized[i] !== delimiter &&
          normalized[i] !== '\n' &&
          normalized[i] !== '\r'
        ) {
          value += normalized[i]!;
          i += 1;
        }
        cells.push({ value, quoted: true });
      } else {
        let value = '';
        while (
          i < normalized.length &&
          normalized[i] !== delimiter &&
          normalized[i] !== '\n' &&
          normalized[i] !== '\r'
        ) {
          value += normalized[i]!;
          i += 1;
        }
        cells.push({ value, quoted: false });
      }

      if (i < normalized.length && normalized[i] === delimiter) {
        i += 1;
        continue;
      }

      if (i < normalized.length && normalized[i] === '\r' && normalized[i + 1] === '\n') {
        lineEnding = '\r\n';
        i += 2;
      } else if (i < normalized.length && normalized[i] === '\n') {
        lineEnding = '\n';
        i += 1;
      } else if (i < normalized.length && normalized[i] === '\r') {
        lineEnding = '\r';
        i += 1;
      }
      break;
    }

    rows.push({ cells, lineEnding });
  }

  return rows;
}

/**
 * Serializes structured CSV rows back to CSV text, preserving original quoting
 * and quoting/escaping any field containing delimiters, quotes, or newlines.
 */
export function serializeCsv(rows: readonly CsvRow[], delimiter = ','): string {
  validateDelimiter(delimiter);

  let out = '';
  for (const row of rows) {
    for (let colIdx = 0; colIdx < row.cells.length; colIdx++) {
      if (colIdx > 0) {
        out += delimiter;
      }
      const cell = row.cells[colIdx]!;
      const mustQuote =
        cell.quoted ||
        cell.value.includes(delimiter) ||
        cell.value.includes('"') ||
        cell.value.includes('\n') ||
        cell.value.includes('\r');

      if (mustQuote) {
        out += `"${cell.value.replace(/"/g, '""')}"`;
      } else {
        out += cell.value;
      }
    }
    out += row.lineEnding;
  }

  return out;
}

/**
 * Sanitizes PII inside CSV content while preserving CSV structure, quoted fields,
 * commas, escaped quotes, embedded newlines, and original line endings.
 */
export function sanitizeCsv(csvText: string, options: CsvSanitizeOptions = {}): CsvSanitizeResult {
  const delimiter = options.delimiter ?? ',';
  const skipHeader = options.skipHeader ?? false;
  const mode = options.mode ?? RedactionMode.FULL_MASK;
  const counts = createEmptyCounts();

  if (csvText.length === 0) {
    return {
      sanitizedCsv: '',
      counts,
      totalMatches: 0,
      rowCount: 0,
    };
  }

  const session =
    mode === RedactionMode.PSEUDONYMIZE
      ? (options.session ?? createPseudonymSession())
      : options.session;

  const sanitizeOptions: SanitizeOptions = {
    mode,
    ...(session !== undefined ? { session } : {}),
    ...(options.enabledTypes !== undefined ? { enabledTypes: options.enabledTypes } : {}),
  };

  const hasBom = csvText.startsWith('\uFEFF');
  const rows = parseCsv(csvText, delimiter);
  const sanitizedRows: CsvRow[] = [];
  let totalMatches = 0;

  for (let rowIdx = 0; rowIdx < rows.length; rowIdx++) {
    const row = rows[rowIdx]!;
    if (skipHeader && rowIdx === 0) {
      sanitizedRows.push(row);
      continue;
    }

    const sanitizedCells: CsvCell[] = [];
    for (const cell of row.cells) {
      if (cell.value.length === 0) {
        sanitizedCells.push(cell);
        continue;
      }

      const cellResult = sanitizeText(cell.value, sanitizeOptions);
      totalMatches += cellResult.totalMatches;
      for (const type of ALL_ENTITY_TYPES) {
        counts[type] += cellResult.counts[type];
      }

      sanitizedCells.push({
        value: cellResult.sanitizedText,
        quoted: cell.quoted,
      });
    }

    sanitizedRows.push({
      cells: sanitizedCells,
      lineEnding: row.lineEnding,
    });
  }

  const serialized = serializeCsv(sanitizedRows, delimiter);
  return {
    sanitizedCsv: hasBom ? `\uFEFF${serialized}` : serialized,
    counts,
    totalMatches,
    rowCount: rows.length,
  };
}
