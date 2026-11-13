import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MessageCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const formatMessageTime = (date) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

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
  const navigate = useNavigate();
  const links = navByRole[user?.role] || [];
  const [notifications, setNotifications] = useState([]);
  const [notificationError, setNotificationError] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const refreshUnread = useCallback(async () => {
    try {
      const response = await api.get("/tickets/unread");
      setNotifications(response.data.data.tickets || []);
      setNotificationError("");
    } catch (error) {
      setNotificationError(
        error.response?.data?.message || "Unable to load notifications.",
      );
    }
  }, []);

  useEffect(() => {
    refreshUnread();
    const intervalId = setInterval(refreshUnread, 5000);
    return () => clearInterval(intervalId);
  }, [refreshUnread]);

  function openConversation(ticketId) {
    setNotificationsOpen(false);
    navigate(
      user?.role === "admin"
        ? `/admin/tickets/${ticketId}`
        : `/tickets/${ticketId}`,
    );
  }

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
            <div className="notification-menu">
              <button
                type="button"
                className="notification-toggle"
                aria-label={`Unread conversations: ${notifications.length}`}
                aria-expanded={notificationsOpen}
                aria-controls="notification-dropdown"
                onClick={() => setNotificationsOpen((open) => !open)}
              >
                <MessageCircle size={19} />
                {notifications.length > 0 && (
                  <span className="notification-count">
                    {notifications.length > 99 ? "99+" : notifications.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <section
                  className="notification-dropdown"
                  id="notification-dropdown"
                  aria-label="Unread conversations"
                >
                  <h2>Notifications</h2>
                  {notificationError ? (
                    <p className="notification-empty" role="alert">
                      {notificationError}
                    </p>
                  ) : notifications.length === 0 ? (
                    <p className="notification-empty">No unread conversations.</p>
                  ) : (
                    <div className="notification-list">
                      {notifications.map((ticket) => (
                        <button
                          type="button"
                          className="notification-item"
                          key={ticket._id}
                          onClick={() => openConversation(ticket._id)}
                        >
                          <strong>
                            {user?.role === "admin"
                              ? "New message from Author"
                              : "New message from Support"}
                          </strong>
                          <span>{ticket.category}</span>
                          <time dateTime={ticket.latestMessage?.createdAt}>
                            {formatMessageTime(ticket.latestMessage?.createdAt)}
                          </time>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>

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
        <Outlet context={{ refreshUnread }} />
      </main>
    </div>
  );
}
