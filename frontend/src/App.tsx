import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { LoadingState } from './components/ui/FeedbackStates';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { LangProvider } from './i18n/LangContext';

const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const BookEventPage = lazy(() =>
  import('./pages/BookEventPage').then((m) => ({ default: m.BookEventPage }))
);
const MyEventDetailsPage = lazy(() =>
  import('./pages/MyEventDetailsPage').then((m) => ({ default: m.MyEventDetailsPage }))
);
const BudgetPage = lazy(() =>
  import('./pages/BudgetPage').then((m) => ({ default: m.BudgetPage }))
);
const QuotationsPage = lazy(() =>
  import('./pages/QuotationsPage').then((m) => ({ default: m.QuotationsPage }))
);
const DocumentsPage = lazy(() =>
  import('./pages/DocumentsPage').then((m) => ({ default: m.DocumentsPage }))
);
const PermissionsPage = lazy(() =>
  import('./pages/PermissionsPage').then((m) => ({ default: m.PermissionsPage }))
);
const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const SupportPage = lazy(() =>
  import('./pages/SupportPage').then((m) => ({ default: m.SupportPage }))
);
const VendorPortalPage = lazy(() =>
  import('./pages/VendorPortalPage').then((m) => ({ default: m.VendorPortalPage }))
);
const StaffPortalPage = lazy(() =>
  import('./pages/StaffPortalPage').then((m) => ({ default: m.StaffPortalPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const PageFallback: React.FC = () => (
  <div className="min-h-[40vh] flex items-center justify-center">
    <LoadingState />
  </div>
);

const ProtectedLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <LoadingState />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <AppShell>
      <Suspense fallback={<PageFallback />}>{children}</Suspense>
    </AppShell>
  );
};

const RootRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <LoadingState />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (user.role === 'vendor') return <Navigate to="/vendor" replace />;
  if (user.role === 'staff') return <Navigate to="/staff" replace />;
  return <Navigate to="/dashboard" replace />;
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <LangProvider>
      <AuthProvider>
        <DataProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route
                path="/auth"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <AuthPage />
                  </Suspense>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedLayout>
                    <DashboardPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/book"
                element={
                  <ProtectedLayout>
                    <BookEventPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/events"
                element={
                  <ProtectedLayout>
                    <MyEventDetailsPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/budget"
                element={
                  <ProtectedLayout>
                    <BudgetPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/quotations"
                element={
                  <ProtectedLayout>
                    <QuotationsPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/documents"
                element={
                  <ProtectedLayout>
                    <DocumentsPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/permissions"
                element={
                  <ProtectedLayout>
                    <PermissionsPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedLayout>
                    <HistoryPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/support"
                element={
                  <ProtectedLayout>
                    <SupportPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/vendor"
                element={
                  <ProtectedLayout>
                    <VendorPortalPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/staff"
                element={
                  <ProtectedLayout>
                    <StaffPortalPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="*"
                element={
                  <ProtectedLayout>
                    <NotFoundPage />
                  </ProtectedLayout>
                }
              />
            </Routes>
          </BrowserRouter>
        </DataProvider>
      </AuthProvider>
    </LangProvider>
    </ErrorBoundary>
  );
};

export default App;
