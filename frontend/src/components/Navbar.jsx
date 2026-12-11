import { BarChart3, CalendarClock, CalendarDays, LogIn, LogOut, Sparkles, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

export default function Navbar({ currentRoute, onNavigate }) {
  const { user, logout } = useAuth();

  const handleNav = (e, route) => {
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <header className="site-header">
      <div className="container navbar">
        <a href="/" className="brand-mark" onClick={(e) => handleNav(e, '/')}>
          <span className="brand-cube" aria-hidden="true">
            <CalendarClock size={20} />
          </span>
          <span>ChronoFlow</span>
        </a>

        <nav className="nav-links" aria-label="Primary">
          <a
            href="/"
            className={`nav-link ${currentRoute === '/' ? 'active' : ''}`}
            onClick={(e) => handleNav(e, '/')}
          >
            <Sparkles size={15} aria-hidden="true" />
            Home
          </a>
          {user && (
            <>
              <a
                href="/dashboard"
                className={`nav-link ${currentRoute === '/dashboard' ? 'active' : ''}`}
                onClick={(e) => handleNav(e, '/dashboard')}
              >
                <CalendarDays size={15} aria-hidden="true" />
                Timetable
              </a>
              <a
                href="/analytics"
                className={`nav-link ${currentRoute === '/analytics' ? 'active' : ''}`}
                onClick={(e) => handleNav(e, '/analytics')}
              >
                <BarChart3 size={15} aria-hidden="true" />
                Monthly Performance
              </a>
            </>
          )}
        </nav>

        <div className="nav-actions">
          <ThemeToggle />
          {user ? (
            <>
              <span
                className="form-hint"
                style={{ fontWeight: 600, color: 'var(--text-secondary)', display: 'none' }}
              >
                {user.full_name}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  logout();
                  onNavigate('/');
                }}
                title={`Signed in as ${user.full_name}`}
              >
                <LogOut size={15} aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('/login')}
              >
                <LogIn size={15} aria-hidden="true" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onNavigate('/signup')}
              >
                <UserPlus size={15} aria-hidden="true" />
                <span>Get Started</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
