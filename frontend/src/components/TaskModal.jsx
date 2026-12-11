import { useEffect, useId, useRef, useState } from 'react';
import { Coffee, X } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const CATEGORIES = ['Study', 'Coding', 'Lab', 'Project', 'Revision', 'Planning', 'Personal'];

export default function TaskModal({ open, onClose, onSave, initialDay, editTask, currentFreeDay = 'Saturday' }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Study');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [priority, setPriority] = useState('medium');
  const [notes, setNotes] = useState('');
  const [freeDay, setFreeDay] = useState(currentFreeDay);
  const [selectedDays, setSelectedDays] = useState([initialDay || 'Monday']);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setError('');
      setFreeDay(currentFreeDay || 'Saturday');
      if (editTask) {
        setTitle(editTask.title);
        setCategory(editTask.category || 'Study');
        setStartTime(editTask.start_time || '09:00');
        setEndTime(editTask.end_time || '10:00');
        setPriority(editTask.priority || 'medium');
        setNotes(editTask.notes || '');
        setSelectedDays([editTask.day_of_week]);
      } else {
        setTitle('');
        setCategory('Study');
        setStartTime('09:00');
        setEndTime('10:00');
        setPriority('medium');
        setNotes('');
        setSelectedDays([initialDay || 'Monday']);
      }
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, editTask, initialDay, currentFreeDay]);

  const handleFreeDayChange = (nextFreeDay) => {
    setFreeDay(nextFreeDay);
    if (!editTask && selectedDays.length > 1) {
      setSelectedDays((prev) => prev.filter((d) => d !== nextFreeDay));
    }
  };

  const toggleDay = (day) => {
    if (editTask) {
      setSelectedDays([day]);
      return;
    }
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const selectPresetDays = (preset) => {
    if (preset === 'weekdays') {
      setSelectedDays(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].filter((d) => d !== freeDay));
    } else if (preset === 'skip_free') {
      setSelectedDays(DAYS.filter((d) => d !== freeDay));
    } else if (preset === 'all') {
      setSelectedDays([...DAYS]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    if (selectedDays.length === 0) {
      setError('Select at least one day.');
      return;
    }
    if (startTime >= endTime) {
      setError('End time must be after start time.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: editTask?.id,
        title: title.trim(),
        category,
        start_time: startTime,
        end_time: endTime,
        priority,
        notes: notes.trim(),
        days: selectedDays,
        day_of_week: selectedDays[0],
        free_day: editTask ? undefined : freeDay,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save task.');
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
        <h2 id={titleId} style={{ fontSize: '1.25rem' }}>
          {editTask ? 'Edit Timetable Task' : 'Create Timetable Task'}
        </h2>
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
          {error && (
            <div
              role="status"
              aria-live="polite"
              style={{
                padding: '0.7rem 0.9rem',
                borderRadius: '10px',
                backgroundColor: 'var(--danger-soft)',
                border: '1px solid var(--danger-border)',
                color: 'var(--danger-text)',
                fontWeight: 600,
                fontSize: '0.88rem',
                marginBottom: '1rem',
              }}
            >
              {error}
            </div>
          )}

          <div className="form-field">
            <label className="form-label" htmlFor="task-title">
              Work / Task Name <span aria-hidden="true">*</span>
            </label>
            <input
              id="task-title"
              name="title"
              type="text"
              className="form-input"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., DBMS Normalization Lab"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div className="form-field">
              <label className="form-label" htmlFor="task-category">
                Category
              </label>
              <select
                id="task-category"
                name="category"
                className="form-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="task-priority">
                Priority
              </label>
              <select
                id="task-priority"
                name="priority"
                className="form-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div className="form-field">
              <label className="form-label" htmlFor="task-start">
                Start Time <span aria-hidden="true">*</span>
              </label>
              <input
                id="task-start"
                name="start_time"
                type="time"
                className="form-input"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="task-end">
                End Time <span aria-hidden="true">*</span>
              </label>
              <input
                id="task-end"
                name="end_time"
                type="time"
                className="form-input"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          {!editTask && (
            <div
              className="form-field"
              style={{
                padding: '0.8rem 0.95rem',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--success-soft)',
                border: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                }}
              >
                <label
                  htmlFor="task-free-day"
                  className="form-label"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}
                >
                  <Coffee size={16} color="var(--success)" aria-hidden="true" />
                  <span>Set Your Weekly Free Day</span>
                </label>
                <select
                  id="task-free-day"
                  className="form-select"
                  value={freeDay}
                  onChange={(e) => handleFreeDayChange(e.target.value)}
                  style={{ inlineSize: 'auto', minBlockSize: '38px', padding: '0.35rem 0.75rem' }}
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <span className="form-hint" style={{ marginTop: '0.25rem' }}>
                {freeDay} is kept free by default and acts as your overflow day if weekday tasks stay pending.
              </span>
            </div>
          )}

          <div className="form-field">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.4rem',
              }}
            >
              <span className="form-label">
                {editTask ? 'Day of Week' : 'Apply to Day(s) — Custom Day / Week Builder'}
              </span>
              {!editTask && (
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => selectPresetDays('weekdays')}
                    style={{ minBlockSize: '28px', padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
                  >
                    Mon–Fri
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => selectPresetDays('skip_free')}
                    style={{ minBlockSize: '28px', padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
                  >
                    Week (Skip {freeDay.slice(0, 3)})
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => selectPresetDays('all')}
                    style={{ minBlockSize: '28px', padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
                  >
                    All 7 Days
                  </button>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.3rem' }}>
              {DAYS.map((day) => {
                const active = selectedDays.includes(day);
                const isFree = day === freeDay;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    aria-pressed={active}
                    style={{
                      padding: '0.45rem 0.75rem',
                      borderRadius: '999px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      border: active ? '1.5px solid var(--brand)' : '1px solid var(--border-strong)',
                      backgroundColor: active ? 'var(--brand-soft)' : 'var(--bg-elevated)',
                      color: active ? 'var(--brand)' : 'var(--text-secondary)',
                    }}
                  >
                    {day.slice(0, 3)}
                    {isFree ? ' (Free)' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-field" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="task-notes">
              Notes (optional)
            </label>
            <textarea
              id="task-notes"
              name="notes"
              className="form-textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add chapters, links, or goals..."
            />
          </div>
        </div>

        <div className="dialog-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : editTask ? 'Save Changes' : 'Add to Timetable'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
