import { RedactionMode } from '../../types.ts';
import {
  ArrowRightIcon,
  CheckCircleIcon,
  LayersIcon,
  RadioIcon,
  ShieldCheckIcon,
  SlidersIcon,
  TerminalIcon,
} from './Icons.tsx';

interface PrivacyPipelineProps {
  readonly totalDetected: number;
  readonly activeMode: RedactionMode;
  readonly hasInput: boolean;
}

export function PrivacyPipeline({ totalDetected, activeMode, hasInput }: PrivacyPipelineProps) {
  const modeShort =
    activeMode === RedactionMode.FULL_MASK
      ? '[REDACTED]'
      : activeMode === RedactionMode.PARTIAL_MASK
        ? 'MASK_LAST_4'
        : 'SHA256_TOKEN';

  const stages = [
    {
      id: 'input',
      step: '01',
      label: 'INPUT',
      detail: hasInput ? 'Stream Buffered' : 'Awaiting Input',
      icon: <TerminalIcon width={14} height={14} />,
      active: hasInput,
    },
    {
      id: 'detection',
      step: '02',
      label: 'DETECTION',
      detail: '6 Rules + Luhn',
      icon: <RadioIcon width={14} height={14} />,
      active: hasInput,
    },
    {
      id: 'classification',
      step: '03',
      label: 'CLASSIFICATION',
      detail: `${totalDetected} Classified`,
      icon: <LayersIcon width={14} height={14} />,
      active: totalDetected > 0,
    },
    {
      id: 'sanitization',
      step: '04',
      label: 'SANITIZATION',
      detail: modeShort,
      icon: <SlidersIcon width={14} height={14} />,
      active: hasInput,
    },
    {
      id: 'output',
      step: '05',
      label: 'OUTPUT',
      detail: hasInput ? 'Clean Buffer' : 'Standby',
      icon: <CheckCircleIcon width={14} height={14} />,
      active: hasInput,
    },
  ];

  return (
    <section className="glass-panel pipeline-panel" aria-label="Local privacy processing pipeline">
      <div className="panel-head-row">
        <div className="panel-title-cluster">
          <ShieldCheckIcon width={15} height={15} className="muted-icon" />
          <h2 className="panel-heading">Privacy Pipeline</h2>
          <span className="pill-tag">CLIENT PIPELINE</span>
        </div>
        <span className={`live-state-pill${hasInput ? ' is-streaming' : ''}`}>
          <span className="pulse-dot" aria-hidden="true" />
          <span>{hasInput ? 'Processing Locally' : 'Engine Ready'}</span>
        </span>
      </div>

      <div className="pipeline-track" role="list">
        {stages.map((stage, index) => (
          <div key={stage.id} className="pipeline-stage-wrap" role="listitem">
            <div className={`pipeline-node${stage.active ? ' is-active' : ''}`}>
              <div className="pipeline-node-top">
                <span className="pipeline-step">{stage.step}</span>
                <span className="pipeline-icon">{stage.icon}</span>
              </div>
              <div className="pipeline-node-title">{stage.label}</div>
              <div className="pipeline-node-sub">{stage.detail}</div>
            </div>

            {index < stages.length - 1 && (
              <div
                className={`pipeline-connector${hasInput ? ' is-flowing' : ''}`}
                aria-hidden="true"
              >
                <span className="connector-beam" />
                <ArrowRightIcon width={12} height={12} className="connector-arrow" />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
