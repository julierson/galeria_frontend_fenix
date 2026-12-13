import { ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { authService } from './services/authService';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { RotinaPage } from './pages/RotinaPage';

function PrivateRoute({ children }: { children: ReactNode }) {
  return authService.isAuthenticated() ? <>{children}</> : <Navigate to="/login" replace />;
}

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/galeria"
          element={
            <PrivateRoute>
              <DashboardPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/rotina"
          element={
            <PrivateRoute>
              <RotinaPage />
            </PrivateRoute>
          }
        />
        <Route path="*" element={<Navigate to="/galeria" replace />} />
      </Routes>
    </HashRouter>
  );
}
