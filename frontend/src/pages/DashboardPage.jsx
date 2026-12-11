import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarArrowUp,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Coffee,
  Edit3,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client';
import ConfirmModal from '../components/ConfirmModal';
import RescheduleModal from '../components/RescheduleModal';
import TaskModal from '../components/TaskModal';
import TemplatesModal from '../components/TemplatesModal';
import TiltCard3D from '../components/TiltCard3D';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function getTodayName() {
  const idx = (new Date().getDay() + 6) % 7; // Monday=0 .. Sunday=6
  return DAYS[idx];
}

function addDaysISO(isoDate, days) {
  const dt = new Date(`${isoDate}T00:00:00`);
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}

export default function DashboardPage({ onNavigate }) {
  const [timetable, setTimetable] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [weekStart, setWeekStart] = useState('');
  const [selectedDay, setSelectedDay] = useState(getTodayName);
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [refreshModalOpen, setRefreshModalOpen] = useState(false);

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 4200);
  }, []);

  const loadData = useCallback(async (targetWeek = weekStart) => {
    setLoading(true);
    try {
      const [tt, tplRes] = await Promise.all([
        api.getTimetable(targetWeek || undefined),
        api.getTemplates(),
      ]);
      setTimetable(tt);
      setWeekStart(tt.week_start);
      setTemplates(tplRes.templates || []);
    } catch (err) {
      showToast(err.message || 'Failed to load timetable.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [weekStart, showToast]);

  useEffect(() => {
    loadData('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dayTasks = useMemo(() => {
    return timetable?.days?.[selectedDay] || [];
  }, [timetable, selectedDay]);

  // Keep active focus task synced to the first uncompleted task on the selected day
  const focusedTask = useMemo(() => {
    if (activeTaskId) {
      const found = dayTasks.find(
        (t) => t.id === activeTaskId && (t.status === 'scheduled' || t.status === 'pending')
      );
      if (found) return found;
    }
    return dayTasks.find((t) => t.status === 'scheduled' || t.status === 'pending') || null;
  }, [dayTasks, activeTaskId]);

  const upcomingNextTask = useMemo(() => {
    if (!focusedTask) return null;
    const remaining = dayTasks.filter(
      (t) => (t.status === 'scheduled' || t.status === 'pending') && t.id !== focusedTask.id
    );
    return remaining[0] || null;
  }, [dayTasks, focusedTask]);

  const handleToggleTask = async (task) => {
    try {
      const res = await api.toggleTask(task.id);
      await loadData(weekStart);
      if (res.task.status === 'completed') {
        if (res.next_task) {
          setActiveTaskId(res.next_task.id);
          showToast(`Completed "${res.task.title}"! Switched to next task: "${res.next_task.title}".`);
        } else {
          setActiveTaskId(null);
          showToast(`Completed "${res.task.title}"! All scheduled tasks for ${selectedDay} are done!`);
        }
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const handleSaveTask = async (payload) => {
    if (payload.id) {
      await api.updateTask(payload.id, payload);
      showToast('Task updated successfully.');
    } else {
      const res = await api.createTasks({ ...payload, week_start: weekStart });
      showToast(`Added ${res.count} task(s) to your timetable.`);
    }
    await loadData(weekStart);
  };

  const handleDeleteTask = async (task) => {
    try {
      await api.deleteTask(task.id);
      showToast(`Deleted "${task.title}".`);
      await loadData(weekStart);
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const handleApplyTemplate = async (slug, mode) => {
    const res = await api.applyTemplate(slug, { week_start: weekStart, mode });
    showToast(res.message);
    await loadData(weekStart);
  };

  const handleEndDay = async () => {
    try {
      const res = await api.endDay({ week_start: weekStart, day_of_week: selectedDay });
      showToast(res.message, res.flagged_pending > 0 ? 'danger' : 'success');
      await loadData(weekStart);
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const handleRescheduleConfirm = async (payload) => {
    const res = await api.rescheduleTask(payload);
    showToast(res.message);
    setSelectedDay(payload.target_day);
    await loadData(weekStart);
  };

  const handleAutoReschedule = async (strategy) => {
    try {
      const res = await api.autoReschedulePending({ week_start: weekStart, strategy });
      showToast(res.message);
      if ((strategy === 'free_day' || strategy === 'saturday') && res.moved > 0) {
        setSelectedDay(res.target_free_day || freeDay);
      }
      await loadData(weekStart);
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const handleFreeDayChange = async (nextFreeDay) => {
    try {
      const res = await api.updateFreeDay(nextFreeDay);
      showToast(res.message);
      await loadData(weekStart);
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const handleWeeklyRefresh = async (opts) => {
    const res = await api.weeklyRefresh({ week_start: weekStart, ...opts });
    showToast(res.message);
    setWeekStart(res.new_week_start);
    setSelectedDay('Monday');
    await loadData(res.new_week_start);
  };

  const changeWeek = (deltaDays) => {
    if (!weekStart) return;
    const nextWk = addDaysISO(weekStart, deltaDays);
    setWeekStart(nextWk);
    loadData(nextWk);
  };

  const freeDay = timetable?.free_day || 'Saturday';
  const pendingTasks = timetable?.pending_tasks || [];
  const weekStats = timetable?.stats || { total: 0, completed: 0, pending: 0, scheduled: 0 };
  const weekProgress = weekStats.total > 0 ? Math.round((weekStats.completed / weekStats.total) * 100) : 0;

  const dayCompletedCount = dayTasks.filter((t) => t.status === 'completed').length;
  const dayPendingCount = dayTasks.filter((t) => t.status === 'pending').length;

  return (
    <main className="container" style={{ paddingBlock: '1.75rem 3.5rem' }}>
      {/* Live Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-in"
          style={{
            position: 'fixed',
            bottom: '1.25rem',
            right: '1.25rem',
            zIndex: 60,
            maxInlineSize: 'min(420px, calc(100vw - 2rem))',
            padding: '0.9rem 1.15rem',
            borderRadius: 'var(--radius-md)',
            backgroundColor: toast.tone === 'danger' ? 'var(--danger)' : 'var(--bg-surface)',
            color: toast.tone === 'danger' ? '#ffffff' : 'var(--text-primary)',
            border: toast.tone === 'danger' ? 'none' : '1.5px solid var(--brand)',
            boxShadow: 'var(--shadow-lg)',
            fontWeight: 600,
            fontSize: '0.92rem',
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Top Toolbar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1.35rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: 'clamp(1.55rem, 3vw, 2.1rem)', marginBottom: '0.25rem' }}>
            Weekly Timetable Workspace
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Previous week"
              onClick={() => changeWeek(-7)}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.88rem', fontWeight: 600 }}>
              Week: {timetable?.week_start || '...'} → {timetable?.week_end || '...'}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Next week"
              onClick={() => changeWeek(7)}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.35rem 0.75rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
              fontSize: '0.86rem',
              fontWeight: 600,
              minBlockSize: '44px',
            }}
          >
            <Coffee size={15} color="var(--success)" aria-hidden="true" />
            <span>Free Day:</span>
            <select
              aria-label="Choose weekly Free Day"
              value={freeDay}
              onChange={(e) => handleFreeDayChange(e.target.value)}
              style={{
                font: 'inherit',
                fontWeight: 700,
                color: 'var(--brand)',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              {DAYS.map((d) => (
                <option key={d} value={d} style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setTemplatesModalOpen(true)}
          >
            <Layers size={17} aria-hidden="true" />
            <span>Readymade Timetables</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setRefreshModalOpen(true)}
          >
            <RefreshCw size={17} aria-hidden="true" />
            <span>Weekly Refresh</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingTask(null);
              setTaskModalOpen(true);
            }}
          >
            <Plus size={18} aria-hidden="true" />
            <span>Add Task / All-Day</span>
          </button>
        </div>
      </div>

      {/* Red Pending Work Warning Banner */}
      {pendingTasks.length > 0 && (
        <div
          className="pending-task-card animate-in"
          role="region"
          aria-label="Pending work alert"
          style={{
            borderRadius: 'var(--radius-lg)',
            padding: '1.1rem 1.35rem',
            marginBottom: '1.35rem',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <span className="pending-badge">
              <AlertTriangle size={14} aria-hidden="true" />
              {pendingTasks.length} Pending
            </span>
            <div>
              <div className="pending-warning-text">
                Warning: Unfinished tasks detected — This work is pending!
              </div>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Move pending tasks into the second day&apos;s timetable or route them to {freeDay} (your
                Free Day) so nothing stays pending forever.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleAutoReschedule('next_day')}
            >
              <CalendarArrowUp size={15} aria-hidden="true" />
              <span>Move All to Next Day</span>
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => handleAutoReschedule('free_day')}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>Schedule All in {freeDay} (Free Day)</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Grid: Active Focus Switcher + Weekly Progress 3D Card */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '1.15rem',
          marginBottom: '1.5rem',
        }}
      >
        <TiltCard3D maxTilt={4}>
          <div style={{ padding: '1.25rem 1.35rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.6rem',
              }}
            >
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase' }}>
                Active Focus • {selectedDay}
              </span>
              {focusedTask && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {focusedTask.start_time} – {focusedTask.end_time}
                </span>
              )}
            </div>

            {focusedTask ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.8rem' }}>
                  <div>
                    <h2 style={{ fontSize: '1.2rem', marginBottom: '0.2rem' }}>{focusedTask.title}</h2>
                    <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {focusedTask.category} • {focusedTask.priority} priority
                      {focusedTask.status === 'pending' ? ' • Marked Pending' : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleToggleTask(focusedTask)}
                  >
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>Tick &amp; Next</span>
                  </button>
                </div>

                {upcomingNextTask && (
                  <div
                    style={{
                      padding: '0.55rem 0.8rem',
                      borderRadius: '10px',
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      fontSize: '0.83rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Play size={14} color="var(--brand)" aria-hidden="true" />
                    <span>
                      Up Next: <strong>{upcomingNextTask.title}</strong> ({upcomingNextTask.start_time})
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.93rem', paddingBlock: '0.35rem' }}>
                {dayTasks.length === 0
                  ? selectedDay === freeDay
                    ? `${freeDay} is your Free Day! Enjoy your recharge day or pull in pending work if needed.`
                    : `No tasks scheduled for ${selectedDay}. Add tasks or apply a readymade template.`
                  : `Awesome! All ${dayTasks.length} task(s) on ${selectedDay} are handled.`}
              </div>
            )}
          </div>
        </TiltCard3D>

        <TiltCard3D maxTilt={4}>
          <div style={{ padding: '1.25rem 1.35rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase' }}>
                Weekly Completion
              </span>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => onNavigate('/analytics')}
                style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--brand)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
              >
                <span>Last Month Stats</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.65rem' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 700 }}>
                {weekProgress}%
              </span>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                ({weekStats.completed} of {weekStats.total} tasks completed)
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={weekProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              style={{
                inlineSize: '100%',
                blockSize: '10px',
                borderRadius: '999px',
                backgroundColor: 'var(--bg-subtle)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  inlineSize: `${weekProgress}%`,
                  blockSize: '100%',
                  borderRadius: '999px',
                  background: 'linear-gradient(90deg, var(--brand), var(--success))',
                  transition: 'width 0.45s var(--ease-spring)',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', fontSize: '0.82rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
              <span>Scheduled: {weekStats.scheduled}</span>
              <span style={{ color: weekStats.pending > 0 ? 'var(--danger)' : 'inherit', fontWeight: weekStats.pending > 0 ? 700 : 400 }}>
                Pending: {weekStats.pending}
              </span>
              <span>{freeDay}: {timetable?.is_free_day_empty ? 'Free Day' : 'Overflow Active'}</span>
            </div>
          </div>
        </TiltCard3D>
      </div>

      {/* 7-Day Selector Tabs */}
      <div
        role="tablist"
        aria-label="Days of the week"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))',
          gap: '0.65rem',
          marginBottom: '1.35rem',
        }}
      >
        {DAYS.map((day) => {
          const list = timetable?.days?.[day] || [];
          const done = list.filter((t) => t.status === 'completed').length;
          const pend = list.filter((t) => t.status === 'pending').length;
          const isSelected = selectedDay === day;
          const isFree = day === freeDay;
          const dateLabel = timetable?.day_dates?.[day]?.slice(5) || '';

          return (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setSelectedDay(day);
                setActiveTaskId(null);
              }}
              style={{
                textAlign: 'left',
                padding: '0.75rem 0.9rem',
                borderRadius: 'var(--radius-md)',
                border: isSelected
                  ? '2px solid var(--brand)'
                  : pend > 0
                  ? '1.5px solid var(--danger-border)'
                  : '1px solid var(--border)',
                backgroundColor: isSelected
                  ? 'var(--brand-soft)'
                  : pend > 0
                  ? 'var(--danger-soft)'
                  : 'var(--bg-surface)',
                transition: 'transform 0.2s var(--ease-spring), border-color 0.2s ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: '0.94rem' }}>{day.slice(0, 3)}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {dateLabel}
                </span>
              </div>
              <div style={{ marginTop: '0.3rem', fontSize: '0.78rem', fontWeight: 600 }}>
                {isFree && list.length === 0 ? (
                  <span style={{ color: 'var(--success)' }}>Free Day</span>
                ) : pend > 0 ? (
                  <span style={{ color: 'var(--danger)' }}>{pend} Pending!</span>
                ) : (
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {done}/{list.length} done
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Day Header + End Day Action */}
      <section className="card" style={{ padding: '1.35rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.85rem',
            paddingBottom: '1rem',
            marginBottom: '1rem',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <span>{selectedDay} Schedule</span>
              {selectedDay === freeDay && dayTasks.length === 0 && (
                <span
                  style={{
                    fontSize: '0.78rem',
                    padding: '0.2rem 0.65rem',
                    borderRadius: '999px',
                    backgroundColor: 'var(--success-soft)',
                    color: 'var(--success)',
                  }}
                >
                  Free Day
                </span>
              )}
              {dayPendingCount > 0 && (
                <span className="pending-badge">{dayPendingCount} Pending Warning</span>
              )}
            </h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              {timetable?.day_dates?.[selectedDay]} • {dayCompletedCount} of {dayTasks.length} completed
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            {dayTasks.some((t) => t.status === 'scheduled') && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleEndDay}
                title="Mark unfinished tasks on this day as pending (red warning)"
              >
                <AlertTriangle size={15} color="var(--danger)" aria-hidden="true" />
                <span>Finish Day &amp; Check Pending</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
            >
              <Plus size={15} aria-hidden="true" />
              <span>Add to {selectedDay}</span>
            </button>
          </div>
        </div>

        {/* Task List */}
        {loading ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading your MySQL timetable...
          </div>
        ) : dayTasks.length === 0 ? (
          <div
            style={{
              padding: '2.75rem 1.5rem',
              textAlign: 'center',
              borderRadius: 'var(--radius-md)',
              backgroundColor: selectedDay === freeDay ? 'var(--success-soft)' : 'var(--bg-elevated)',
              border: '1px dashed var(--border-strong)',
            }}
          >
            {selectedDay === freeDay ? (
              <>
                <Coffee size={38} color="var(--success)" style={{ marginBottom: '0.65rem' }} aria-hidden="true" />
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.35rem' }}>
                  {freeDay} is Your Free Day!
                </h3>
                <p style={{ color: 'var(--text-secondary)', maxInlineSize: '52ch', marginInline: 'auto', marginBottom: '1rem' }}>
                  Normally no work is scheduled on {freeDay}. If you miss tasks on other days, you can
                  automatically send pending work here so nothing piles up.
                </p>
                {pendingTasks.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => handleAutoReschedule('free_day')}
                  >
                    <CalendarArrowUp size={17} aria-hidden="true" />
                    <span>Pull {pendingTasks.length} Pending Task(s) into {freeDay}</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <CalendarCheck size={36} color="var(--brand)" style={{ marginBottom: '0.65rem' }} aria-hidden="true" />
                <h3 style={{ fontSize: '1.15rem', marginBottom: '0.35rem' }}>
                  No Tasks Scheduled for {selectedDay}
                </h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  Add your own tasks or choose a readymade timetable template to get started fast.
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setEditingTask(null);
                      setTaskModalOpen(true);
                    }}
                  >
                    <Plus size={15} aria-hidden="true" />
                    <span>Create Task</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setTemplatesModalOpen(true)}
                  >
                    <Layers size={15} aria-hidden="true" />
                    <span>Browse Readymade Templates</span>
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {dayTasks.map((task) => {
              const isCompleted = task.status === 'completed';
              const isPending = task.status === 'pending';
              const isRescheduled = task.status === 'rescheduled';
              const isFocused = focusedTask?.id === task.id;

              return (
                <article
                  key={task.id}
                  className={isPending ? 'pending-task-card animate-in' : 'animate-in'}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    padding: '1rem 1.15rem',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: isFocused
                      ? 'var(--brand-soft)'
                      : isCompleted
                      ? 'var(--bg-elevated)'
                      : 'var(--bg-surface)',
                    border: isFocused
                      ? '1.5px solid var(--brand)'
                      : '1px solid var(--border-strong)',
                    opacity: isCompleted || isRescheduled ? 0.78 : 1,
                    transition: 'transform 0.2s ease, opacity 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem', flex: '1 1 280px' }}>
                    <button
                      type="button"
                      disabled={isRescheduled}
                      onClick={() => handleToggleTask(task)}
                      aria-label={isCompleted ? `Mark "${task.title}" incomplete` : `Tick "${task.title}" complete`}
                      style={{
                        marginTop: '0.1rem',
                        minInlineSize: '36px',
                        minBlockSize: '36px',
                        borderRadius: '10px',
                        display: 'grid',
                        placeItems: 'center',
                        backgroundColor: isCompleted
                          ? 'var(--success-soft)'
                          : isPending
                          ? 'var(--danger-soft)'
                          : 'var(--bg-elevated)',
                        border: isCompleted
                          ? '1.5px solid var(--success)'
                          : isPending
                          ? '1.5px solid var(--danger)'
                          : '1.5px solid var(--border-strong)',
                      }}
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={20} color="var(--success)" aria-hidden="true" />
                      ) : (
                        <Circle size={20} color={isPending ? 'var(--danger)' : 'var(--brand)'} aria-hidden="true" />
                      )}
                    </button>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontWeight: 700,
                            fontSize: '1.02rem',
                            textDecoration: isCompleted || isRescheduled ? 'line-through' : 'none',
                          }}
                        >
                          {task.title}
                        </span>

                        {isPending && (
                          <span className="pending-badge">
                            <AlertTriangle size={12} aria-hidden="true" />
                            This work is pending
                          </span>
                        )}

                        {task.is_pending_carryover && (
                          <span
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              padding: '0.18rem 0.55rem',
                              borderRadius: '999px',
                              backgroundColor: 'var(--warning-soft)',
                              color: 'var(--warning)',
                            }}
                          >
                            Carryover
                          </span>
                        )}

                        {isRescheduled && (
                          <span
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              padding: '0.18rem 0.55rem',
                              borderRadius: '999px',
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent)',
                            }}
                          >
                            Rescheduled → {task.carried_to_day}
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '0.65rem',
                          fontSize: '0.82rem',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--brand)' }}>
                          {task.start_time} – {task.end_time}
                        </span>
                        <span>• {task.category}</span>
                        <span>• {task.priority} priority</span>
                      </div>

                      {task.notes && (
                        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{task.notes}</p>
                      )}
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    {isPending && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setRescheduleTarget(task)}
                      >
                        <CalendarArrowUp size={15} aria-hidden="true" />
                        <span>Set Time in Next Day</span>
                      </button>
                    )}

                    {!isRescheduled && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        aria-label={`Edit ${task.title}`}
                        onClick={() => {
                          setEditingTask(task);
                          setTaskModalOpen(true);
                        }}
                      >
                        <Edit3 size={15} aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Delete ${task.title}`}
                      onClick={() => handleDeleteTask(task)}
                    >
                      <Trash2 size={15} color="var(--danger)" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Modals */}
      <TaskModal
        open={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        initialDay={selectedDay}
        editTask={editingTask}
        currentFreeDay={freeDay}
      />

      <TemplatesModal
        open={templatesModalOpen}
        templates={templates}
        onClose={() => setTemplatesModalOpen(false)}
        onApply={handleApplyTemplate}
        freeDay={freeDay}
      />

      <RescheduleModal
        open={Boolean(rescheduleTarget)}
        task={rescheduleTarget}
        onClose={() => setRescheduleTarget(null)}
        onConfirm={handleRescheduleConfirm}
        freeDay={freeDay}
      />

      <ConfirmModal
        open={refreshModalOpen}
        onClose={() => setRefreshModalOpen(false)}
        onConfirmRefresh={handleWeeklyRefresh}
        freeDay={freeDay}
      />
    </main>
  );
}
