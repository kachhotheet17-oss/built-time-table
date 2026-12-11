import { useId, useState } from 'react';
import { Eye, EyeOff, LogIn, Sparkles, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import TiltCard3D from '../components/TiltCard3D';

export default function AuthPage({ mode, onNavigate }) {
  const isSignup = mode === 'signup';
  const { login, signup } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const headingId = useId();
  const pwHintId = useId();
  const errorId = useId();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isSignup) {
        await signup(fullName.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
      onNavigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await login('student@timetable.edu', 'Demo@1234');
      onNavigate('/dashboard');
    } catch (err) {
      setError(
        err.message ||
          'Demo account not initialized yet. Run python backend/init_db.py after setting MySQL credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      className="container"
      style={{
        minBlockSize: 'calc(100dvh - 76px)',
        display: 'grid',
        placeItems: 'center',
        paddingBlock: '2.5rem',
      }}
    >
      <TiltCard3D maxTilt={5} style={{ inlineSize: 'min(460px, 100%)' }}>
        <div style={{ padding: '2rem 1.85rem' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.3rem 0.75rem',
                borderRadius: '999px',
                backgroundColor: 'var(--brand-soft)',
                color: 'var(--brand)',
                fontWeight: 700,
                fontSize: '0.8rem',
                marginBottom: '0.75rem',
              }}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>ChronoFlow Account</span>
            </div>
            <h1 id={headingId} style={{ fontSize: '1.75rem', marginBottom: '0.35rem' }}>
              {isSignup ? 'Create your account' : 'Welcome back'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
              {isSignup
                ? 'Start building your custom weekly timetable with MySQL backup.'
                : 'Sign in to access your weekly timetable and monthly analytics.'}
            </p>
          </div>

          {error && (
            <div
              id={errorId}
              role="status"
              aria-live="polite"
              style={{
                padding: '0.8rem 1rem',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--danger-soft)',
                border: '1px solid var(--danger-border)',
                color: 'var(--danger-text)',
                fontWeight: 600,
                fontSize: '0.9rem',
                marginBottom: '1.1rem',
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} aria-labelledby={headingId}>
            {isSignup && (
              <div className="form-field">
                <label className="form-label" htmlFor="full-name">
                  Full name <span aria-hidden="true">*</span>
                </label>
                <input
                  id="full-name"
                  name="full_name"
                  type="text"
                  className="form-input"
                  autoComplete="name"
                  enterKeyHint="next"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Alex Morgan"
                />
              </div>
            )}

            <div className="form-field">
              <label className="form-label" htmlFor="email">
                Email address <span aria-hidden="true">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className="form-input"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@timetable.edu"
              />
            </div>

            <div className="form-field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label" htmlFor="password">
                  Password <span aria-hidden="true">*</span>
                </label>
                <button
                  type="button"
                  className="btn-ghost"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    padding: '0.25rem 0.5rem',
                  }}
                >
                  {showPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                enterKeyHint="done"
                required
                minLength={6}
                aria-describedby={isSignup ? pwHintId : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
              />
              {isSignup && (
                <span id={pwHintId} className="form-hint">
                  Use at least 6 characters. Stored securely with bcrypt hashing.
                </span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ inlineSize: '100%', marginTop: '0.35rem' }}
            >
              {isSignup ? <UserPlus size={18} aria-hidden="true" /> : <LogIn size={18} aria-hidden="true" />}
              <span>{submitting ? 'Please wait...' : isSignup ? 'Create account' : 'Sign In'}</span>
            </button>
          </form>

          {!isSignup && (
            <div style={{ marginTop: '0.85rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={submitting}
                onClick={handleDemoLogin}
                style={{ inlineSize: '100%' }}
              >
                <Sparkles size={16} aria-hidden="true" />
                <span>Quick Demo Sign In</span>
              </button>
            </div>
          )}

          <p
            style={{
              marginTop: '1.35rem',
              textAlign: 'center',
              fontSize: '0.92rem',
              color: 'var(--text-secondary)',
            }}
          >
            {isSignup ? 'Already have an account? ' : 'New to ChronoFlow? '}
            <button
              type="button"
              onClick={() => onNavigate(isSignup ? '/login' : '/signup')}
              style={{ color: 'var(--brand)', fontWeight: 700, textDecoration: 'underline' }}
            >
              {isSignup ? 'Sign In' : 'Sign Up'}
            </button>
          </p>
        </div>
      </TiltCard3D>
    </main>
  );
}
