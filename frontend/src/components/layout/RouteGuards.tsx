import { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { Skeleton } from '../ui/Skeleton';

function BootLoader() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm bg-surface border border-line rounded-2xl p-6 shadow-card space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
            SS
          </div>
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-48" />
          </div>
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
      </div>
    </div>
  );
}

export function GuestOnlyRoute() {
  const { isAuthenticated, isBootstrapping, pendingOnboarding } = useAuth();
  const location = useLocation();

  if (isBootstrapping) return <BootLoader />;

  if (isAuthenticated && !(pendingOnboarding && location.pathname === '/register')) {
    const state = location.state as { from?: { pathname?: string; search?: string } } | null;
    const redirectTo = state?.from?.pathname
      ? `${state.from.pathname}${state.from.search ?? ''}`
      : '/marketplace';
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}

export function ProtectedRoute() {
  const { isAuthenticated, isBootstrapping } = useAuth();
  const location = useLocation();

  if (isBootstrapping) return <BootLoader />;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

export function AdminRoute() {
  const { isAuthenticated, isAdmin, isBootstrapping } = useAuth();
  const location = useLocation();
  const toastedRef = useRef(false);

  useEffect(() => {
    if (!isBootstrapping && isAuthenticated && !isAdmin && !toastedRef.current) {
      toastedRef.current = true;
      toast.error('Admin access required to view Category Management.');
    }
  }, [isBootstrapping, isAuthenticated, isAdmin]);

  if (isBootstrapping) return <BootLoader />;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/marketplace" replace />;
  }

  return <Outlet />;
}
