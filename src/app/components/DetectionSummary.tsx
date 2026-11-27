import { ALL_ENTITY_TYPES, type EntityCounts, type EntityType } from '../../types.ts';
import { ENTITY_LABELS } from '../helpers.ts';
import { BarcodeIcon, EntityIcon, ShieldCheckIcon } from './Icons.tsx';

interface DetectionSummaryProps {
  readonly counts: EntityCounts;
  readonly totalMatches: number;
  readonly compact?: boolean;
}

const ENTITY_SHADES: Record<EntityType, string> = {
  EMAIL: '#F5F5F5',
  PHONE: '#D4D4D8',
  IPV4: '#A1A1AA',
  PAN: '#71717A',
  AADHAAR: '#52525B',
  CREDIT_CARD: '#3F3F46',
};

export function DetectionSummary({ counts, totalMatches, compact = false }: DetectionSummaryProps) {
  return (
    <section
      id="overview-section"
      className={`glass-panel analytics-panel${compact ? ' is-compact' : ''}`}
      aria-label="Detection analytics"
    >
      <div className="panel-head-row">
        <div className="panel-title-cluster">
          <BarcodeIcon width={15} height={15} className="muted-icon" />
          <h2 className="panel-heading">Detection Analytics</h2>
          <span className="pill-tag">{totalMatches} SIGNATURES</span>
        </div>

        <div className="spectrum-inline-meta">
          <span className="meta-caption">
            {totalMatches > 0 ? 'Live classification distribution' : 'Zero matches in buffer'}
          </span>
        </div>
      </div>

      {/* Monochrome Distribution Bar */}
      <div className="spectrum-box glass-subtle">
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
              const pct = (count / totalMatches) * 100;
              return (
                <div
                  key={type}
                  className="spectrum-segment"
                  style={{ width: `${pct}%`, backgroundColor: ENTITY_SHADES[type] }}
                  title={`${ENTITY_LABELS[type]}: ${count} (${pct.toFixed(1)}%)`}
                />
              );
            })
          )}
        </div>

        {totalMatches > 0 && (
          <div className="spectrum-legend">
            {ALL_ENTITY_TYPES.filter((type) => counts[type] > 0).map((type) => {
              const count = counts[type];
              const pct = Math.round((count / totalMatches) * 100);
              return (
                <span key={type} className="spectrum-legend-chip">
                  <span
                    className="spectrum-swatch"
                    style={{ backgroundColor: ENTITY_SHADES[type] }}
                    aria-hidden="true"
                  />
                  <span className="spectrum-name">{ENTITY_LABELS[type]}</span>
                  <span className="spectrum-pct">{pct}%</span>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* 6 Entities + Total Stat Grid */}
      <div className="analytics-grid">
        <div className="stat-card stat-card-total glass-elevated">
          <div className="stat-card-top">
            <span className="stat-label">TOTAL</span>
            <span className="stat-icon-box">
              <ShieldCheckIcon width={13} height={13} />
            </span>
          </div>
          <div className="stat-value" data-testid="count-total">
            {totalMatches}
          </div>
          <div className="stat-foot">Verified entities</div>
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
                  <EntityIcon type={type} width={13} height={13} />
                </span>
              </div>
              <div className="stat-value" data-testid={`count-${type}`}>
                {value}
              </div>
              <div className="stat-foot">
                {value > 0 ? `${Math.round(share)}% of total` : 'No matches'}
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
    </section>
  );
}
