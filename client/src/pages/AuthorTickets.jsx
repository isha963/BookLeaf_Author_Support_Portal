import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import Badge from "../components/Badge";

const emptyForm = { subject: "", description: "", book: "" };

export default function AuthorTickets() {
  const [tickets, setTickets] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [ticketResponse, bookResponse] = await Promise.all([
        api.get("/tickets/my-tickets"),
        api.get("/books/my-books"),
      ]);

      setTickets(ticketResponse.data.data.tickets || []);
      setBooks(bookResponse.data.data.books || []);
      setLoadError("");
    } catch (err) {
      setLoadError(
        err.response?.data?.message || "Unable to load support information.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
  }, [fetchData]);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setFormError("");
    setSuccess("");

    try {
      await api.post("/tickets", {
        subject: form.subject.trim(),
        description: form.description.trim(),
        book: form.book || undefined,
      });

      setForm(emptyForm);
      setSuccess("Your ticket has been submitted.");
      await fetchData();
    } catch (err) {
      setFormError(err.response?.data?.message || "Unable to create your ticket.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Author Support</h1>
          <p className="muted">Raise a query and track responses from our team.</p>
        </div>
      </div>

      <section className="card">
        <h2>Create a Support Ticket</h2>

        {formError && (
          <p className="alert alert-error" role="alert">
            {formError}
          </p>
        )}
        {success && (
          <p className="alert alert-success" role="status">
            {success}
          </p>
        )}

        <form className="form" onSubmit={handleSubmit}>
          <label htmlFor="subject">Subject</label>
          <input
            id="subject"
            name="subject"
            value={form.subject}
            onChange={handleChange}
            minLength={3}
            maxLength={150}
            required
          />

          <label htmlFor="book">Related Book (optional)</label>
          <select id="book" name="book" value={form.book} onChange={handleChange}>
            <option value="">General / Account Query</option>
            {books.map((book) => (
              <option key={book._id} value={book._id}>
                {book.title}
              </option>
            ))}
          </select>

          <label htmlFor="description">Describe your issue</label>
          <textarea
            id="description"
            name="description"
            value={form.description}
            onChange={handleChange}
            minLength={10}
            maxLength={5000}
            rows={5}
            required
          />

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Ticket"}
          </button>
        </form>
      </section>

      <h2>My Tickets</h2>

      {loading ? (
        <p className="state">Loading tickets...</p>
      ) : loadError ? (
        <p className="alert alert-error" role="alert">
          {loadError}
        </p>
      ) : tickets.length === 0 ? (
        <p className="state">You haven't raised any tickets yet.</p>
      ) : (
        <div className="ticket-list">
          {tickets.map((ticket) => (
            <article className="card ticket-card" key={ticket._id}>
              <div className="ticket-card-top">
                <h3>{ticket.subject}</h3>
                <div className="badges">
                  <Badge type="status" value={ticket.status} />
                  <Badge type="priority" value={ticket.priority} />
                </div>
              </div>
              <p className="muted">
                {ticket.category || "Uncategorised"} · Created{" "}
                {new Date(ticket.createdAt).toLocaleDateString("en-IN")}
              </p>
              <Link to={`/tickets/${ticket._id}`}>View Conversation →</Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
