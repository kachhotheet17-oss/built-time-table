import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Flame,
  TrendingUp,
} from 'lucide-react';
import { api } from '../api/client';
import TiltCard3D from '../components/TiltCard3D';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function AnalyticsPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedWeekStart, setSelectedWeekStart] = useState('');
  const [selectedDay, setSelectedDay] = useState('Monday');

  useEffect(() => {
    api
      .getMonthlyAnalytics()
      .then((res) => {
        setData(res);
        if (res.weekly_history && res.weekly_history.length > 0) {
          setSelectedWeekStart(res.weekly_history[0].week_start);
        }
      })
      .catch((err) => setError(err.message || 'Failed to load monthly analytics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <main className="container" style={{ paddingBlock: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading last month performance data from MySQL...
      </main>
    );
  }

  if (error) {
    return (
      <main className="container" style={{ paddingBlock: '3rem' }}>
        <div className="pending-task-card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)' }}>
          {error}
        </div>
      </main>
    );
  }

  const kpis = data?.kpis || {};
  const categories = data?.categories || [];
  const dailyTrend = data?.daily_trend || [];
  const weeklyHistory = data?.weekly_history || [];
  const activeWeek = weeklyHistory.find((w) => w.week_start === selectedWeekStart) || weeklyHistory[0];
  const activeDayTasks = activeWeek?.days?.[selectedDay] || [];

  return (
    <main className="container" style={{ paddingBlock: '1.75rem 3.5rem' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.15rem)', marginBottom: '0.25rem' }}>
            Last Month Performance &amp; Timetable Archive
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
            Saved MySQL data from {data.period_start} to {data.period_end} for reference and self-review.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onNavigate('/dashboard')}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Active Timetable</span>
        </button>
      </div>

      {/* 3D KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <TiltCard3D maxTilt={6}>
          <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--brand)' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>COMPLETION RATE</span>
              <TrendingUp size={18} aria-hidden="true" />
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.1rem', fontWeight: 700 }}>
              {kpis.completion_rate ?? 0}%
            </div>
            <span className="form-hint">Across {kpis.weeks_tracked ?? 0} week(s)</span>
          </div>
        </TiltCard3D>

        <TiltCard3D maxTilt={6}>
          <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>COMPLETED TASKS</span>
              <CheckCircle2 size={18} aria-hidden="true" />
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.1rem', fontWeight: 700 }}>
              {kpis.completed_tasks ?? 0}{' '}
              <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>/ {kpis.total_tasks ?? 0}</span>
            </div>
            <span className="form-hint">Ticked &amp; verified in DB</span>
          </div>
        </TiltCard3D>

        <TiltCard3D maxTilt={6}>
          <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--danger)' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>PENDING &amp; RESCHEDULED</span>
              <AlertTriangle size={18} aria-hidden="true" />
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.1rem', fontWeight: 700 }}>
              {kpis.pending_tasks ?? 0}{' '}
              <span style={{ fontSize: '0.95rem', color: 'var(--accent)' }}>
                ({kpis.rescheduled_tasks ?? 0} moved)
              </span>
            </div>
            <span className="form-hint">Carryovers &amp; red alerts</span>
          </div>
        </TiltCard3D>

        <TiltCard3D maxTilt={6}>
          <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--warning)' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>BEST CONSISTENCY STREAK</span>
              <Flame size={18} aria-hidden="true" />
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.1rem', fontWeight: 700 }}>
              {kpis.best_streak_days ?? 0} days
            </div>
            <span className="form-hint">Days with ≥ 75% completion</span>
          </div>
        </TiltCard3D>
      </div>

      {/* Charts Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.25rem',
          marginBottom: '1.5rem',
        }}
      >
        {/* Daily Completion Trend Bar Chart */}
        <section className="card" style={{ padding: '1.35rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <BarChart3 size={19} color="var(--brand)" aria-hidden="true" />
            <h2 style={{ fontSize: '1.15rem' }}>Recent Daily Performance (%)</h2>
          </div>

          {dailyTrend.length === 0 ? (
            <p className="form-hint">Complete tasks in your timetable to see daily trends.</p>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: '0.45rem',
                blockSize: '185px',
                paddingTop: '1rem',
              }}
            >
              {dailyTrend.map((d) => (
                <div
                  key={d.date}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.35rem',
                    blockSize: '100%',
                    justifyContent: 'flex-end',
                  }}
                  title={`${d.date}: ${d.completed}/${d.total} (${d.rate}%)`}
                >
                  <span style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    {Math.round(d.rate)}%
                  </span>
                  <div
                    style={{
                      inlineSize: '100%',
                      maxInlineSize: '28px',
                      blockSize: `${Math.max(8, (d.rate / 100) * 125)}px`,
                      borderRadius: '8px 8px 4px 4px',
                      background:
                        d.rate >= 80
                          ? 'linear-gradient(180deg, var(--success), var(--accent))'
                          : d.rate >= 50
                          ? 'linear-gradient(180deg, var(--brand), var(--accent))'
                          : 'var(--danger)',
                      transition: 'block-size 0.4s var(--ease-spring)',
                    }}
                  />
                  <span style={{ fontSize: '0.68rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    {d.date.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Category Performance */}
        <section className="card" style={{ padding: '1.35rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Award size={19} color="var(--accent)" aria-hidden="true" />
            <h2 style={{ fontSize: '1.15rem' }}>Performance by Category</h2>
          </div>

          {categories.length === 0 ? (
            <p className="form-hint">No category records yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {categories.map((cat) => (
                <div key={cat.category} style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 600 }}>
                    <span>{cat.category}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {cat.completed}/{cat.total} ({cat.rate}%)
                    </span>
                  </div>
                  <div
                    style={{
                      inlineSize: '100%',
                      blockSize: '8px',
                      borderRadius: '999px',
                      backgroundColor: 'var(--bg-subtle)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        inlineSize: `${cat.rate}%`,
                        blockSize: '100%',
                        borderRadius: '999px',
                        background: 'linear-gradient(90deg, var(--brand), var(--accent))',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Historical Weekly Timetable Inspector */}
      <section className="card" style={{ padding: '1.35rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <Calendar size={20} color="var(--brand)" aria-hidden="true" />
            <h2 style={{ fontSize: '1.2rem' }}>Saved Weekly Timetables (Last Month Reference)</h2>
          </div>
        </div>

        {weeklyHistory.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>
            No weekly history stored yet. Create tasks or apply a readymade timetable to start building
            your monthly archive.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {/* Week Selector Pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
              {weeklyHistory.map((wk) => {
                const isSelected = activeWeek?.week_start === wk.week_start;
                return (
                  <button
                    key={wk.week_start}
                    type="button"
                    onClick={() => setSelectedWeekStart(wk.week_start)}
                    style={{
                      textAlign: 'left',
                      padding: '0.65rem 0.95rem',
                      borderRadius: 'var(--radius-sm)',
                      border: isSelected ? '2px solid var(--brand)' : '1px solid var(--border-strong)',
                      backgroundColor: isSelected ? 'var(--brand-soft)' : 'var(--bg-elevated)',
                    }}
                  >
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', fontWeight: 700 }}>
                      {wk.week_start} → {wk.week_end}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                      {wk.completion_rate}% ({wk.completed_tasks}/{wk.total_tasks})
                      {wk.is_archived ? ' • Archived' : ' • Active'}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Day Tabs inside Selected Week */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {DAYS.map((d) => {
                const count = activeWeek?.days?.[d]?.length || 0;
                const active = selectedDay === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDay(d)}
                    className={active ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                  >
                    {d.slice(0, 3)} ({count})
                  </button>
                );
              })}
            </div>

            {/* Tasks Table / Cards for Historical Day */}
                {activeDayTasks.length === 0 ? (
                  <div
                    style={{
                      padding: '1.5rem',
                      textAlign: 'center',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {`No tasks recorded on ${selectedDay} (Free Day / rest day) for this week.`}
                  </div>
                ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
                {activeDayTasks.map((t) => (
                  <div
                    key={t.id}
                    className={t.status === 'pending' ? 'pending-task-card' : ''}
                    style={{
                      padding: '0.9rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{t.title}</span>
                      <span
                        style={{
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          padding: '0.15rem 0.55rem',
                          borderRadius: '999px',
                          backgroundColor:
                            t.status === 'completed'
                              ? 'var(--success-soft)'
                              : t.status === 'pending'
                              ? 'var(--danger)'
                              : 'var(--accent-soft)',
                          color:
                            t.status === 'completed'
                              ? 'var(--success)'
                              : t.status === 'pending'
                              ? '#ffffff'
                              : 'var(--accent)',
                        }}
                      >
                        {t.status}
                      </span>
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {t.start_time} – {t.end_time} • {t.category}
                    </div>
                    {t.carried_to_day && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--accent)', fontWeight: 600 }}>
                        Carried to: {t.carried_to_day}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
