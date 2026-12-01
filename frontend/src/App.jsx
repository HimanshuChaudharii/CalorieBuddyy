import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './components/Toast';
import LandingPage from './pages/LandingPage';
import WelcomePage from './pages/WelcomePage';
import OnboardingPage from './pages/OnboardingPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import ScanFoodPage from './pages/ScanFoodPage';
import FoodAnalysisResultsPage from './pages/FoodAnalysisResultsPage';
import FoodDiaryPage from './pages/FoodDiaryPage';
import NutritionTrackerPage from './pages/NutritionTrackerPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AssistantPage from './pages/AssistantPage';
import BloodSugarPage from './pages/BloodSugarPage';
import WaterTrackerPage from './pages/WaterTrackerPage';
import HabitsPage from './pages/HabitsPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] dark:bg-[#070b14]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  if (user.profile_completed === false) {
    return <Navigate to="/onboarding" replace />;
  }
  return children;
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) {
    return <Navigate to={user.profile_completed === false ? '/onboarding' : '/dashboard'} replace />;
  }
  return children;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Exact 3-Page Onboarding Sequence */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/welcome" element={<WelcomePage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route
                path="/auth"
                element={
                  <PublicOnlyRoute>
                    <AuthPage />
                  </PublicOnlyRoute>
                }
              />

              {/* Main Application (12 Sidebar Routes + Scan Results) */}
              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/scan" element={<ProtectedRoute><ScanFoodPage /></ProtectedRoute>} />
              <Route path="/scan/results" element={<ProtectedRoute><FoodAnalysisResultsPage /></ProtectedRoute>} />
              <Route path="/diary" element={<ProtectedRoute><FoodDiaryPage /></ProtectedRoute>} />
              <Route path="/nutrition-tracker" element={<ProtectedRoute><NutritionTrackerPage /></ProtectedRoute>} />
              <Route path="/assistant" element={<ProtectedRoute><AssistantPage /></ProtectedRoute>} />
              <Route path="/blood-sugar" element={<ProtectedRoute><BloodSugarPage /></ProtectedRoute>} />
              <Route path="/water-tracker" element={<ProtectedRoute><WaterTrackerPage /></ProtectedRoute>} />
              <Route path="/habits" element={<ProtectedRoute><HabitsPage /></ProtectedRoute>} />
              <Route path="/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
    </MotionConfig>
  );
}
