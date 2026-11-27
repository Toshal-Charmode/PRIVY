import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ALL_ENTITY_TYPES,
  RedactionMode,
  createPseudonymSession,
  detectPii,
  redactText,
  sanitizeCsv,
  type PseudonymSession,
} from './index.ts';
import { ActivityLog } from './app/components/ActivityLog.tsx';
import { ComparisonWorkspace } from './app/components/ComparisonWorkspace.tsx';
import { ControlsBar } from './app/components/ControlsBar.tsx';
import { DetectionSummary } from './app/components/DetectionSummary.tsx';
import { LockIcon, RefreshIcon, ShieldCheckIcon } from './app/components/Icons.tsx';
import { InputWorkspace } from './app/components/InputWorkspace.tsx';
import { PrivacyPipeline } from './app/components/PrivacyPipeline.tsx';
import { Sidebar, type WorkspaceNavSection } from './app/components/Sidebar.tsx';
import { SystemInformation } from './app/components/SystemInformation.tsx';
import {
  SAMPLE_TEXT,
  buildDownloadFilename,
  detectUploadedFileType,
  formatAuditTimestamp,
  type AuditLogEntry,
  type InputSourceType,
} from './app/helpers.ts';

function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

async function copyTextToClipboard(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText !== undefined) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const helper = document.createElement('textarea');
  helper.value = text;
  helper.setAttribute('readonly', '');
  helper.style.position = 'fixed';
  helper.style.left = '-9999px';
  document.body.appendChild(helper);
  helper.select();
  const succeeded = document.execCommand('copy');
  document.body.removeChild(helper);

  if (!succeeded) {
    throw new Error('Clipboard copy is unavailable in this browser context.');
  }
}

export function App() {
  const [inputText, setInputText] = useState<string>('');
  const [sourceType, setSourceType] = useState<InputSourceType>('text');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [mode, setMode] = useState<RedactionMode>(RedactionMode.FULL_MASK);
  const [fileError, setFileError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [sessionGeneration, setSessionGeneration] = useState<number>(0);
  const [activeNav, setActiveNav] = useState<WorkspaceNavSection>('overview');
  const [showPrivacyDialog, setShowPrivacyDialog] = useState<boolean>(false);

  // Stable in-memory pseudonym session; never recreated on normal renders.
  const [session] = useState<PseudonymSession>(() => createPseudonymSession());

  const nextLogIdRef = useRef<number>(1);
  const lastLoggedInputRef = useRef<string>('');

  const appendAuditEntry = (activity: string, activeMode: RedactionMode, entityCount: number) => {
    const entry: AuditLogEntry = {
      id: nextLogIdRef.current++,
      timestamp: formatAuditTimestamp(),
      activity,
      mode: activeMode,
      entityCount,
    };
    setAuditLog((prev) => [entry, ...prev].slice(0, 100));
  };

  const detectedMatches = useMemo(() => detectPii(inputText), [inputText]);

  const sanitization = useMemo(() => {
    // Include sessionGeneration so manual session resets trigger recalculation.
    void sessionGeneration;
    if (sourceType === 'csv') {
      const csvResult = sanitizeCsv(inputText, { mode, session });
      return {
        sanitizedText: csvResult.sanitizedCsv,
        counts: csvResult.counts,
        totalMatches: csvResult.totalMatches,
      };
    }

    const textResult = redactText(inputText, detectedMatches, mode, session);
    return {
      sanitizedText: textResult.sanitizedText,
      counts: textResult.counts,
      totalMatches: textResult.totalMatches,
    };
  }, [inputText, sourceType, detectedMatches, mode, session, sessionGeneration]);

  const activeSessionTokenCount = useMemo(() => {
    void sessionGeneration;
    void sanitization.sanitizedText;
    const sessionCounts = session.getCounts();
    let total = 0;
    for (const type of ALL_ENTITY_TYPES) {
      total += sessionCounts[type];
    }
    return total;
  }, [session, sessionGeneration, sanitization.sanitizedText]);

  // Debounce manual typing logs so keystrokes do not flood the audit log.
  useEffect(() => {
    if (inputText.length === 0 || inputText === lastLoggedInputRef.current) {
      return;
    }

    const timer = window.setTimeout(() => {
      lastLoggedInputRef.current = inputText;
      appendAuditEntry('Sanitized text input', mode, sanitization.totalMatches);
    }, 650);

    return () => {
      window.clearTimeout(timer);
    };
  }, [inputText, mode, sanitization.totalMatches]);

  useEffect(() => {
    if (!showPrivacyDialog) {
      return;
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowPrivacyDialog(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, [showPrivacyDialog]);

  const handleSelectSection = (section: WorkspaceNavSection) => {
    setActiveNav(section);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleTextChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(event.target.value);
    setFileError(null);
    setActionFeedback(null);
  };

  const handleModeChange = (nextMode: RedactionMode) => {
    if (nextMode === mode) {
      return;
    }
    setMode(nextMode);
    setActionFeedback(null);
    appendAuditEntry(`Switched mode to ${nextMode}`, nextMode, sanitization.totalMatches);
  };

  const handleLoadSample = () => {
    const sampleCount = detectPii(SAMPLE_TEXT).length;
    lastLoggedInputRef.current = SAMPLE_TEXT;
    setInputText(SAMPLE_TEXT);
    setSourceType('text');
    setUploadedFileName(null);
    setFileError(null);
    setActionFeedback('Loaded synthetic sample dataset.');
    appendAuditEntry('Loaded synthetic sample text', mode, sampleCount);
  };

  const handleClearInput = () => {
    lastLoggedInputRef.current = '';
    setInputText('');
    setSourceType('text');
    setUploadedFileName(null);
    setFileError(null);
    setActionFeedback(null);
    appendAuditEntry('Cleared input', mode, 0);
  };

  const handleResetPseudonymSession = () => {
    session.clear();
    setSessionGeneration((g) => g + 1);
    setActionFeedback('Pseudonym session reset. Counters restarted at 01.');
    appendAuditEntry('Reset pseudonym session', mode, sanitization.totalMatches);
  };

  const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined) {
      return;
    }

    const detectedType = detectUploadedFileType(file.name);
    if (detectedType === null) {
      setFileError(`Unsupported file "${file.name}". Please upload a .txt or .csv file.`);
      return;
    }

    try {
      const content = await file.text();
      const entityCount =
        detectedType === 'csv'
          ? sanitizeCsv(content, { mode: RedactionMode.FULL_MASK }).totalMatches
          : detectPii(content).length;

      lastLoggedInputRef.current = content;
      setInputText(content);
      setSourceType(detectedType);
      setUploadedFileName(file.name);
      setFileError(null);
      setActionFeedback(`Imported ${file.name} (${entityCount} matches).`);
      appendAuditEntry(`Uploaded ${detectedType.toUpperCase()} file (${file.name})`, mode, entityCount);
    } catch {
      setFileError(`Failed to read file "${file.name}". Please verify the file and try again.`);
    }
  };

  const handleCopyOutput = async () => {
    if (sanitization.sanitizedText.length === 0) {
      return;
    }
    try {
      await copyTextToClipboard(sanitization.sanitizedText);
      setActionFeedback('Sanitized output copied to clipboard.');
      appendAuditEntry('Copied sanitized output', mode, sanitization.totalMatches);
    } catch {
      setActionFeedback('Unable to copy automatically. Select the sanitized output and copy manually.');
    }
  };

  const handleDownload = (extension: 'txt' | 'csv') => {
    if (sanitization.sanitizedText.length === 0) {
      return;
    }
    const filename = buildDownloadFilename(uploadedFileName, extension, mode);
    const mimeType =
      extension === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';
    triggerFileDownload(sanitization.sanitizedText, filename, mimeType);
    setActionFeedback(`Downloaded ${filename}.`);
    appendAuditEntry(`Downloaded ${filename}`, mode, sanitization.totalMatches);
  };

  const handleManualSanitizeTrigger = () => {
    setActionFeedback(`Sanitized ${sanitization.totalMatches} entities via ${mode}.`);
    appendAuditEntry(`Executed ${mode} sanitization`, mode, sanitization.totalMatches);
  };

  const hasInput = inputText.length > 0;

  return (
    <div className="studio-shell">
      <div className="ambient-glow" aria-hidden="true" />

      <div className="studio-grid">
        <Sidebar
          activeSection={activeNav}
          totalMatches={sanitization.totalMatches}
          activityCount={auditLog.length}
          onSelectSection={handleSelectSection}
        />

        <main className="studio-main">
          {/* Top Bar with Local Privacy Telemetry */}
          <header id="top-header" className="top-header glass-panel">
            <div className="header-breadcrumbs">
              <span className="breadcrumb-dot" aria-hidden="true" />
              <span className="breadcrumb-brand">PRIVY</span>
              <span className="breadcrumb-sep">/</span>
              <span className="breadcrumb-current">{activeNav.toUpperCase()}</span>
            </div>

            <div className="header-actions">
              <button
                type="button"
                className="status-pill"
                onClick={() => setShowPrivacyDialog(true)}
                title="View local privacy verification details"
              >
                <span className="emerald-dot" aria-hidden="true" />
                <span>100% Local • Zero Egress</span>
              </button>

              <span className="stat-pill" data-testid="session-indicator">
                Tokens: <strong>{activeSessionTokenCount}</strong>
              </span>

              <button
                type="button"
                className="btn"
                onClick={handleResetPseudonymSession}
                title="Clear in-memory pseudonym mappings and reset counters"
              >
                <RefreshIcon width={13} height={13} />
                <span>Reset Session</span>
              </button>
            </div>
          </header>

          {/* Large Impactful Hero Section */}
          <section className="hero-banner glass-panel" aria-label="Privacy Sanitization Studio overview">
            <div className="hero-left">
              <div className="hero-eyebrow">
                <span className="emerald-badge">ACTIVE CLIENT SHIELD</span>
                <span className="eyebrow-text">FIPS 180-4 SHA-256 + LUHN MOD-10</span>
              </div>
              <h1 className="hero-title">Privacy Sanitization Studio</h1>
              <p className="hero-subtitle">Intelligence in privacy. Precision in protection.</p>

              {/* Compact Glass Status Pills */}
              <div className="hero-pills-row">
                <span className="hero-pill">
                  <span className="emerald-dot" aria-hidden="true" />
                  <span>100% Local Processing</span>
                </span>
                <span className="hero-pill">
                  <span className="emerald-dot" aria-hidden="true" />
                  <span>Zero Data Transmission</span>
                </span>
                <span className="hero-pill">
                  <span className="emerald-dot" aria-hidden="true" />
                  <span>Memory Only</span>
                </span>
                <span className="hero-pill">
                  <span className="emerald-dot" aria-hidden="true" />
                  <span>No Persistent Storage</span>
                </span>
              </div>
            </div>

            {/* Subtle Abstract Security Rings Visual on Right */}
            <div className="hero-visual" aria-hidden="true">
              <div className="security-rings">
                <div className="ring ring-3" />
                <div className="ring ring-2" />
                <div className="ring ring-1" />
                <div className="ring-core">
                  <ShieldCheckIcon width={24} height={24} className="ring-shield-icon" />
                </div>
              </div>
            </div>
          </section>

          {/* Main 2-Column Split Layout */}
          {(activeNav === 'overview' || activeNav === 'workspace') && (
            <div className="workspace-columns-layout">
              {/* LEFT — MAIN WORKSPACE */}
              <div className="main-workspace-column">
                <section className="glass-panel workspace-card" aria-label="Sanitization workspace and controls">
                  <div className="panel-head-row">
                    <div className="panel-title-cluster">
                      <ShieldCheckIcon width={15} height={15} className="muted-icon" />
                      <h2 className="panel-heading">Sanitization Workspace</h2>
                    </div>
                    <span className="pill-tag">MODE: {mode}</span>
                  </div>

                  {/* Sanitization Modes Selector */}
                  <ControlsBar
                    mode={mode}
                    onModeChange={handleModeChange}
                  />

                  {/* Source Data Input Area */}
                  <InputWorkspace
                    inputText={inputText}
                    sourceType={sourceType}
                    uploadedFileName={uploadedFileName}
                    fileError={fileError}
                    onTextChange={handleTextChange}
                    onLoadSample={handleLoadSample}
                    onClearInput={handleClearInput}
                    onFileSelect={handleFileSelect}
                    onSanitizeClick={handleManualSanitizeTrigger}
                    totalMatches={sanitization.totalMatches}
                  />

                  {/* Sanitized Output & Inspection Area */}
                  <ComparisonWorkspace
                    rawText={inputText}
                    sanitizedText={sanitization.sanitizedText}
                    matches={detectedMatches}
                    sourceType={sourceType}
                    actionFeedback={actionFeedback}
                    onCopyOutput={handleCopyOutput}
                    onDownloadTxt={() => handleDownload('txt')}
                    onDownloadCsv={() => handleDownload('csv')}
                  />
                </section>
              </div>

              {/* RIGHT — INTELLIGENCE PANEL */}
              <aside className="intelligence-column" aria-label="Intelligence and telemetry panel">
                {/* 1. Detection Analytics */}
                <DetectionSummary
                  counts={sanitization.counts}
                  totalMatches={sanitization.totalMatches}
                />

                {/* 2. Privacy Pipeline */}
                <PrivacyPipeline
                  totalDetected={sanitization.totalMatches}
                  activeMode={mode}
                  hasInput={hasInput}
                />

                {/* 3. Activity Log */}
                <ActivityLog
                  entries={auditLog}
                  onClearLog={() => setAuditLog([])}
                  compact
                />
              </aside>
            </div>
          )}

          {activeNav === 'activity' && (
            <div className="standalone-view-stack">
              <ActivityLog entries={auditLog} onClearLog={() => setAuditLog([])} />
            </div>
          )}

          {activeNav === 'system' && (
            <div className="standalone-view-stack">
              <SystemInformation />
            </div>
          )}
        </main>
      </div>

      {showPrivacyDialog && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-modal-title"
          onClick={() => setShowPrivacyDialog(false)}
        >
          <div
            className="modal-card glass-panel"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-head">
              <div className="modal-title-group">
                <ShieldCheckIcon width={18} height={18} className="emerald-icon" />
                <h2 id="privacy-modal-title">Client-Side Isolation Guarantee</h2>
              </div>
              <button
                type="button"
                className="btn"
                onClick={() => setShowPrivacyDialog(false)}
              >
                Close
              </button>
            </div>
            <p className="modal-body-copy">
              Your raw data never leaves your device. All regex classification, Luhn Mod-10 credit card checks, and salted SHA-256 pseudonym generation execute in volatile browser RAM.
            </p>
            <div className="modal-metrics">
              <div className="modal-metric-box glass-elevated">
                <span className="kv-label">NETWORK EGRESS</span>
                <span className="modal-metric-val">0 Calls</span>
              </div>
              <div className="modal-metric-box glass-elevated">
                <span className="kv-label">PERSISTENCE</span>
                <span className="modal-metric-val">RAM Only</span>
              </div>
              <div className="modal-metric-box glass-elevated">
                <span className="kv-label">SESSION TOKENS</span>
                <span className="modal-metric-val">{activeSessionTokenCount}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
