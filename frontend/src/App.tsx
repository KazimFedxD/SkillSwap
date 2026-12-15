import { useCallback, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppShell } from './components/layout/AppShell';
import { AdminRoute, GuestOnlyRoute, ProtectedRoute } from './components/layout/RouteGuards';
import { SkillFormModal } from './components/modals/SkillFormModal';
import { SplashIntro } from './components/ui/SplashIntro';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AdminCategoriesPage } from './pages/AdminCategoriesPage';
import { ExchangeDetailPage } from './pages/ExchangeDetailPage';
import { ExchangesPage } from './pages/ExchangesPage';
import { FavourDetailPage } from './pages/FavourDetailPage';
import { FavoursPage } from './pages/FavoursPage';
import { LandingPage } from './pages/LandingPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LoginPage } from './pages/LoginPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfilePage } from './pages/ProfilePage';
import { PublicProfilePage } from './pages/PublicProfilePage';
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
          <Route path="/users/:userId" element={<PublicProfilePage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />

          {/* Protected User Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/exchanges" element={<ExchangesPage />} />
            <Route path="/exchanges/:id" element={<ExchangeDetailPage />} />
            <Route path="/favours" element={<FavoursPage />} />
            <Route path="/favours/:id" element={<FavourDetailPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Admin-Only Routes */}
          <Route element={<AdminRoute />}>
            <Route path="/admin/categories" element={<AdminCategoriesPage />} />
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
  const [showSplash, setShowSplash] = useState(true);
  const [siteRevealed, setSiteRevealed] = useState(false);

  const handleRevealSite = useCallback(() => {
    setSiteRevealed(true);
  }, []);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Toaster richColors position="top-right" closeButton />
            {showSplash && (
              <SplashIntro
                onRevealSite={handleRevealSite}
                onComplete={handleSplashComplete}
              />
            )}
            <div
              className={
                !showSplash
                  ? undefined
                  : `transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] origin-center ${
                      siteRevealed ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.94]'
                    }`
              }
            >
              <AppRoutes />
            </div>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
