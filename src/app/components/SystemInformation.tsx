import { CpuIcon, LayersIcon, LockIcon, ShieldCheckIcon, TerminalIcon } from './Icons.tsx';

export function SystemInformation() {
  return (
    <section
      id="system-section"
      className="glass-panel system-panel"
      aria-label="System information and architecture specifications"
    >
      <div className="panel-head-row">
        <div className="panel-title-cluster">
          <CpuIcon width={15} height={15} className="muted-icon" />
          <h2 className="panel-heading">System Information</h2>
          <span className="pill-tag">CLIENT ENGINE v1.0</span>
        </div>
        <span className="live-state-pill">
          <span className="pulse-dot" aria-hidden="true" />
          <span>Client-Only Runtime</span>
        </span>
      </div>

      <div className="spec-grid">
        <article className="spec-card glass-elevated">
          <header className="spec-card-head">
            <ShieldCheckIcon width={15} height={15} className="muted-icon" />
            <h3>Execution Architecture</h3>
          </header>
          <ul className="spec-list">
            <li>
              <strong>Runtime:</strong> Pure TypeScript engine executing locally inside browser memory.
            </li>
            <li>
              <strong>Network Policy:</strong> Strict air-gapped posture with zero fetch calls or telemetry.
            </li>
            <li>
              <strong>Storage Policy:</strong> Ephemeral RAM only — no localStorage, sessionStorage, or cookies.
            </li>
          </ul>
        </article>

        <article className="spec-card glass-elevated">
          <header className="spec-card-head">
            <LockIcon width={15} height={15} className="muted-icon" />
            <h3>Cryptographic Pseudonymization</h3>
          </header>
          <ul className="spec-list">
            <li>
              <strong>Hash Core:</strong> Synchronous SHA-256 (FIPS 180-4) with per-session salt.
            </li>
            <li>
              <strong>Entropy Source:</strong> Ephemeral random salt seeded via <code>crypto.getRandomValues()</code>.
            </li>
            <li>
              <strong>Canonicalization:</strong> Normalizes separators and casing so repeated identifiers stay consistent.
            </li>
          </ul>
        </article>

        <article className="spec-card glass-elevated">
          <header className="spec-card-head">
            <LayersIcon width={15} height={15} className="muted-icon" />
            <h3>Deterministic Detection</h3>
          </header>
          <ul className="spec-list">
            <li>
              <strong>Overlap Resolution:</strong> Longest-span-first priority matrix for deterministic tie breaking.
            </li>
            <li>
              <strong>Card Verification:</strong> Luhn Mod-10 checksum validation rejecting repeated-digit sequences.
            </li>
            <li>
              <strong>IPv4 Bounds:</strong> Validated 0–255 octets rejecting malformed leading zeros.
            </li>
          </ul>
        </article>

        <article className="spec-card glass-elevated">
          <header className="spec-card-head">
            <TerminalIcon width={15} height={15} className="muted-icon" />
            <h3>RFC 4180 CSV Engine</h3>
          </header>
          <ul className="spec-list">
            <li>
              <strong>Structure:</strong> Preserves quoted fields, embedded commas, escaped quotes (<code>""</code>), and newlines.
            </li>
            <li>
              <strong>BOM Support:</strong> Honors UTF-8 BOM (<code>\uFEFF</code>) cleanly without corrupting columns.
            </li>
            <li>
              <strong>Line Endings:</strong> Maintains original CRLF / LF boundaries across exports.
            </li>
          </ul>
        </article>
      </div>
    </section>
  );
}
