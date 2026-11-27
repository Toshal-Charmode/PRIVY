import { useMemo, useState } from 'react';
import { RedactionMode } from '../../types.ts';
import type { AuditLogEntry } from '../helpers.ts';
import { ActivityIcon, ChevronDownIcon, FilterIcon, TerminalIcon, TrashIcon } from './Icons.tsx';

interface ActivityLogProps {
  readonly entries: readonly AuditLogEntry[];
  readonly onClearLog: () => void;
  readonly compact?: boolean;
}

type ModeFilter = 'ALL' | RedactionMode;

export function ActivityLog({ entries, onClearLog, compact = false }: ActivityLogProps) {
  const [filterMode, setFilterMode] = useState<ModeFilter>('ALL');

  const filteredEntries = useMemo(() => {
    if (filterMode === 'ALL') {
      return entries;
    }
    return entries.filter((entry) => entry.mode === filterMode);
  }, [entries, filterMode]);

  return (
    <div
      id="activity-section"
      className={`intelligence-card glass-panel activity-card${compact ? ' is-compact' : ''}`}
      aria-label="Session activity and audit log"
    >
      <div className="panel-head-row">
        <div className="panel-title-cluster">
          <ActivityIcon width={14} height={14} className="muted-icon" />
          <h3 className="intelligence-card-title">Activity Log</h3>
        </div>

        <div className="action-toolbar">
          <div className="glass-select-wrap" title="Filter activity by mode">
            <FilterIcon width={12} height={12} className="select-leading-icon" />
            <select
              className="glass-select mini"
              aria-label="Filter activity by sanitization mode"
              value={filterMode}
              onChange={(event) => setFilterMode(event.target.value as ModeFilter)}
            >
              <option value="ALL">All Modes</option>
              <option value={RedactionMode.FULL_MASK}>Full Mask</option>
              <option value={RedactionMode.PARTIAL_MASK}>Partial Mask</option>
              <option value={RedactionMode.PSEUDONYMIZE}>Pseudonymize</option>
            </select>
            <ChevronDownIcon width={12} height={12} className="select-trailing-icon" />
          </div>

          <button
            type="button"
            className="btn btn-ghost-danger mini"
            onClick={onClearLog}
            disabled={entries.length === 0}
            title="Clear activity log"
          >
            <TrashIcon width={12} height={12} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <div className="empty-box glass-subtle">
          <TerminalIcon width={18} height={18} className="empty-icon" />
          <span className="empty-title">
            {entries.length === 0 ? 'No session events logged' : 'No matching entries'}
          </span>
          <span className="empty-sub">
            Session events and detection counts are stored in volatile RAM without raw PII.
          </span>
        </div>
      ) : (
        <div className="audit-table-shell glass-subtle">
          <table className="audit-table mini">
            <thead>
              <tr>
                <th>TIME</th>
                <th>ACTION</th>
                <th>MODE</th>
                <th>COUNT</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((entry) => (
                <tr key={entry.id}>
                  <td className="audit-mono">{entry.timestamp}</td>
                  <td className="audit-desc">{entry.activity}</td>
                  <td>
                    <span className="pill-tag tiny">{entry.mode}</span>
                  </td>
                  <td className="audit-mono audit-right">{entry.entityCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
