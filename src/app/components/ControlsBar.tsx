import { useRef, type KeyboardEvent } from 'react';
import { RedactionMode } from '../../types.ts';
import { MODE_DESCRIPTIONS, MODE_LABELS } from '../helpers.ts';
import { SlidersIcon } from './Icons.tsx';

interface ControlsBarProps {
  readonly mode: RedactionMode;
  readonly onModeChange: (mode: RedactionMode) => void;
}

const MODES: readonly RedactionMode[] = [
  RedactionMode.FULL_MASK,
  RedactionMode.PARTIAL_MASK,
  RedactionMode.PSEUDONYMIZE,
];

const MODE_EXAMPLES: Record<RedactionMode, string> = {
  [RedactionMode.FULL_MASK]: '[REDACTED]',
  [RedactionMode.PARTIAL_MASK]: '•••• 0366',
  [RedactionMode.PSEUDONYMIZE]: 'USER_01',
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
    <section className="glass-panel controls-panel" aria-label="Sanitization mode selector">
      <div className="panel-head-row">
        <div className="panel-title-cluster">
          <SlidersIcon width={15} height={15} className="muted-icon" />
          <h2 className="panel-heading">Sanitization Strategy</h2>
          <span className="pill-tag">{mode}</span>
        </div>
        <span className="meta-caption">Instant mode switching preserves original text</span>
      </div>

      <div className="strategy-grid" role="radiogroup" aria-label="Select redaction mode">
        {MODES.map((candidateMode, index) => {
          const isActive = mode === candidateMode;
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
              className={`strategy-card${isActive ? ' is-selected' : ''}`}
              onClick={() => onModeChange(candidateMode)}
              onKeyDown={(event) => handleKeyDown(index, event)}
            >
              <div className="strategy-card-head">
                <span className="strategy-title">{MODE_LABELS[candidateMode]}</span>
                <code className="strategy-preview">{MODE_EXAMPLES[candidateMode]}</code>
              </div>
              <p className="strategy-desc">{MODE_DESCRIPTIONS[candidateMode]}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
