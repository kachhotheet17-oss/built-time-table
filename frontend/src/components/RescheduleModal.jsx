import { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, CalendarArrowUp, X } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function getSecondDay(dayName) {
  const idx = DAYS.indexOf(dayName);
  if (idx === -1) return 'Tuesday';
  return DAYS[(idx + 1) % DAYS.length];
}

export default function RescheduleModal({ open, task, onClose, onConfirm, freeDay = 'Saturday' }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  const [targetDay, setTargetDay] = useState('Tuesday');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && task) {
      setError('');
      setTargetDay(getSecondDay(task.day_of_week));
      setStartTime(task.start_time || '10:00');
      setEndTime(task.end_time || '11:00');
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, task]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (startTime >= endTime) {
      setError('End time must be after start time.');
      return;
    }
    setSaving(true);
    try {
      await onConfirm({
        task_id: task.id,
        target_day: targetDay,
        start_time: startTime,
        end_time: endTime,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to reschedule pending work.');
    } finally {
      setSaving(false);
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
          <AlertTriangle size={20} color="var(--danger)" aria-hidden="true" />
          <h2 id={titleId} style={{ fontSize: '1.2rem' }}>
            Schedule Pending Work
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

      <form onSubmit={handleSubmit}>
        <div className="dialog-body">
          {task && (
            <div
              className="pending-task-card"
              style={{ padding: '0.9rem 1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.1rem' }}
            >
              <div className="pending-warning-text" style={{ marginBottom: '0.25rem' }}>
                This work is pending (from {task.day_of_week})
              </div>
              <div style={{ fontWeight: 700, fontSize: '1rem' }}>{task.title}</div>
            </div>
          )}

          {error && (
            <div
              role="status"
              style={{
                padding: '0.7rem 0.9rem',
                borderRadius: '10px',
                backgroundColor: 'var(--danger-soft)',
                color: 'var(--danger-text)',
                fontWeight: 600,
                fontSize: '0.88rem',
                marginBottom: '1rem',
              }}
            >
              {error}
            </div>
          )}

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>
            Set a time slot in the second day&apos;s timetable (or route it into {freeDay}, your Free
            Day) so this work is never pending forever.
          </p>

          <div className="form-field">
            <label className="form-label" htmlFor="reschedule-day">
              Target Day
            </label>
            <select
              id="reschedule-day"
              className="form-select"
              value={targetDay}
              onChange={(e) => setTargetDay(e.target.value)}
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                  {task && d === getSecondDay(task.day_of_week) ? ' (Second / Next Day)' : ''}
                  {d === freeDay ? ' (Free Day Buffer)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="reschedule-start">
                New Start Time
              </label>
              <input
                id="reschedule-start"
                type="time"
                className="form-input"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>

            <div className="form-field" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="reschedule-end">
                New End Time
              </label>
              <input
                id="reschedule-end"
                type="time"
                className="form-input"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="dialog-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <CalendarArrowUp size={16} aria-hidden="true" />
            <span>{saving ? 'Scheduling...' : `Set Time in ${targetDay}`}</span>
          </button>
        </div>
      </form>
    </dialog>
  );
}
