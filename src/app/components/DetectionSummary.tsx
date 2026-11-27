import { ALL_ENTITY_TYPES, type EntityCounts, type EntityType } from '../../types.ts';
import { ENTITY_LABELS } from '../helpers.ts';
import { BarcodeIcon, EntityIcon, ShieldCheckIcon } from './Icons.tsx';

interface DetectionSummaryProps {
  readonly counts: EntityCounts;
  readonly totalMatches: number;
}

const ENTITY_SHADES: Record<EntityType, string> = {
  EMAIL: '#F5F5F5',
  PHONE: '#D4D4D8',
  IPV4: '#A1A1AA',
  PAN: '#71717A',
  AADHAAR: '#52525B',
  CREDIT_CARD: '#3F3F46',
};

export function DetectionSummary({ counts, totalMatches }: DetectionSummaryProps) {
  // SVG circular gauge calculations (radius = 34, circumference = 2 * pi * 34 ≈ 213.6)
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const pct = totalMatches > 0 ? Math.min(100, totalMatches * 8) : 0;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="intelligence-card glass-panel" aria-label="Detection analytics panel">
      <div className="panel-head-row">
        <div className="panel-title-cluster">
          <BarcodeIcon width={14} height={14} className="muted-icon" />
          <h3 className="intelligence-card-title">Detection Analytics</h3>
        </div>
        <span className="pill-tag" data-testid="count-total">{totalMatches} SIGNATURES</span>
      </div>

      {/* Hero Circular Radial Ring Gauge + Summary */}
      <div className="analytics-hero-row glass-subtle">
        <div className="radial-gauge-wrap">
          <svg className="radial-gauge-svg" width="80" height="80" viewBox="0 0 80 80" aria-hidden="true">
            <circle
              className="radial-gauge-bg"
              cx="40"
              cy="40"
              r={radius}
              strokeWidth="5"
              fill="none"
            />
            <circle
              className="radial-gauge-fill"
              cx="40"
              cy="40"
              r={radius}
              strokeWidth="5"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 40 40)"
            />
          </svg>
          <div className="radial-gauge-center">
            <span className="radial-gauge-val">{totalMatches}</span>
            <span className="radial-gauge-lbl">PII</span>
          </div>
        </div>

        <div className="radial-gauge-meta">
          <span className="meta-headline">Signature Telemetry</span>
          <span className="meta-sub">
            {totalMatches > 0 ? `${totalMatches} sensitive elements verified locally` : 'Awaiting input stream'}
          </span>
          <div className="mini-status-chip">
            <span className="emerald-dot" aria-hidden="true" />
            <span>Deterministic Regex + Luhn Mod-10</span>
          </div>
        </div>
      </div>

      {/* Monochrome Spectrum Bar */}
      <div className="spectrum-strip-box">
        <div
          className="spectrum-bar"
          role="progressbar"
          aria-valuenow={totalMatches}
          aria-valuemin={0}
          aria-valuemax={Math.max(1, totalMatches)}
          aria-label="Detected entity distribution"
        >
          {totalMatches === 0 ? (
            <div className="spectrum-empty" />
          ) : (
            ALL_ENTITY_TYPES.map((type) => {
              const count = counts[type];
              if (count === 0) return null;
              const segPct = (count / totalMatches) * 100;
              return (
                <div
                  key={type}
                  className="spectrum-segment"
                  style={{ width: `${segPct}%`, backgroundColor: ENTITY_SHADES[type] }}
                  title={`${ENTITY_LABELS[type]}: ${count} (${segPct.toFixed(1)}%)`}
                />
              );
            })
          )}
        </div>
      </div>

      {/* 6 Entities Metric Cards Grid */}
      <div className="analytics-mini-grid">
        <div className="stat-card stat-card-total glass-elevated">
          <div className="stat-card-top">
            <span className="stat-label">TOTAL PII</span>
            <span className="stat-icon-box">
              <ShieldCheckIcon width={12} height={12} />
            </span>
          </div>
          <div className="stat-value">{totalMatches}</div>
          <div className="stat-progress-track">
            <div
              className="stat-progress-fill"
              style={{ width: totalMatches > 0 ? '100%' : '0%' }}
            />
          </div>
        </div>

        {ALL_ENTITY_TYPES.map((type) => {
          const value = counts[type];
          const share = totalMatches > 0 ? (value / totalMatches) * 100 : 0;
          return (
            <div key={type} className={`stat-card${value > 0 ? ' has-matches' : ''}`}>
              <div className="stat-card-top">
                <span className="stat-label">{ENTITY_LABELS[type].toUpperCase()}</span>
                <span className="stat-icon-box">
                  <EntityIcon type={type} width={12} height={12} />
                </span>
              </div>
              <div className="stat-value" data-testid={`count-${type}`}>
                {value}
              </div>
              <div className="stat-progress-track">
                <div
                  className="stat-progress-fill"
                  style={{
                    width: `${share}%`,
                    backgroundColor: ENTITY_SHADES[type],
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
