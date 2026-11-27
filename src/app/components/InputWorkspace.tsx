import type { ChangeEvent } from 'react';
import type { InputSourceType } from '../helpers.ts';
import { FileTextIcon, SparklesIcon, TerminalIcon, TrashIcon, UploadIcon } from './Icons.tsx';

interface InputWorkspaceProps {
  readonly inputText: string;
  readonly sourceType: InputSourceType;
  readonly uploadedFileName: string | null;
  readonly fileError: string | null;
  readonly onTextChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  readonly onLoadSample: () => void;
  readonly onClearInput: () => void;
  readonly onFileSelect: (event: ChangeEvent<HTMLInputElement>) => void;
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
}: InputWorkspaceProps) {
  const hasInput = inputText.length > 0 || uploadedFileName !== null;
  const lineCount = inputText.length === 0 ? 0 : inputText.split('\n').length;

  return (
    <section
      id="workspace-input-section"
      className="glass-panel editor-input-panel"
      aria-label="Source text and file input workspace"
    >
      <div className="panel-head-row">
        <div className="panel-title-cluster">
          <TerminalIcon width={15} height={15} className="muted-icon" />
          <h2 className="panel-heading">Source Input</h2>
          <span className="pill-tag" data-testid="char-count">
            {inputText.length} CHARS • {lineCount} LINES
          </span>
        </div>

        <div className="action-toolbar">
          <button
            type="button"
            className={`btn${!hasInput ? ' btn-primary' : ''}`}
            onClick={onLoadSample}
            title="Load realistic synthetic PII dataset"
          >
            <SparklesIcon width={14} height={14} />
            <span>Load Sample</span>
          </button>

          <label className="btn file-picker-btn" title="Upload a local .txt or .csv file">
            <UploadIcon width={14} height={14} />
            <span>Upload .txt / .csv</span>
            <input
              type="file"
              className="visually-hidden-input"
              accept=".txt,.csv,text/plain,text/csv"
              onChange={onFileSelect}
            />
          </label>

          <button
            type="button"
            className="btn btn-ghost-danger"
            onClick={onClearInput}
            disabled={!hasInput}
            title="Clear input buffer from memory"
          >
            <TrashIcon width={14} height={14} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {(uploadedFileName !== null || sourceType !== 'text') && (
        <div className="file-strip glass-elevated">
          <FileTextIcon width={14} height={14} className="muted-icon" />
          <span className="pill-tag">{sourceType.toUpperCase()}</span>
          {uploadedFileName !== null && (
            <span className="file-strip-name">
              Source file: <strong>{uploadedFileName}</strong>
            </span>
          )}
          <span className="file-strip-note">Client memory buffer</span>
        </div>
      )}

      <div className="editor-surface-wrap">
        <textarea
          className="editor-textarea"
          value={inputText}
          onChange={onTextChange}
          placeholder="Paste raw text, application logs, or upload a .txt / .csv file to detect and sanitize sensitive identifiers locally..."
          aria-label="Raw input text"
          spellCheck={false}
        />
      </div>

      {inputText.length === 0 && fileError === null && (
        <div className="editor-hint-row">
          <span className="hint-badge">READY</span>
          <span className="hint-text">
            Type or paste text above, choose <strong>Load Sample</strong>, or upload a local <code>.txt</code> / <code>.csv</code> file.
          </span>
        </div>
      )}

      {fileError !== null && (
        <div className="alert-banner is-error" role="alert">
          <strong>File Error:</strong> {fileError}
        </div>
      )}
    </section>
  );
}
