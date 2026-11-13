import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import PublicRoute from "./routes/PublicRoute";
import AppLayout from "./components/AppLayout";

import Login from "./pages/Login";
import AdminTickets from "./pages/AdminTickets";
import AuthorDashboard from "./pages/AuthorDashboard";
import AuthorTickets from "./pages/AuthorTickets";
import TicketDetails from "./pages/TicketDetails";
import AdminDashboard from "./pages/AdminDashboard";
import AdminTicketDetails from "./pages/AdminTicketDetails";

function Unauthorized() {
  return (
    <div className="login-container">
      <div className="login-card">
        <h1>Access denied</h1>
        <p>You don't have permission to view this page.</p>
        <Link to="/">Go back</Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<Login />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["author"]} />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<AuthorDashboard />} />
              <Route path="/tickets" element={<AuthorTickets />} />
              <Route path="/tickets/:id" element={<TicketDetails />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route element={<AppLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/tickets" element={<AdminTickets />} />
              <Route path="/admin/tickets/:id" element={<AdminTicketDetails />} />
            </Route>
          </Route>

          <Route path="/unauthorized" element={<Unauthorized />} />
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
