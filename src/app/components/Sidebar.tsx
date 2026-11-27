import { ALL_ENTITY_TYPES } from '../../types.ts';
import {
  ActivityIcon,
  LayersIcon,
  LockIcon,
  ShieldCheckIcon,
  SlidersIcon,
  TerminalIcon,
} from './Icons.tsx';

export type WorkspaceNavSection = 'overview' | 'workspace' | 'activity' | 'system';

interface SidebarProps {
  readonly activeSection: WorkspaceNavSection;
  readonly totalMatches: number;
  readonly activityCount: number;
  readonly onSelectSection: (section: WorkspaceNavSection) => void;
}

export function Sidebar({
  activeSection,
  totalMatches,
  activityCount,
  onSelectSection,
}: SidebarProps) {
  return (
    <aside className="sidebar glass-panel" aria-label="Privacy studio navigation">
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <div className="brand-emblem" aria-hidden="true">
            <ShieldCheckIcon width={18} height={18} />
          </div>
          <div className="brand-meta">
            <div className="brand-title-line">
              <span className="brand-name">PRIVY</span>
              <span className="brand-tag">PRO</span>
            </div>
            <span className="brand-sub">Privacy Engine</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Workspace navigation">
          <span className="nav-group-label">STUDIO CONSOLE</span>

          <button
            type="button"
            className={`nav-btn${activeSection === 'overview' ? ' is-active' : ''}`}
            aria-current={activeSection === 'overview' ? 'page' : undefined}
            onClick={() => onSelectSection('overview')}
          >
            <span className="nav-btn-left">
              <LayersIcon width={15} height={15} />
              <span>Overview</span>
            </span>
            <span className="nav-kbd">01</span>
          </button>

          <button
            type="button"
            className={`nav-btn${activeSection === 'workspace' ? ' is-active' : ''}`}
            aria-current={activeSection === 'workspace' ? 'page' : undefined}
            onClick={() => onSelectSection('workspace')}
          >
            <span className="nav-btn-left">
              <SlidersIcon width={15} height={15} />
              <span>Sanitization Workspace</span>
            </span>
            {totalMatches > 0 ? (
              <span className="nav-badge is-highlighted">{totalMatches}</span>
            ) : (
              <span className="nav-kbd">02</span>
            )}
          </button>

          <button
            type="button"
            className={`nav-btn${activeSection === 'activity' ? ' is-active' : ''}`}
            aria-current={activeSection === 'activity' ? 'page' : undefined}
            onClick={() => onSelectSection('activity')}
          >
            <span className="nav-btn-left">
              <ActivityIcon width={15} height={15} />
              <span>Activity Log</span>
            </span>
            {activityCount > 0 ? (
              <span className="nav-badge">{activityCount}</span>
            ) : (
              <span className="nav-kbd">03</span>
            )}
          </button>

          <button
            type="button"
            className={`nav-btn${activeSection === 'system' ? ' is-active' : ''}`}
            aria-current={activeSection === 'system' ? 'page' : undefined}
            onClick={() => onSelectSection('system')}
          >
            <span className="nav-btn-left">
              <TerminalIcon width={15} height={15} />
              <span>System Information</span>
            </span>
            <span className="nav-kbd">04</span>
          </button>
        </nav>
      </div>

      <div className="sidebar-footer">
        <div className="privacy-status-card glass-elevated">
          <div className="privacy-status-head">
            <span className="emerald-dot" aria-hidden="true" />
            <span className="privacy-status-title">PRIVACY ENGINE</span>
            <LockIcon width={12} height={12} className="privacy-lock-icon" />
          </div>
          <p className="privacy-status-desc">
            Client-isolated runtime. All {ALL_ENTITY_TYPES.length} detectors and salted tokens operate solely in device memory.
          </p>
          <div className="privacy-status-metrics">
            <div className="status-kv">
              <span className="kv-label">RAM-ONLY</span>
              <span className="kv-val">VOLATILE</span>
            </div>
            <div className="status-kv">
              <span className="kv-label">NETWORK</span>
              <span className="kv-val">0 CALLS</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
