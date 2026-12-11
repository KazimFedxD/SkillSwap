import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppShell } from './components/layout/AppShell';
import { AdminRoute, GuestOnlyRoute, ProtectedRoute } from './components/layout/RouteGuards';
import { SkillFormModal } from './components/modals/SkillFormModal';
import { Card } from './components/ui';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { SkillDetailPage } from './pages/SkillDetailPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      retry: 1,
    },
  },
});

function RouteShellPlaceholder({ title }: { title: string }) {
  return (
    <Card>
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      <p className="mt-1 text-sm text-ink-secondary">Loading module in upcoming phase...</p>
    </Card>
  );
}

function AppRoutes() {
  const [quickSkillModalOpen, setQuickSkillModalOpen] = useState(false);

  return (
    <>
      <Routes>
        {/* Public Standalone Landing */}
        <Route path="/" element={<LandingPage />} />

        {/* Guest-Only Auth Routes */}
        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Persistent SaaS AppShell */}
        <Route element={<AppShell onOpenCreateSkill={() => setQuickSkillModalOpen(true)} />}>
          {/* Public App Routes */}
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/skills/:id" element={<SkillDetailPage />} />
          <Route
            path="/users/:userId"
            element={<RouteShellPlaceholder title="Public Member Profile" />}
          />
          <Route
            path="/leaderboard"
            element={<RouteShellPlaceholder title="Community Leaderboard" />}
          />

          {/* Protected User Routes */}
          <Route element={<ProtectedRoute />}>
            <Route
              path="/exchanges"
              element={<RouteShellPlaceholder title="Exchanges Dashboard" />}
            />
            <Route
              path="/exchanges/:id"
              element={<RouteShellPlaceholder title="Exchange Workspace" />}
            />
            <Route
              path="/favours"
              element={<RouteShellPlaceholder title="Favours Dashboard" />}
            />
            <Route
              path="/favours/:id"
              element={<RouteShellPlaceholder title="Favour Workspace" />}
            />
            <Route
              path="/profile"
              element={<RouteShellPlaceholder title="My Profile & Portfolio" />}
            />
          </Route>

          {/* Admin-Only Routes */}
          <Route element={<AdminRoute />}>
            <Route
              path="/admin/categories"
              element={<RouteShellPlaceholder title="Admin Category Manager" />}
            />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <SkillFormModal
        open={quickSkillModalOpen}
        onClose={() => setQuickSkillModalOpen(false)}
      />
    </>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Toaster richColors position="top-right" closeButton />
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
