import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppShell } from './components/layout/AppShell';
import { AdminRoute, GuestOnlyRoute, ProtectedRoute } from './components/layout/RouteGuards';
import { Card } from './components/ui';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';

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

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Toaster richColors position="top-right" closeButton />
            <Routes>
              {/* Public Standalone Landing */}
              <Route path="/" element={<LandingPage />} />

              {/* Guest-Only Auth Routes */}
              <Route element={<GuestOnlyRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              {/* Persistent SaaS AppShell */}
              <Route element={<AppShell />}>
                {/* Public App Routes */}
                <Route
                  path="/marketplace"
                  element={<RouteShellPlaceholder title="Skill Marketplace" />}
                />
                <Route path="/skills/:id" element={<RouteShellPlaceholder title="Skill Detail" />} />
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
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
