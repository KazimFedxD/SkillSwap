import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NotFoundPage } from '../pages/NotFoundPage';

function SessionBootScreen() {
  return (
    <div className="boot-screen">
      <div className="ledger-card" style={{ padding: '1.75rem 2.25rem', textAlign: 'center' }}>
        <div className="eyebrow" style={{ justifyContent: 'center' }}>
          <RefreshCw size={14} className="spin" />
          Verifying Ledger Pass
        </div>
        <p style={{ margin: '0.6rem 0 0', color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
          Checking your SkillSwap session…
        </p>
      </div>
    </div>
  );
}

export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <SessionBootScreen />;
  }

  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}

export function GuestOnlyRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <SessionBootScreen />;
  }

  if (status === 'authenticated') {
    const redirectTo =
      (location.state as { from?: string } | null)?.from || '/app';
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}

export function AdminRoute() {
  const { status, user } = useAuth();

  if (status === 'loading') {
    return <SessionBootScreen />;
  }

  // Return the same 404 Not Found page to non-admins and guests so admin routes are not exposed
  if (status !== 'authenticated' || user?.role !== 'Admin') {
    return <NotFoundPage />;
  }

  return <Outlet />;
}
