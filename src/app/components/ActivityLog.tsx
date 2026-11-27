import { useMemo, useState } from 'react';
import { RedactionMode } from '../../types.ts';
import type { AuditLogEntry } from '../helpers.ts';
import { ActivityIcon, ChevronDownIcon, FilterIcon, TerminalIcon, TrashIcon } from './Icons.tsx';

interface ActivityLogProps {
  readonly entries: readonly AuditLogEntry[];
  readonly onClearLog: () => void;
}

type ModeFilter = 'ALL' | RedactionMode;

export function ActivityLog({ entries, onClearLog }: ActivityLogProps) {
  const [filterMode, setFilterMode] = useState<ModeFilter>('ALL');

  const filteredEntries = useMemo(() => {
    if (filterMode === 'ALL') {
      return entries;
    }
    return entries.filter((entry) => entry.mode === filterMode);
  }, [entries, filterMode]);

  return (
    <section
      id="activity-section"
      className="glass-panel activity-panel"
      aria-label="Session activity and audit log"
    >
      <div className="panel-head-row">
        <div className="panel-title-cluster">
          <ActivityIcon width={15} height={15} className="muted-icon" />
          <h2 className="panel-heading">Activity Log</h2>
          <span className="pill-tag">IN-MEMORY • ZERO PII</span>
        </div>

        <div className="action-toolbar">
          <div className="glass-select-wrap" title="Filter activity entries by redaction mode">
            <FilterIcon width={13} height={13} className="select-leading-icon" />
            <select
              className="glass-select"
              aria-label="Filter activity by sanitization mode"
              value={filterMode}
              onChange={(event) => setFilterMode(event.target.value as ModeFilter)}
            >
              <option value="ALL">All Modes</option>
              <option value={RedactionMode.FULL_MASK}>Full Mask</option>
              <option value={RedactionMode.PARTIAL_MASK}>Partial Mask</option>
              <option value={RedactionMode.PSEUDONYMIZE}>Pseudonymize</option>
            </select>
            <ChevronDownIcon width={13} height={13} className="select-trailing-icon" />
          </div>

          <button
            type="button"
            className="btn btn-ghost-danger"
            onClick={onClearLog}
            disabled={entries.length === 0}
            title="Clear session activity entries"
          >
            <TrashIcon width={13} height={13} />
            <span>Clear Log</span>
          </button>
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <div className="empty-box glass-elevated">
          <TerminalIcon width={20} height={20} className="empty-icon" />
          <span className="empty-title">
            {entries.length === 0 ? 'No Activity Logged Yet' : 'No Entries Match Selected Filter'}
          </span>
          <span className="empty-sub">
            Mode switches, file imports, sanitization counts, and exports are recorded in ephemeral RAM without raw PII.
          </span>
        </div>
      ) : (
        <div className="audit-table-shell glass-elevated">
          <table className="audit-table">
            <thead>
              <tr>
                <th>TIMESTAMP</th>
                <th>SESSION ACTION</th>
                <th>MODE</th>
                <th>DETECTED</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((entry) => (
                <tr key={entry.id}>
                  <td className="audit-mono">{entry.timestamp}</td>
                  <td className="audit-desc">{entry.activity}</td>
                  <td>
                    <span className="pill-tag">{entry.mode}</span>
                  </td>
                  <td className="audit-mono audit-right">{entry.entityCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
