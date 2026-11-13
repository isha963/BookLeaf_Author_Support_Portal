import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount || 0);

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

export default function AuthorDashboard() {
  const { user } = useAuth();

  const [books, setBooks] = useState([]);
  const [tickets, setTickets] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [ticketsError, setTicketsError] = useState("");

  useEffect(() => {
    async function fetchBooks() {
      try {
        const response = await api.get("/books/my-books");
        setBooks(response.data.data.books || []);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load your books.");
      } finally {
        setLoading(false);
      }
    }

    async function fetchTickets() {
      try {
        const response = await api.get("/tickets/my-tickets");
        setTickets(response.data.data.tickets || []);
      } catch (err) {
        setTicketsError(
          err.response?.data?.message || "Unable to load your tickets.",
        );
      } finally {
        setTicketsLoading(false);
      }
    }

  fetchBooks();
  fetchTickets();

  const intervalId = setInterval(fetchTickets, 5000);

  return () => clearInterval(intervalId);
  }, []);

  const sum = (key) =>
    books.reduce((total, book) => total + (book[key] || 0), 0);

  const recentTickets = [...tickets]
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt) -
        new Date(a.updatedAt || a.createdAt),
    )
    .slice(0, 3);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Author Dashboard</h1>
          <p className="muted">Welcome, {user?.name || user?.email}</p>
        </div>

        <div>
          <Link to="/tickets" className="btn btn-primary">
            Contact Support
          </Link>
        </div>
      </div>

      {loading ? (
        <p className="state">Loading your books...</p>
      ) : error ? (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      ) : (
        <>
          <section className="stats-grid">
            <div className="stat-card">
              <span>Total Books</span>
              <strong>{books.length}</strong>
            </div>

            <div className="stat-card">
              <span>Royalty Earned</span>
              <strong>{formatCurrency(sum("totalRoyaltyEarned"))}</strong>
            </div>

            <div className="stat-card">
              <span>Royalty Paid</span>
              <strong>{formatCurrency(sum("royaltyPaid"))}</strong>
            </div>

            <div className="stat-card">
              <span>Pending Royalty</span>
              <strong>{formatCurrency(sum("royaltyPending"))}</strong>
            </div>
          </section>

          <section className="card">
            <div className="page-header">
              <div>
                <h2>Recent Support Tickets</h2>
                <p className="muted">
                  Keep track of your support conversations.
                </p>
              </div>

              <Link to="/tickets">View all tickets →</Link>
            </div>

            {ticketsLoading ? (
              <p className="state">Loading your tickets...</p>
            ) : ticketsError ? (
              <p className="alert alert-error" role="alert">
                {ticketsError}
              </p>
            ) : recentTickets.length === 0 ? (
              <p className="state">
                You haven't submitted any support tickets yet.
              </p>
            ) : (
              <div className="ticket-list">
                {recentTickets.map((ticket) => (
                  <Link
                    to={`/tickets/${ticket._id}`}
                    className="ticket-card"
                    key={ticket._id}
                  >
                    <div>
                      <h3>{ticket.subject}</h3>
                      <p className="muted">
                        {ticket.category || "General Inquiry"}
                      </p>
                      <small>
                        Last updated:{" "}
                        {formatDate(ticket.updatedAt || ticket.createdAt)}
                      </small>
                    </div>

                    <div>
                      {ticket.latestMessage?.senderRole === "admin" && (
                        <span className="notification-badge">
                          New support reply
                        </span>
                      )}

                      <span
                        className={`ticket-status status-${ticket.status?.toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        {ticket.status}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <div className="page-header">
            <h2>My Books</h2>
          </div>

          {books.length === 0 ? (
            <p className="state">No books found.</p>
          ) : (
            <div className="books-grid">
              {books.map((book) => (
                <article className="card book-card" key={book._id}>
                  <h3>{book.title}</h3>

                  <dl className="details">
                    <dt>Book ID</dt>
                    <dd>{book.bookId || "—"}</dd>

                    <dt>ISBN</dt>
                    <dd>{book.isbn || "Not assigned"}</dd>

                    <dt>Genre</dt>
                    <dd>{book.genre || "—"}</dd>

                    <dt>Status</dt>
                    <dd>{book.status || "—"}</dd>

                    <dt>Published</dt>
                    <dd>
                      {book.publicationDate
                        ? new Date(book.publicationDate).toLocaleDateString(
                            "en-IN",
                          )
                        : "Not published"}
                    </dd>

                    <dt>MRP</dt>
                    <dd>{formatCurrency(book.mrp)}</dd>

                    <dt>Copies Sold</dt>
                    <dd>{book.totalCopiesSold ?? 0}</dd>

                    <dt>Royalty Earned</dt>
                    <dd>{formatCurrency(book.totalRoyaltyEarned)}</dd>

                    <dt>Royalty Paid</dt>
                    <dd>{formatCurrency(book.royaltyPaid)}</dd>

                    <dt>Royalty Pending</dt>
                    <dd>{formatCurrency(book.royaltyPending)}</dd>
                  </dl>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
