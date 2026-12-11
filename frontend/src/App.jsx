import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import AnalyticsPage from './pages/AnalyticsPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import LandingPage from './pages/LandingPage';

function AppRouter() {
  const { user, loading } = useAuth();
  const [route, setRoute] = useState(() => window.location.pathname || '/');

  useEffect(() => {
    const onPopState = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (nextRoute) => {
    if (nextRoute !== route) {
      window.history.pushState({}, '', nextRoute);
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  let view = null;
  if (loading) {
    view = (
      <main className="container" style={{ paddingBlock: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading ChronoFlow...
      </main>
    );
  } else if (route === '/login') {
    view = user ? <DashboardPage onNavigate={navigate} /> : <AuthPage mode="login" onNavigate={navigate} />;
  } else if (route === '/signup') {
    view = user ? <DashboardPage onNavigate={navigate} /> : <AuthPage mode="signup" onNavigate={navigate} />;
  } else if (route === '/dashboard') {
    view = user ? <DashboardPage onNavigate={navigate} /> : <AuthPage mode="login" onNavigate={navigate} />;
  } else if (route === '/analytics') {
    view = user ? <AnalyticsPage onNavigate={navigate} /> : <AuthPage mode="login" onNavigate={navigate} />;
  } else {
    view = <LandingPage onNavigate={navigate} />;
  }

  return (
    <>
      <div className="ambient-backdrop" aria-hidden="true" />
      <Navbar currentRoute={route} onNavigate={navigate} />
      {view}
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ThemeProvider>
  );
}
