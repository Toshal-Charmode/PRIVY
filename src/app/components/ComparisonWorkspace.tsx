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

  return (
    <section
      className="glass-panel comparison-panel"
      aria-label="Original inspection and sanitized output workspace"
    >
      <div className="comparison-split">
        {/* Left: Original Inspection Surface */}
        <div className="editor-pane glass-elevated">
          <div className="pane-header">
            <div className="pane-title-group">
              <EyeIcon width={14} height={14} className="muted-icon" />
              <span className="pane-kicker">INSPECT</span>
              <h2 className="pane-heading">Original Stream</h2>
            </div>
            <span className="pill-tag">{matches.length} DETECTED</span>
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
            className="surface-code"
            data-testid="highlighted-original"
            tabIndex={0}
            aria-label="Original text with detected PII highlighted"
          >
            {segments.length === 0 ? (
              <span className="surface-empty">
                <LayersIcon width={22} height={22} className="empty-icon" />
                <span className="empty-title">No Source Input</span>
                <span className="empty-sub">
                  Detected entities are highlighted inline across Email, Phone, IPv4, PAN, Aadhaar, and Card rules.
                </span>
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

        {/* Right: Sanitized Output Surface */}
        <div className="editor-pane glass-elevated">
          <div className="pane-header">
            <div className="pane-title-group">
              <ShieldCheckIcon width={14} height={14} className="muted-icon" />
              <span className="pane-kicker">EGRESS</span>
              <h2 className="pane-heading">Sanitized Output</h2>
            </div>

            <div className="action-toolbar">
              <button
                type="button"
                className="btn btn-primary"
                onClick={onCopyOutput}
                disabled={!hasOutput}
                title="Copy sanitized output to clipboard"
              >
                <CopyIcon width={13} height={13} />
                <span>Copy Output</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={onDownloadTxt}
                disabled={!hasOutput}
                title="Download sanitized .txt file"
              >
                <DownloadIcon width={13} height={13} />
                <span>.txt</span>
              </button>
              {sourceType === 'csv' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={onDownloadCsv}
                  disabled={!hasOutput}
                  title="Download sanitized RFC 4180 .csv file"
                >
                  <DownloadIcon width={13} height={13} />
                  <span>Download .csv</span>
                </button>
              )}
            </div>
          </div>

          {actionFeedback !== null && (
            <div className="feedback-strip" role="status">
              <CheckCircleIcon width={14} height={14} />
              <span>{actionFeedback}</span>
            </div>
          )}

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
                <ShieldCheckIcon width={22} height={22} className="empty-icon" />
                <span className="empty-title">Sanitized Output Standby</span>
                <span className="empty-sub">
                  Real-time sanitized text or RFC 4180 CSV output renders here with zero network transmission.
                </span>
              </span>
            )}
          </pre>
        </div>
      </div>
    </section>
  );
}
