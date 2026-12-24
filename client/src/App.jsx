
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";

import Home from "./pages/Home";
import Enter from "./pages/Enter";
import Dashboard from "./pages/Dashboard";
import Team from "./pages/Team";
import Crossword from "./pages/Crossword";
import Leaderboard from "./pages/Leaderboard";
import Admin from "./pages/Admin";
import AdminCrossword from "./pages/AdminCrossword";

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-[#090909] flex items-center justify-center text-neutral-400">
      Loading...
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  return user ? children : <Navigate to="/enter" replace />;
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  if (!user) return <Navigate to="/enter" replace />;

  if (user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  return (
    <Routes>
      <Route
        path="/"
        element={
          user
            ? <Navigate to="/dashboard" replace />
            : <Home />
        }
      />

      <Route
        path="/enter"
        element={
          user
            ? <Navigate to="/dashboard" replace />
            : <Enter />
        }
      />

      <Route path="/login" element={<Navigate to="/enter" replace />} />
      <Route path="/register" element={<Navigate to="/enter" replace />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/team"
        element={
          <ProtectedRoute>
            <Team />
          </ProtectedRoute>
        }
      />

      <Route
        path="/crossword"
        element={
          <ProtectedRoute>
            <Crossword />
          </ProtectedRoute>
        }
      />

      <Route
        path="/leaderboard"
        element={
          <ProtectedRoute>
            <Leaderboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <AdminRoute>
            <Admin />
          </AdminRoute>
        }
      />

      <Route
        path="/admin/crossword"
        element={
          <AdminRoute>
            <AdminCrossword />
          </AdminRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;
