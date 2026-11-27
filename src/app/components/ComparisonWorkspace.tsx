import { ALL_ENTITY_TYPES, type PiiMatch } from '../../types.ts';
import { ENTITY_LABELS, buildHighlightSegments, type InputSourceType } from '../helpers.ts';
import {
  CheckCircleIcon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  LayersIcon,
  ShieldCheckIcon,
} from './Icons.tsx';

interface ComparisonWorkspaceProps {
  readonly rawText: string;
  readonly sanitizedText: string;
  readonly matches: readonly PiiMatch[];
  readonly sourceType: InputSourceType;
  readonly actionFeedback: string | null;
  readonly onCopyOutput: () => void;
  readonly onDownloadTxt: () => void;
  readonly onDownloadCsv: () => void;
}

export function ComparisonWorkspace({
  rawText,
  sanitizedText,
  matches,
  sourceType,
  actionFeedback,
  onCopyOutput,
  onDownloadTxt,
  onDownloadCsv,
}: ComparisonWorkspaceProps) {
  const segments = buildHighlightSegments(rawText, matches);
  const hasOutput = sanitizedText.length > 0;
  const outCharCount = sanitizedText.length;

  return (
    <div className="output-workspace-block">
      {/* Sanitized Output Section */}
      <div className="workspace-header-bar">
        <div className="workspace-title-cluster">
          <ShieldCheckIcon width={14} height={14} className="emerald-icon" />
          <h3 className="workspace-title">Sanitized Output Stream</h3>
          <span className="pill-tag" data-testid="output-char-count">
            {outCharCount} CHARS
          </span>
        </div>

        <div className="action-toolbar">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onCopyOutput}
            disabled={!hasOutput}
            title="Copy sanitized stream to clipboard"
          >
            <CopyIcon width={13} height={13} />
            <span>Copy</span>
          </button>
          <button
            type="button"
            className="btn"
            onClick={onDownloadTxt}
            disabled={!hasOutput}
            title="Download sanitized .txt file"
          >
            <DownloadIcon width={13} height={13} />
            <span>Download TXT</span>
          </button>
          <button
            type="button"
            className={`btn${sourceType === 'csv' ? ' btn-primary' : ''}`}
            onClick={onDownloadCsv}
            disabled={!hasOutput}
            title="Download sanitized RFC 4180 .csv file"
          >
            <DownloadIcon width={13} height={13} />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {actionFeedback !== null && (
        <div className="feedback-strip" role="status">
          <CheckCircleIcon width={14} height={14} className="emerald-icon" />
          <span>{actionFeedback}</span>
        </div>
      )}

      <div className="editor-surface-wrap">
        <pre
          className="surface-code is-output"
          data-testid="sanitized-output"
          tabIndex={0}
          aria-label="Sanitized output text"
        >
          {hasOutput ? (
            sanitizedText
          ) : (
            <span className="surface-empty">
              <ShieldCheckIcon width={24} height={24} className="empty-icon" />
              <span className="empty-title">Awaiting Sanitization Stream</span>
              <span className="empty-sub">
                Enter source text above or click Load Sample to generate sanitized output with zero external transmission.
              </span>
            </span>
          )}
        </pre>
      </div>

      {/* Inline Detected Inspection Drawer */}
      <div className="inspection-drawer glass-subtle">
        <div className="inspection-drawer-header">
          <div className="drawer-title-group">
            <EyeIcon width={13} height={13} className="muted-icon" />
            <span className="drawer-title">Entity Inspection View</span>
          </div>
          <span className="pill-tag">{matches.length} IDENTIFIED</span>
        </div>

        <div className="entity-legend" aria-label="Detected entity legend">
          {ALL_ENTITY_TYPES.map((type) => (
            <span key={type} className={`legend-chip pii-${type}`}>
              <span className="legend-indicator" aria-hidden="true" />
              <span>{ENTITY_LABELS[type]}</span>
            </span>
          ))}
        </div>

        <pre
          className="inspection-code-box"
          data-testid="highlighted-original"
          tabIndex={0}
          aria-label="Original text with detected PII highlighted"
        >
          {segments.length === 0 ? (
            <span className="surface-empty small">
              <LayersIcon width={18} height={18} className="empty-icon" />
              <span className="empty-title">No entities detected yet</span>
            </span>
          ) : (
            segments.map((segment, index) =>
              segment.entityType === null ? (
                <span key={index}>{segment.text}</span>
              ) : (
                <mark
                  key={index}
                  className={`pii-mark pii-${segment.entityType}`}
                  title={ENTITY_LABELS[segment.entityType]}
                >
                  {segment.text}
                </mark>
              )
            )
          )}
        </pre>
      </div>
    </div>
  );
}
