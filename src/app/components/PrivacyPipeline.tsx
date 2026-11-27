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
      ? 'MASK'
      : activeMode === RedactionMode.PARTIAL_MASK
        ? 'PARTIAL'
        : 'PSEUDO';

  const stages = [
    {
      id: 'input',
      step: '01',
      label: 'INPUT',
      detail: hasInput ? 'Stream Active' : 'Standby',
      icon: <TerminalIcon width={13} height={13} />,
      active: hasInput,
    },
    {
      id: 'detect',
      step: '02',
      label: 'DETECT',
      detail: '6 Rules',
      icon: <RadioIcon width={13} height={13} />,
      active: hasInput,
    },
    {
      id: 'classify',
      step: '03',
      label: 'CLASSIFY',
      detail: `${totalDetected} Isolated`,
      icon: <LayersIcon width={13} height={13} />,
      active: totalDetected > 0,
    },
    {
      id: 'sanitize',
      step: '04',
      label: 'SANITIZE',
      detail: modeShort,
      icon: <SlidersIcon width={13} height={13} />,
      active: hasInput,
    },
    {
      id: 'output',
      step: '05',
      label: 'OUTPUT',
      detail: hasInput ? 'Clean Egress' : 'Ready',
      icon: <CheckCircleIcon width={13} height={13} />,
      active: hasInput,
    },
  ];

  return (
    <div className="intelligence-card glass-panel" aria-label="Local privacy pipeline monitor">
      <div className="panel-head-row">
        <div className="panel-title-cluster">
          <ShieldCheckIcon width={14} height={14} className="emerald-icon" />
          <h3 className="intelligence-card-title">Privacy Pipeline</h3>
        </div>
        <span className={`live-state-pill${hasInput ? ' is-streaming' : ''}`}>
          <span className="emerald-dot" aria-hidden="true" />
          <span>{hasInput ? 'Streaming' : 'Ready'}</span>
        </span>
      </div>

      <div className="pipeline-flow-list">
        {stages.map((stage, idx) => (
          <div key={stage.id} className="pipeline-flow-item">
            <div className={`pipeline-step-pill${stage.active ? ' is-active' : ''}`}>
              <div className="pipeline-step-left">
                <span className="pipeline-step-icon">{stage.icon}</span>
                <span className="pipeline-step-name">{stage.label}</span>
              </div>
              <span className="pipeline-step-meta">{stage.detail}</span>
            </div>
            {idx < stages.length - 1 && (
              <div className="pipeline-flow-arrow" aria-hidden="true">
                <ArrowRightIcon width={11} height={11} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
