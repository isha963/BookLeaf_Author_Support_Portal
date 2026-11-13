import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function PublicRoute() {
  const { user } = useAuth();

  return user ? (
    <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />
  ) : (
    <Outlet />
  );
}
