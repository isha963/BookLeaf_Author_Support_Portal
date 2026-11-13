import { useCallback, useEffect, useState } from "react";
import { useOutletContext, useParams } from "react-router-dom";
import api from "../api/axios";
import Badge from "../components/Badge";

export default function TicketDetails() {
  const { id } = useParams();
  // key resets all state when navigating between tickets
  return <TicketView key={id} id={id} />;
}

function TicketView({ id }) {
  const { refreshUnread } = useOutletContext();
  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const fetchTicket = useCallback(async () => {
    try {
      const response = await api.get(`/tickets/my-tickets/${id}`);

      setTicket(response.data.data.ticket);
      setMessages(response.data.data.messages || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load this conversation.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTicket();
  }, [fetchTicket]);

  useEffect(() => {
    if (!ticket) return;

    let active = true;
    api
      .post(`/tickets/${id}/read`)
      .then(() => {
        if (active) return refreshUnread();
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message || "Unable to mark this conversation as read.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [id, ticket?._id, refreshUnread]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      fetchTicket();
    }, 5000);

    return () => clearInterval(intervalId);
  }, [fetchTicket]);
  async function handleSubmit(event) {
    event.preventDefault();
    if (!content.trim() || sending) return;

    setSending(true);
    setError("");

    try {
      await api.post(`/tickets/my-tickets/${id}/messages`, {
        content: content.trim(),
      });

      setContent("");
      await fetchTicket();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send your message.");
    } finally {
      setSending(false);
    }
  }

  if (loading) return <p className="state">Loading conversation...</p>;

  if (!ticket) {
    return (
      <div className="page">
        <p className="alert alert-error" role="alert">
          {error || "Ticket not found."}
        </p>
        
      </div>
    );
  }

  return (
    <div className="page">
      

      <section className="card">
        <div className="ticket-card-top">
          <h1>{ticket.subject}</h1>
          <div className="badges">
            <Badge type="status" value={ticket.status} />
            <Badge type="priority" value={ticket.priority} />
          </div>
        </div>

        <dl className="details">
          <dt>Category</dt>
          <dd>{ticket.category || "—"}</dd>
          <dt>Related Book</dt>
          <dd>{ticket.book?.title || "General / Account Query"}</dd>
          <dt>Created</dt>
          <dd>{new Date(ticket.createdAt).toLocaleString("en-IN")}</dd>
        </dl>

        <h3>Original Request</h3>
        <p className="prewrap">{ticket.description}</p>
      </section>

      <section>
        <h2>Conversation</h2>

        {messages.length === 0 ? (
          <p className="state">No replies yet. Our support team will respond soon.</p>
        ) : (
          <div className="messages">
            {messages.map((message) => (
              <article
                key={message._id}
                className={`message-card ${
                  message.senderRole === "author" ? "author-message" : "admin-message"
                }`}
              >
                <strong>
                  {message.senderRole === "author" ? "You" : "BookLeaf Support"}
                </strong>
                <p className="prewrap">{message.content}</p>
                <small>{new Date(message.createdAt).toLocaleString("en-IN")}</small>
              </article>
            ))}
          </div>
        )}
      </section>

      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      {ticket.status === "Closed" ? (
        <p className="alert alert-info">
          This ticket is closed. You cannot send further replies.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="card form">
          <h2>Send a Reply</h2>

          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Write your message..."
            maxLength={5000}
            rows={4}
            required
          />

          <button
            type="submit"
            className="btn btn-primary"
            disabled={sending || !content.trim()}
          >
            {sending ? "Sending..." : "Send Message"}
          </button>
        </form>
      )}
    </div>
  );
}
