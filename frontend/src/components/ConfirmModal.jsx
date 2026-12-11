import { useEffect, useId, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';

export default function ConfirmModal({ open, onClose, onConfirmRefresh, freeDay = 'Saturday' }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [refreshMode, setRefreshMode] = useState('repeat_unchecked');
  const [carryPending, setCarryPending] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleConfirm = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onConfirmRefresh({ refresh_mode: refreshMode, carry_pending: carryPending });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      closedby="any"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <div className="dialog-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <RefreshCw size={20} color="var(--brand)" aria-hidden="true" />
          <h2 id={titleId} style={{ fontSize: '1.2rem' }}>
            Finish Week &amp; Refresh Timetable
          </h2>
        </div>
        <button
          type="button"
          className="btn-ghost"
          aria-label="Close dialog"
          onClick={onClose}
          style={{ padding: '0.4rem', borderRadius: '8px' }}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleConfirm}>
        <div className="dialog-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
            This archives all of this week&apos;s completion data into your MySQL database (viewable in
            Monthly Performance) and creates a clean, refreshed timetable for next week with{' '}
            {freeDay} reset as your Free Day.
          </p>

          <fieldset
            style={{
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.9rem 1rem',
              margin: 0,
            }}
          >
            <legend style={{ fontWeight: 700, fontSize: '0.88rem', paddingInline: '0.4rem' }}>
              Next Week Setup
            </legend>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="refresh-mode"
                  checked={refreshMode === 'repeat_unchecked'}
                  onChange={() => setRefreshMode('repeat_unchecked')}
                  style={{ marginTop: '0.25rem' }}
                />
                <span>
                  <strong>Refresh same weekly structure (unchecked)</strong>
                  <br />
                  <span className="form-hint">
                    Keeps your recurring timetable slots reset to fresh &amp; unticked, {freeDay} free.
                  </span>
                </span>
              </label>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="refresh-mode"
                  checked={refreshMode === 'blank'}
                  onChange={() => setRefreshMode('blank')}
                  style={{ marginTop: '0.25rem' }}
                />
                <span>
                  <strong>Start blank week</strong>
                  <br />
                  <span className="form-hint">
                    Start next week empty so you can build fresh or apply a new readymade template.
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={carryPending}
              onChange={(e) => setCarryPending(e.target.checked)}
            />
            <span>Carry any unfinished pending tasks into next Monday automatically</span>
          </label>
        </div>

        <div className="dialog-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <RefreshCw size={16} aria-hidden="true" />
            <span>{submitting ? 'Refreshing...' : 'Archive & Refresh Week'}</span>
          </button>
        </div>
      </form>
    </dialog>
  );
}
