import { useEffect, useId, useRef, useState } from 'react';
import { Check, Layers, Sparkles, X } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function TemplatesModal({ open, templates, onClose, onApply, freeDay = 'Saturday' }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  const [selectedSlug, setSelectedSlug] = useState('');
  const [previewDay, setPreviewDay] = useState('Monday');
  const [applyMode, setApplyMode] = useState('replace');
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (templates.length > 0 && !selectedSlug) {
        setSelectedSlug(templates[0].slug);
      }
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, templates, selectedSlug]);

  const activeTemplate = templates.find((t) => t.slug === selectedSlug) || templates[0];
  const daySlots = activeTemplate?.slots?.[previewDay] || [];

  const handleApply = async () => {
    if (!activeTemplate) return;
    setApplying(true);
    try {
      await onApply(activeTemplate.slug, applyMode);
      onClose();
    } finally {
      setApplying(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog dialog-wide"
      closedby="any"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <div className="dialog-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Layers size={20} color="var(--brand)" aria-hidden="true" />
          <h2 id={titleId} style={{ fontSize: '1.25rem' }}>
            Select a Readymade Timetable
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

      <div className="dialog-body">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1rem',
          }}
        >
          {/* Template List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {templates.map((tpl) => {
              const isSelected = activeTemplate?.slug === tpl.slug;
              return (
                <button
                  key={tpl.slug}
                  type="button"
                  onClick={() => setSelectedSlug(tpl.slug)}
                  style={{
                    textAlign: 'left',
                    padding: '0.9rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    border: isSelected ? '2px solid var(--brand)' : '1px solid var(--border-strong)',
                    backgroundColor: isSelected ? 'var(--brand-soft)' : 'var(--bg-elevated)',
                    transition: 'transform 0.2s ease, border-color 0.2s ease',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.25rem',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: 'var(--brand)',
                      }}
                    >
                      {tpl.category}
                    </span>
                    {isSelected && <Check size={16} color="var(--brand)" aria-hidden="true" />}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem', marginBottom: '0.25rem' }}>
                    {tpl.name}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {tpl.description}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Preview Pane */}
          <div
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>Schedule Preview</span>
              <span className="form-hint">{freeDay} will be kept as your Free Day</span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {DAYS.map((d) => {
                const active = previewDay === d;
                const count = activeTemplate?.slots?.[d]?.length || 0;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setPreviewDay(d)}
                    style={{
                      padding: '0.35rem 0.65rem',
                      borderRadius: '999px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      border: active ? '1.5px solid var(--brand)' : '1px solid var(--border)',
                      backgroundColor: active ? 'var(--brand)' : 'var(--bg-surface)',
                      color: active ? 'var(--brand-text)' : 'var(--text-secondary)',
                    }}
                  >
                    {d.slice(0, 3)} ({count})
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxBlockSize: '280px', overflowY: 'auto' }}>
              {daySlots.length === 0 ? (
                <div
                  style={{
                    padding: '1.5rem 1rem',
                    textAlign: 'center',
                    borderRadius: '10px',
                    backgroundColor: 'var(--success-soft)',
                    color: 'var(--success)',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                  }}
                >
                  {previewDay === 'Saturday'
                    ? 'Saturday Free Day — Reserved for rest or pending task overflow!'
                    : 'No tasks scheduled for this day.'}
                </div>
              ) : (
                daySlots.map((slot, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '0.65rem 0.8rem',
                      borderRadius: '10px',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.6rem',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{slot.title}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {slot.category} • {slot.priority} priority
                      </div>
                    </div>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.78rem',
                        color: 'var(--brand)',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {slot.start_time}–{slot.end_time}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: '0.75rem',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.75rem',
                alignItems: 'center',
              }}
            >
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', fontWeight: 600 }}>
                <input
                  type="radio"
                  name="apply-mode"
                  checked={applyMode === 'replace'}
                  onChange={() => setApplyMode('replace')}
                />
                Replace this week&apos;s tasks
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', fontWeight: 600 }}>
                <input
                  type="radio"
                  name="apply-mode"
                  checked={applyMode === 'merge'}
                  onChange={() => setApplyMode('merge')}
                />
                Merge with existing
              </label>
            </div>
          </div>
        </div>
      </div>

      <div className="dialog-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={applying || !activeTemplate}
          onClick={handleApply}
        >
          <Sparkles size={16} aria-hidden="true" />
          <span>{applying ? 'Applying...' : 'Apply Readymade Timetable'}</span>
        </button>
      </div>
    </dialog>
  );
}
