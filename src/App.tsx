import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { AppThemeProvider } from "./contexts/ThemeModeContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { DataProvider } from "./contexts/DataContext";
import { ToastProvider } from "./contexts/ToastContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/layout/AppLayout";
import { FullPageLoader } from "./components/common/LoadingState";

// Route-level code splitting keeps the initial bundle small — charts (Reports),
// PDF export, and the bulk of the page code only load once a user navigates there.
const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("./pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./pages/auth/ResetPasswordPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const ShoppingCartPage = lazy(() => import("./pages/ShoppingCartPage"));
const ShoppingHistoryPage = lazy(() => import("./pages/ShoppingHistoryPage"));
const ShoppingDetailsPage = lazy(() => import("./pages/ShoppingDetailsPage"));
const CategoriesPage = lazy(() => import("./pages/CategoriesPage"));
const MyItemsPage = lazy(() => import("./pages/MyItemsPage"));
const ReportsPage = lazy(() => import("./pages/ReportsPage"));
const BudgetPage = lazy(() => import("./pages/BudgetPage"));
const ShoppingListsPage = lazy(() => import("./pages/ShoppingListsPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

function AuthGate({ children }: { children: React.ReactNode }) {
  const { loading } = useAuth();
  if (loading) return <FullPageLoader label="Starting ShopTrack…" />;
  return <>{children}</>;
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

// This layout route mounts ONCE for the whole signed-in section of the app —
// DataProvider (trips/categories/savedItems/etc.) loads a single time and
// stays alive as the user navigates between pages via <Outlet/>, instead of
// being torn down and refetched on every navigation. That's what keeps
// autocomplete suggestions (item names, store names, etc.) available
// instantly everywhere rather than resetting each time you open a new page.
function AuthenticatedLayout() {
  return (
    <ProtectedRoute>
      <DataProvider>
        <AppLayout>
          <Suspense fallback={<FullPageLoader />}>
            <Outlet />
          </Suspense>
        </AppLayout>
      </DataProvider>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <AppThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <AuthGate>
              <Suspense fallback={<FullPageLoader />}>
                <Routes>
                  <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
                  <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
                  <Route path="/forgot-password" element={<PublicOnlyRoute><ForgotPasswordPage /></PublicOnlyRoute>} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />

                  <Route element={<AuthenticatedLayout />}>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/shopping/new" element={<ShoppingCartPage />} />
                    <Route path="/shopping/:tripId/edit" element={<ShoppingCartPage />} />
                    <Route path="/shopping/:tripId/duplicate" element={<ShoppingCartPage duplicate />} />
                    <Route path="/history" element={<ShoppingHistoryPage />} />
                    <Route path="/history/:tripId" element={<ShoppingDetailsPage />} />
                    <Route path="/lists" element={<ShoppingListsPage />} />
                    <Route path="/my-items" element={<MyItemsPage />} />
                    <Route path="/categories" element={<CategoriesPage />} />
                    <Route path="/reports" element={<ReportsPage />} />
                    <Route path="/budget" element={<BudgetPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                  </Route>

                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </AuthGate>
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </AppThemeProvider>
  );
}
