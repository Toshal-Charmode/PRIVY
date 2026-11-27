import { useRef, type KeyboardEvent } from 'react';
import { RedactionMode } from '../../types.ts';
import { MODE_DESCRIPTIONS, MODE_LABELS } from '../helpers.ts';
import { LockIcon, ShieldCheckIcon, SlidersIcon } from './Icons.tsx';

interface ControlsBarProps {
  readonly mode: RedactionMode;
  readonly onModeChange: (mode: RedactionMode) => void;
  readonly onTriggerSanitize?: () => void;
}

const MODES: readonly RedactionMode[] = [
  RedactionMode.FULL_MASK,
  RedactionMode.PARTIAL_MASK,
  RedactionMode.PSEUDONYMIZE,
];

const MODE_PREVIEWS: Record<RedactionMode, string> = {
  [RedactionMode.FULL_MASK]: '[REDACTED]',
  [RedactionMode.PARTIAL_MASK]: '•••• •••• •••• 0366',
  [RedactionMode.PSEUDONYMIZE]: 'USER_01 • CARD_01',
};

export function ControlsBar({ mode, onModeChange }: ControlsBarProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % MODES.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + MODES.length) % MODES.length;
    }
    if (nextIndex !== null) {
      event.preventDefault();
      const nextMode = MODES[nextIndex];
      if (nextMode !== undefined) {
        onModeChange(nextMode);
        buttonRefs.current[nextIndex]?.focus();
      }
    }
  };

  return (
    <div className="mode-selector-container" aria-label="Sanitization mode selector">
      <div className="section-subtitle-row">
        <span className="section-tag">REDACTION PROTOCOL</span>
        <span className="section-note">Select sanitization behavior</span>
      </div>

      <div className="strategy-grid" role="radiogroup" aria-label="Select redaction mode">
        {MODES.map((candidateMode, index) => {
          const isActive = mode === candidateMode;
          const ModeIcon =
            candidateMode === RedactionMode.FULL_MASK
              ? ShieldCheckIcon
              : candidateMode === RedactionMode.PARTIAL_MASK
                ? SlidersIcon
                : LockIcon;

          return (
            <button
              key={candidateMode}
              ref={(el) => {
                buttonRefs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isActive}
              tabIndex={isActive ? 0 : -1}
              className={`strategy-card glass-subtle${isActive ? ' is-selected' : ''}`}
              onClick={() => onModeChange(candidateMode)}
              onKeyDown={(event) => handleKeyDown(index, event)}
            >
              <div className="strategy-card-head">
                <div className="strategy-title-wrap">
                  <span className="strategy-icon-box">
                    <ModeIcon width={13} height={13} />
                  </span>
                  <span className="strategy-title">{MODE_LABELS[candidateMode]}</span>
                </div>
                {isActive && <span className="active-pill">ACTIVE</span>}
              </div>
              <p className="strategy-desc">{MODE_DESCRIPTIONS[candidateMode]}</p>
              <code className="strategy-preview">{MODE_PREVIEWS[candidateMode]}</code>
            </button>
          );
        })}
      </div>
    </div>
  );
}
