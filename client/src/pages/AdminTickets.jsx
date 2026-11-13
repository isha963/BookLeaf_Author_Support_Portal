import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import Badge from "../components/Badge";

const categories = [
  "Royalty & Payments",
  "ISBN & Metadata Issues",
  "Printing & Quality",
  "Distribution & Availability",
  "Book Status & Production Updates",
  "General Inquiry",
];

const statuses = ["Open", "In Progress", "Resolved", "Closed"];
const priorities = ["Critical", "High", "Medium", "Low"];
const emptyFilters = { status: "", category: "", priority: "", date: "" };

export default function AdminTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState(emptyFilters);

  useEffect(() => {
    // `active` ignores stale responses when filters change quickly.
    let active = true;

    async function fetchTickets() {
      setLoading(true);
      setError("");

      try {
        const params = {};
        Object.entries(filters).forEach(([key, value]) => {
          if (value) params[key] = value;
        });

        const response = await api.get("/tickets/admin", { params });
        if (active) setTickets(response.data.data.tickets || []);
      } catch (err) {
        if (active) {
          setTickets([]);
          setError(err.response?.data?.message || "Unable to load tickets.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchTickets();
    return () => {
      active = false;
    };
  }, [filters]);

  function handleFilterChange(event) {
    const { name, value } = event.target;
    setFilters((previous) => ({ ...previous, [name]: value }));
  }

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>All Support Tickets</h1>
          <p className="muted">Review and manage author support requests.</p>
        </div>
      </div>

      <section className="card filters" aria-label="Filter tickets">
        <label className="filter-field">
          Status
          <select
            name="status"
            aria-label="Filter by status"
            value={filters.status}
            onChange={handleFilterChange}
          >
            <option value="">All Statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="filter-field">
          Category
          <select
            name="category"
            aria-label="Filter by category"
            value={filters.category}
            onChange={handleFilterChange}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="filter-field">
          Priority
          <select
            name="priority"
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={handleFilterChange}
          >
            <option value="">All Priorities</option>
            {priorities.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>

        <label className="filter-field" htmlFor="created-date">
          Created date
          <input
            id="created-date"
            type="date"
            name="date"
            value={filters.date}
            onChange={handleFilterChange}
            aria-label="Filter by creation date"
          />
        </label>

        <button
          type="button"
          className="btn"
          onClick={() => setFilters(emptyFilters)}
          disabled={!hasFilters}
        >
          Clear Filters
        </button>
      </section>

      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="state">Loading tickets...</p>
      ) : !error && tickets.length === 0 ? (
        <p className="state">
          {hasFilters ? "No tickets match your filters." : "No tickets yet."}
        </p>
      ) : (
        !error && (
          <>
            <p className="muted">
              {tickets.length} {tickets.length === 1 ? "ticket" : "tickets"} found
            </p>

            <div className="table-wrapper card">
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Author</th>
                    <th>Book</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th></th>
                  </tr>
                </thead>

                <tbody>
                  {tickets.map((ticket) => (
                    <tr key={ticket._id}>
                      <td>{ticket.subject}</td>
                      <td>{ticket.author?.name || ticket.author?.email || "—"}</td>
                      <td>{ticket.book?.title || "General Query"}</td>
                      <td>{ticket.category || "—"}</td>
                      <td>
                        <Badge type="priority" value={ticket.priority} />
                      </td>
                      <td>
                        <Badge type="status" value={ticket.status} />
                      </td>
                      <td>{new Date(ticket.createdAt).toLocaleDateString("en-IN")}</td>
                      <td>
                        <Link to={`/admin/tickets/${ticket._id}`}>View</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )
      )}
    </div>
  );
}
