import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarCheck2,
  CheckCircle2,
  Circle,
  Clock,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import FlipCard3D from '../components/FlipCard3D';
import ThreeHeroScene from '../components/ThreeHeroScene';
import TiltCard3D from '../components/TiltCard3D';

const DEMO_PREVIEW_TASKS = [
  { id: 1, time: '09:00 – 10:30', title: 'Python & Flask API Lab', tag: 'Coding', done: true },
  { id: 2, time: '11:00 – 12:30', title: 'MySQL Schema & Queries', tag: 'DBMS', done: false },
  { id: 3, time: '15:00 – 16:30', title: 'React UI & 3D Animation', tag: 'Project', done: false },
];

export default function LandingPage({ onNavigate }) {
  const { user } = useAuth();
  const [previewTasks, setPreviewTasks] = useState(DEMO_PREVIEW_TASKS);

  const togglePreviewTask = (id) => {
    setPreviewTasks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const activeTask = previewTasks.find((t) => !t.done);

  return (
    <main>
      {/* Hero Section */}
      <section className="container" style={{ paddingBlock: 'clamp(2.5rem, 6vw, 4.75rem) 3rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: '2.5rem',
            alignItems: 'center',
          }}
        >
          <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                alignSelf: 'flex-start',
                padding: '0.4rem 0.9rem',
                borderRadius: '999px',
                backgroundColor: 'var(--brand-soft)',
                color: 'var(--brand)',
                fontWeight: 700,
                fontSize: '0.84rem',
              }}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>Smart Weekly Time Table &amp; Productivity Planner</span>
            </div>

            <h1 style={{ fontSize: 'clamp(2.15rem, 4.4vw, 3.45rem)', fontWeight: 800 }}>
              Modern Time Table Built{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, var(--brand), var(--accent))',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                As Per Requirement
              </span>
            </h1>

            <p style={{ fontSize: '1.08rem', color: 'var(--text-secondary)', maxInlineSize: '56ch' }}>
              Build your custom all-day schedule or pick a readymade routine. Tick off tasks to switch
              seamlessly to the next work, catch unfinished items with red pending alerts, route pending
              work into the next day or Saturday&apos;s free slot, and review last month&apos;s performance.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', paddingTop: '0.25rem' }}>
              {user ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onNavigate('/dashboard')}
                >
                  <span>Open My Timetable</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => onNavigate('/signup')}
                  >
                    <span>Create Free Timetable</span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => onNavigate('/login')}
                  >
                    <span>Sign In / Demo Login</span>
                  </button>
                </>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '1.25rem',
                paddingTop: '0.5rem',
                color: 'var(--text-muted)',
                fontSize: '0.88rem',
                fontWeight: 600,
              }}
            >
              <span>✓ Tick &amp; Auto-Switch</span>
              <span>✓ Red Pending Alerts</span>
              <span>✓ Saturday Overflow Safety</span>
              <span>✓ Weekly Refresh &amp; Monthly Logs</span>
            </div>
          </div>

          {/* 3D Interactive Showcase Stack */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <TiltCard3D
              maxTilt={8}
              style={{ width: '100%' }}
              className="animate-in"
            >
              <div style={{ padding: '1.25rem 1.35rem 1.45rem' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.5rem',
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--brand)' }}>
                    3D Chrono-Core Live Engine
                  </span>
                  <span
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      padding: '0.2rem 0.6rem',
                      borderRadius: '999px',
                      backgroundColor: 'var(--success-soft)',
                      color: 'var(--success)',
                    }}
                  >
                    Interactive WebGL
                  </span>
                </div>

                <ThreeHeroScene />

                {/* Interactive Mini Tick-and-Switch Preview */}
                <div
                  className="tilt-3d-depth"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.95rem',
                    marginTop: '0.4rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.6rem',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                    }}
                  >
                    <span>Try Tick-Mark Switching:</span>
                    <span style={{ color: activeTask ? 'var(--brand)' : 'var(--success)' }}>
                      {activeTask ? `Up Next: ${activeTask.title}` : 'All Done!'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {previewTasks.map((task) => {
                      const isCurrent = activeTask?.id === task.id;
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => togglePreviewTask(task.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            padding: '0.5rem 0.7rem',
                            borderRadius: '10px',
                            textAlign: 'left',
                            backgroundColor: isCurrent ? 'var(--brand-soft)' : 'var(--bg-surface)',
                            border: isCurrent ? '1px solid var(--brand)' : '1px solid var(--border)',
                            opacity: task.done ? 0.68 : 1,
                          }}
                        >
                          {task.done ? (
                            <CheckCircle2 size={18} color="var(--success)" aria-hidden="true" />
                          ) : (
                            <Circle size={18} color="var(--brand)" aria-hidden="true" />
                          )}
                          <span
                            style={{
                              flex: 1,
                              fontWeight: 600,
                              fontSize: '0.85rem',
                              textDecoration: task.done ? 'line-through' : 'none',
                            }}
                          >
                            {task.title}
                          </span>
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.75rem',
                              color: 'var(--text-muted)',
                            }}
                          >
                            {task.time}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </TiltCard3D>
          </div>
        </div>
      </section>

      {/* Core Capabilities Grid */}
      <section className="container" style={{ paddingBlock: '2.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.2rem' }}>
          <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', marginBottom: '0.55rem' }}>
            Built Around Real Student &amp; Work Schedules
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxInlineSize: '60ch', marginInline: 'auto' }}>
            Every requirement is engineered end-to-end with MySQL persistence, smart pending recovery,
            and unified Light &amp; Dark themes.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1.25rem',
          }}
        >
          <TiltCard3D>
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="brand-cube">
                <Layers size={20} aria-hidden="true" />
              </div>
              <h3 style={{ fontSize: '1.15rem' }}>Custom &amp; Readymade Timetables</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                Create custom schedules for any or all days of the week, choose your own Free Day,
                or apply curated readymade routines in one click.
              </p>
            </div>
          </TiltCard3D>

          <TiltCard3D>
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="brand-cube" style={{ background: 'linear-gradient(135deg, #16a34a, #0ea5e9)' }}>
                <CalendarCheck2 size={20} aria-hidden="true" />
              </div>
              <h3 style={{ fontSize: '1.15rem' }}>Tick Mark &amp; Next-Task Switch</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                Check off completed work with a single tick and immediately shift focus to your next
                scheduled task with live progress tracking.
              </p>
            </div>
          </TiltCard3D>

          <TiltCard3D>
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="brand-cube" style={{ background: 'linear-gradient(135deg, #dc2626, #f97316)' }}>
                <AlertTriangle size={20} aria-hidden="true" />
              </div>
              <h3 style={{ fontSize: '1.15rem' }}>Red Pending Alert &amp; Next-Day Rescue</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                Unfinished tasks at day&apos;s end appear in red warning color (&ldquo;This work is
                pending&rdquo;) and move straight into the second day or Saturday&apos;s free day.
              </p>
            </div>
          </TiltCard3D>

          <TiltCard3D>
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="brand-cube" style={{ background: 'linear-gradient(135deg, #7c3aed, #ec4899)' }}>
                <BarChart3 size={20} aria-hidden="true" />
              </div>
              <h3 style={{ fontSize: '1.15rem' }}>Weekly Refresh &amp; Monthly Insights</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                Timetables refresh every week while archiving all data in MySQL so you can audit last
                month&apos;s tasks and performance anytime.
              </p>
            </div>
          </TiltCard3D>
        </div>
      </section>

      {/* Interactive 3D Flip Workflow Section */}
      <section className="container" style={{ paddingBlock: '2rem 4rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: 'clamp(1.5rem, 2.8vw, 2rem)', marginBottom: '0.45rem' }}>
            How the Smart Carryover &amp; Saturday Rule Works
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            Hover or click any 3D card below to inspect the behind-the-scenes logic.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1.25rem',
          }}
        >
          <FlipCard3D
            label="Step 1: Saturday is Free by Default. Click to flip."
            front={
              <>
                <Clock size={28} color="var(--success)" aria-hidden="true" />
                <div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.35rem' }}>1. Customizable Free Day</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    Set any day as your Free Day (Saturday by default) with zero scheduled tasks so
                    you can rest and recharge.
                  </p>
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brand)' }}>
                  Flip to see overflow rule →
                </span>
              </>
            }
            back={
              <>
                <ShieldCheck size={28} color="var(--brand)" aria-hidden="true" />
                <div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.35rem' }}>Pending Safety Buffer</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    When weekday tasks remain incomplete, your Free Day automatically opens up to
                    absorb pending work so nothing stays unfinished.
                  </p>
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brand)' }}>
                  Tap to flip back
                </span>
              </>
            }
          />

          <FlipCard3D
            label="Step 2: Red Pending Detection. Click to flip."
            front={
              <>
                <AlertTriangle size={28} color="var(--danger)" aria-hidden="true" />
                <div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.35rem' }}>2. Red Pending Warning</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    When a day finishes with unticked tasks, they glow red: &ldquo;This work is pending.&rdquo;
                  </p>
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brand)' }}>
                  Flip to see resolution →
                </span>
              </>
            }
            back={
              <>
                <CalendarCheck2 size={28} color="var(--brand)" aria-hidden="true" />
                <div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.35rem' }}>Set Time in Next Day</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    Pick a time slot in the second day&apos;s timetable (or auto-slot into Saturday) with
                    one click—your work is never pending forever.
                  </p>
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brand)' }}>
                  Tap to flip back
                </span>
              </>
            }
          />

          <FlipCard3D
            label="Step 3: Weekly Auto-Refresh & Monthly Archive. Click to flip."
            front={
              <>
                <RefreshCw size={28} color="var(--accent)" aria-hidden="true" />
                <div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.35rem' }}>3. Weekly Refresh</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    After every 7-day cycle, your timetable refreshes cleanly for the new week.
                  </p>
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brand)' }}>
                  Flip to see database storage →
                </span>
              </>
            }
            back={
              <>
                <BarChart3 size={28} color="var(--brand)" aria-hidden="true" />
                <div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.35rem' }}>Last Month Reference</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    Every week&apos;s tasks and completion rate are saved in MySQL so you can track last
                    month&apos;s trends and past timetables anytime.
                  </p>
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brand)' }}>
                  Tap to flip back
                </span>
              </>
            }
          />
        </div>
      </section>

      <footer
        style={{
          borderTop: '1px solid var(--border)',
          paddingBlock: '1.5rem',
          color: 'var(--text-muted)',
          fontSize: '0.88rem',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '1rem' }}
        >
          <span>ChronoFlow — Modern Time Table Built As Per Requirement</span>
          <span>Smart Weekly Scheduling &amp; Performance Analytics</span>
        </div>
      </footer>
    </main>
  );
}
