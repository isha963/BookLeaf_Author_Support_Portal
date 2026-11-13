import { NavLink, Outlet } from "react-router-dom";
import { Inbox, LayoutDashboard, LifeBuoy, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const navByRole = {
  author: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/tickets", label: "Support", icon: LifeBuoy },
  ],
  admin: [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/admin/tickets", label: "Tickets", icon: Inbox },
  ],
};

export default function AppLayout() {
  const { user, logout } = useAuth();
  const links = navByRole[user?.role] || [];

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="brand">
            <span className="brand-mark">B</span>
            <span>BookLeaf</span>
          </div>

          <nav className="app-nav">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className="nav-link">
                <Icon size={17} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="app-user">
            <span className="app-user-name">
              {user?.name || user?.email}
              <small>{user?.role === "admin" ? "Administrator" : "Author"}</small>
            </span>
            <button type="button" className="btn btn-ghost" onClick={logout}>
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
