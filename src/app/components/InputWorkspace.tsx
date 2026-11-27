import type { ChangeEvent } from 'react';
import type { InputSourceType } from '../helpers.ts';
import {
  FileTextIcon,
  SparklesIcon,
  TerminalIcon,
  TrashIcon,
  UploadIcon,
} from './Icons.tsx';

interface InputWorkspaceProps {
  readonly inputText: string;
  readonly sourceType: InputSourceType;
  readonly uploadedFileName: string | null;
  readonly fileError: string | null;
  readonly onTextChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  readonly onLoadSample: () => void;
  readonly onClearInput: () => void;
  readonly onFileSelect: (event: ChangeEvent<HTMLInputElement>) => void;
  readonly onSanitizeClick?: () => void;
  readonly totalMatches?: number;
}

export function InputWorkspace({
  inputText,
  sourceType,
  uploadedFileName,
  fileError,
  onTextChange,
  onLoadSample,
  onClearInput,
  onFileSelect,
  onSanitizeClick,
  totalMatches = 0,
}: InputWorkspaceProps) {
  const hasInput = inputText.length > 0 || uploadedFileName !== null;
  const lineCount = inputText.length === 0 ? 0 : inputText.split('\n').length;

  return (
    <div className="input-workspace-block">
      <div className="workspace-header-bar">
        <div className="workspace-title-cluster">
          <TerminalIcon width={14} height={14} className="muted-icon" />
          <h3 className="workspace-title">Source Data Input</h3>
          <span className="pill-tag" data-testid="char-count">
            {inputText.length} CHARS • {lineCount} LINES
          </span>
        </div>

        <div className="action-toolbar">
          <button
            type="button"
            className="btn"
            onClick={onLoadSample}
            title="Load realistic synthetic PII dataset"
          >
            <SparklesIcon width={13} height={13} />
            <span>Load Sample</span>
          </button>

          <label className="btn file-picker-btn" title="Upload local .txt file">
            <UploadIcon width={13} height={13} />
            <span>Upload TXT</span>
            <input
              type="file"
              className="visually-hidden-input"
              accept=".txt,text/plain"
              onChange={onFileSelect}
            />
          </label>

          <label className="btn file-picker-btn" title="Upload local .csv file">
            <UploadIcon width={13} height={13} />
            <span>Upload CSV</span>
            <input
              type="file"
              className="visually-hidden-input"
              accept=".csv,text/csv"
              onChange={onFileSelect}
            />
          </label>

          <button
            type="button"
            className="btn btn-ghost-danger"
            onClick={onClearInput}
            disabled={!hasInput}
            title="Clear current input"
          >
            <TrashIcon width={13} height={13} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {(uploadedFileName !== null || sourceType !== 'text') && (
        <div className="file-strip glass-elevated">
          <FileTextIcon width={13} height={13} className="muted-icon" />
          <span className="pill-tag">{sourceType.toUpperCase()}</span>
          {uploadedFileName !== null && (
            <span className="file-strip-name">
              Stream Source: <strong>{uploadedFileName}</strong>
            </span>
          )}
          <span className="file-strip-note">RFC 4180 structure preserved</span>
        </div>
      )}

      <div className="editor-surface-wrap">
        <textarea
          className="editor-textarea"
          value={inputText}
          onChange={onTextChange}
          placeholder="Paste raw telemetry, customer support logs, emails, phone numbers, or upload a .txt / .csv file to sanitize locally..."
          aria-label="Raw input text"
          spellCheck={false}
        />
      </div>

      <div className="workspace-footer-bar">
        <div className="file-support-info">
          <span className="info-dot" aria-hidden="true" />
          <span>Supports UTF-8 plain text &amp; RFC 4180 CSV with escaped quotes and embedded commas</span>
        </div>

        {onSanitizeClick && (
          <button
            type="button"
            className="btn btn-primary sanitize-action-btn"
            onClick={onSanitizeClick}
            disabled={!hasInput}
            title="Execute client-side sanitization"
          >
            <SparklesIcon width={14} height={14} />
            <span>Sanitize Data Stream ({totalMatches} Found)</span>
          </button>
        )}
      </div>

      {fileError !== null && (
        <div className="alert-banner is-error" role="alert">
          <strong>File Error:</strong> {fileError}
        </div>
      )}
    </div>
  );
}
