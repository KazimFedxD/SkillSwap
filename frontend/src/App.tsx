import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AdminRoute, GuestOnlyRoute, ProtectedRoute } from './components/RouteGuards';
import { AppShell } from './components/AppShell';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage, ModulePlaceholderPage } from './pages/DashboardPage';
import { PublicSkillsPage, WorkspaceSkillsPage } from './pages/SkillsPage';
import { ExchangesPage } from './pages/ExchangesPage';
import { AdminCategoriesPage } from './pages/AdminCategoriesPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/skills" element={<PublicSkillsPage />} />

            <Route element={<GuestOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            <Route path="/app" element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route index element={<DashboardPage />} />
                <Route path="skills" element={<WorkspaceSkillsPage />} />
                <Route path="exchanges" element={<ExchangesPage />} />
                <Route path=":section" element={<ModulePlaceholderPage />} />
              </Route>
            </Route>

            <Route path="/admin" element={<AdminRoute />}>
              <Route path="categories" element={<AdminCategoriesPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
