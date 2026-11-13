import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, Clock3, CheckCircle2, CircleDot } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import Badge from "../components/Badge";

function TicketRow({ ticket, showPriority }) {
  return (
    <Link to={`/admin/tickets/${ticket._id}`} className="mini-ticket">
      <div>
        <strong>{ticket.subject}</strong>
        {ticket.latestMessage?.senderRole === "author" && (
          <span className="notification-badge">New author reply</span>
        )}
        <span>
          {ticket.author?.name || ticket.author?.email || "Author"} ·{" "}
          {showPriority
            ? ticket.category || "Uncategorised"
            : new Date(ticket.createdAt).toLocaleDateString("en-IN")}
        </span>
      </div>
      {showPriority ? (
        <Badge type="priority" value={ticket.priority} />
      ) : (
        <Badge type="status" value={ticket.status} />
      )}
    </Link>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchTickets() {
      try {
        const response = await api.get("/tickets/admin");
        setTickets(response.data.data.tickets || []);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load ticket statistics.");
      } finally {
        setLoading(false);
      }
    }
fetchTickets();

const intervalId = setInterval(fetchTickets, 5000);

return () => clearInterval(intervalId);
  }, []);

  const countBy = (...statuses) =>
    tickets.filter((t) => statuses.includes(t.status)).length;

  const stats = [
    { label: "Total Tickets", value: tickets.length, icon: Inbox },
    { label: "Open", value: countBy("Open"), icon: CircleDot },
    { label: "In Progress", value: countBy("In Progress"), icon: Clock3 },
    { label: "Resolved / Closed", value: countBy("Resolved", "Closed"), icon: CheckCircle2 },
  ];

  const urgentTickets = tickets
    .filter(
      (t) =>
        ["Critical", "High"].includes(t.priority) &&
        !["Resolved", "Closed"].includes(t.status),
    )
    .slice(0, 5);

  const recentTickets = [...tickets]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Welcome, {user?.name || "Admin"}. Here's the support overview.</p>
        </div>
        <Link to="/admin/tickets" className="btn btn-primary">
          View all tickets
        </Link>
      </div>

      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      <section className="stats-grid">
        {stats.map(({ label, value, icon: Icon }) => (
          <article className="stat-card" key={label}>
            <span>
              <Icon size={16} /> {label}
            </span>
            <strong>{loading || error ? "—" : value}</strong>
          </article>
        ))}
      </section>

      <section className="two-col">
        <div className="card">
          <h2>Priority Attention</h2>
          <p className="muted">Open Critical / High priority tickets</p>

          {loading ? (
            <p className="state">Loading tickets...</p>
          ) : urgentTickets.length === 0 ? (
            <p className="state">No high-priority tickets right now.</p>
          ) : (
            <div className="mini-list">
              {urgentTickets.map((ticket) => (
                <TicketRow key={ticket._id} ticket={ticket} showPriority />
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2>Recent Tickets</h2>
          <p className="muted">Latest author support requests</p>

          {loading ? (
            <p className="state">Loading tickets...</p>
          ) : recentTickets.length === 0 ? (
            <p className="state">No tickets have been submitted yet.</p>
          ) : (
            <div className="mini-list">
              {recentTickets.map((ticket) => (
                <TicketRow key={ticket._id} ticket={ticket} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
