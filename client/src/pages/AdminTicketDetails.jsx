import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import api from "../api/axios";
import Badge from "../components/Badge";
import { useAuth } from "../context/AuthContext";

const statuses = ["Open", "In Progress", "Resolved", "Closed"];
const priorities = ["Critical", "High", "Medium", "Low"];
const categories = [
  "Royalty & Payments",
  "ISBN & Metadata Issues",
  "Printing & Quality",
  "Distribution & Availability",
  "Book Status & Production Updates",
  "General Inquiry",
];

export default function AdminTicketDetails() {
  const { id } = useParams();
  // key resets all state when navigating between tickets
  return <AdminTicketView key={id} id={id} />;
}

function AdminTicketView({ id }) {
  const { user } = useAuth();
  const { refreshUnread } = useOutletContext();
  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [notes, setNotes] = useState([]);
  const [notesError, setNotesError] = useState("");
  const autoDraftRequested = useRef(false);
  const messagesInitialized = useRef(false);
  const latestAuthorMessageId = useRef(null);
  const draftEdited = useRef(false);
  const draftRequestId = useRef(0);

  const [draft, setDraft] = useState("");
  const [freshDraft, setFreshDraft] = useState("");
  const [reply, setReply] = useState("");
  const [note, setNote] = useState("");

  const [loading, setLoading] = useState(true);
  const [draftLoading, setDraftLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchTicket = useCallback(async () => {
    try {
      const response = await api.get(`/tickets/admin/${id}`);
      setTicket(response.data.data.ticket);
      const ticketMessages = response.data.data.messages || [];
      if (!messagesInitialized.current) {
        latestAuthorMessageId.current =
          [...ticketMessages]
            .reverse()
            .find((message) => message.senderRole === "author")?._id || null;
        messagesInitialized.current = true;
      }
      setMessages(ticketMessages);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load ticket.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchNotes = useCallback(async () => {
    try {
      const response = await api.get(`/tickets/admin/${id}/notes`);
      setNotes(response.data.data.notes || []);
      setNotesError("");
    } catch (err) {
      setNotesError(
        err.response?.data?.message || "Unable to load internal notes.",
      );
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTicket();
    fetchNotes();
  }, [fetchTicket, fetchNotes]);

useEffect(() => {
  const intervalId = setInterval(() => {
    fetchTicket();
  }, 5000);

  return () => clearInterval(intervalId);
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
            err.response?.data?.message || "Unable to mark this ticket as read.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [id, ticket?._id, refreshUnread]);

  function startAction() {
    setError("");
    setSuccess("");
  }

 const generateDraft = useCallback(async () => {
   setError("");
   setSuccess("");
   setDraftLoading(true);
   const requestId = ++draftRequestId.current;
   const preserveDraft = draftEdited.current;

   try {
     const response = await api.post(`/tickets/admin/${id}/draft`);
     if (requestId !== draftRequestId.current) return;

     const generatedDraft = response.data.data.draft ?? "";
     if (preserveDraft || draftEdited.current) {
       setFreshDraft(generatedDraft);
     } else {
       setDraft(generatedDraft);
       setFreshDraft("");
     }
   } catch (err) {
     if (requestId === draftRequestId.current) {
       setError(err.response?.data?.message || "Unable to generate AI draft.");
     }
   } finally {
     if (requestId === draftRequestId.current) setDraftLoading(false);
   }
 }, [id]);
  
  useEffect(() => {
    if (!ticket || autoDraftRequested.current) return;

    autoDraftRequested.current = true;
    generateDraft();
  }, [ticket, generateDraft]);

  useEffect(() => {
    if (!messagesInitialized.current) return;

    const latestAuthorMessage = [...messages]
      .reverse()
      .find((message) => message.senderRole === "author");
    const messageId = latestAuthorMessage?._id || null;

    if (messageId && messageId !== latestAuthorMessageId.current) {
      latestAuthorMessageId.current = messageId;
      generateDraft();
    }
  }, [messages, generateDraft]);
  
  async function sendReply(event) {
    event.preventDefault();
    if (!reply.trim() || sending) return;

    startAction();
    setSending(true);

    try {
      await api.post(`/tickets/admin/${id}/messages`, {
        content: reply.trim(),
      });

      setReply("");
      setDraft("");
      setFreshDraft("");
      draftEdited.current = false;
      setSuccess("Reply sent successfully.");
      await fetchTicket();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send reply.");
    } finally {
      setSending(false);
    }
  }

  async function saveNote(event) {
    event.preventDefault();
    if (!note.trim() || savingNote) return;

    startAction();
    setSavingNote(true);

    try {
      await api.post(`/tickets/admin/${id}/notes`, { note: note.trim() });

      setNote("");
      setSuccess("Internal note added.");
      await fetchNotes();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save note.");
    } finally {
      setSavingNote(false);
    }
  }

  async function updateTicket(field, value) {
    startAction();
    setUpdating(true);

    try {
      const response = await api.patch(`/tickets/admin/${id}`, {
        [field]: value,
      });

      setTicket(response.data.data.ticket);
      setSuccess("Ticket updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update ticket.");
    } finally {
      setUpdating(false);
    }
  }

  async function assignToMe() {
    if (user?.role !== "admin" || !user.id || updating) return;

    startAction();
    setUpdating(true);

    try {
      await api.patch(`/tickets/admin/${id}`, { assignedTo: user.id });
      await fetchTicket();
      setSuccess("Ticket assigned to you.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to assign ticket to you.");
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <p className="state">Loading ticket...</p>;

  if (!ticket) {
    return (
      <div className="page">
        <p className="alert alert-error" role="alert">
          {error || "Ticket not found."}
        </p>
        <Link to="/admin/tickets">← Back to Ticket Queue</Link>
      </div>
    );
  }

  const isAssignedToMe =
    String(ticket.assignedTo?._id || ticket.assignedTo || "") ===
    String(user?.id || "");

  return (
    <div className="page">
      <Link to="/admin/tickets">← Back to Ticket Queue</Link>

      <div className="ticket-card-top">
        <h1>{ticket.subject}</h1>
        <div className="badges">
          <Badge type="status" value={ticket.status} />
          <Badge type="priority" value={ticket.priority} />
        </div>
      </div>

      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="alert alert-success" role="status">
          {success}
        </p>
      )}

      <div className="two-col">
        <section className="card">
          <h2>Ticket Information</h2>

          <dl className="details">
            <dt>Author</dt>
            <dd>{ticket.author?.name || "Unknown"}</dd>
            <dt>Email</dt>
            <dd>{ticket.author?.email || "—"}</dd>
            <dt>Book</dt>
            <dd>{ticket.book?.title || "General Query"}</dd>
            <dt>Assigned to</dt>
            <dd>
              {isAssignedToMe
                ? "You"
                : ticket.assignedTo?.email || "Unassigned"}
            </dd>
            <dt>Category</dt>
            <dd>{ticket.category || "—"}</dd>
            <dt>AI Category</dt>
            <dd>{ticket.aiCategory || "—"}</dd>
            <dt>AI Priority</dt>
            <dd>{ticket.aiPriority || "—"}</dd>
            <dt>Created</dt>
            <dd>{new Date(ticket.createdAt).toLocaleString("en-IN")}</dd>
          </dl>

          <h3>Original Description</h3>
          <p className="prewrap">{ticket.description}</p>
        </section>

        <section className="card form">
          <h2>Manage Ticket</h2>

          {user?.role === "admin" &&
            (isAssignedToMe ? (
              <p className="muted" role="status">
                Assigned to Me
              </p>
            ) : (
              <button
                type="button"
                className="btn"
                onClick={assignToMe}
                disabled={updating}
              >
                {updating ? "Assigning..." : "Assign to Me"}
              </button>
            ))}

          <label htmlFor="status">Status</label>
          <select
            id="status"
            value={ticket.status}
            disabled={updating}
            onChange={(e) => updateTicket("status", e.target.value)}
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <label htmlFor="priority">Priority</label>
          <select
            id="priority"
            value={ticket.priority}
            disabled={updating}
            onChange={(e) => updateTicket("priority", e.target.value)}
          >
            {priorities.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <label htmlFor="category">Category</label>
          <select
            id="category"
            value={ticket.category}
            disabled={updating}
            onChange={(e) => updateTicket("category", e.target.value)}
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </section>
      </div>

      <section>
        <h2>Conversation</h2>

        {messages.length === 0 ? (
          <p className="state">No messages yet.</p>
        ) : (
          <div className="messages">
            {messages.map((message) => (
              <article
                key={message._id}
                className={`message-card ${
                  message.senderRole === "admin"
                    ? "admin-message"
                    : "author-message"
                }`}
              >
                <strong>
                  {message.senderRole === "admin"
                    ? "BookLeaf Support"
                    : "Author"}
                </strong>
                <p className="prewrap">{message.content}</p>
                <small>
                  {new Date(message.createdAt).toLocaleString("en-IN")}
                </small>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="card form">
        <h2>AI Response Assistant</h2>
        <p className="muted">
          Generate a suggested response using the BookLeaf knowledge base.
        </p>

        <div>
          <button
            type="button"
            className="btn"
            onClick={generateDraft}
            disabled={draftLoading}
          >
            {draftLoading
              ? "Generating..."
              : draft
                ? "Regenerate AI Draft"
                : "Generate AI Draft"}
          </button>
        </div>

        {draft && (
          <>
            <label htmlFor="ai-draft">Review and edit AI draft</label>
            <textarea
              id="ai-draft"
              rows={7}
              value={draft}
              onChange={(e) => {
                draftEdited.current = true;
                setDraft(e.target.value);
              }}
            />
            <div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setReply(draft);
                  setSuccess("Draft copied to the reply box below.");
                }}
              >
                Use this draft as reply
              </button>
            </div>
          </>
        )}

        {freshDraft && (
          <div className="card">
            <p className="muted">
              A fresh draft is ready. Your current edited draft has been preserved.
            </p>
            <p className="prewrap">{freshDraft}</p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setDraft(freshDraft);
                draftEdited.current = false;
                setFreshDraft("");
              }}
            >
              Use fresh draft
            </button>
          </div>
        )}
      </section>

      <form className="card form" onSubmit={sendReply}>
        <h2>Send Response</h2>

        <textarea
          rows={5}
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder="Write your response to the author..."
          maxLength={5000}
          required
        />

        <div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={sending || !reply.trim()}
          >
            {sending ? "Sending..." : "Send Reply"}
          </button>
        </div>
      </form>

      <section className="card form">
        <h2>Internal Notes</h2>
        <p className="muted">
          These notes are private and are not visible to authors.
        </p>

        {notesError && (
          <p className="alert alert-error" role="alert">
            {notesError}
          </p>
        )}

        {notes.length === 0 && !notesError && (
          <p className="state">No internal notes yet.</p>
        )}

        {notes.map((item) => (
          <article key={item._id} className="message-card note-card">
            <p className="prewrap">{item.note}</p>
            <small>
              {item.admin?.name || item.admin?.email || "Administrator"} ·{" "}
              {new Date(item.createdAt).toLocaleString("en-IN")}
            </small>
          </article>
        ))}

        <form className="form" onSubmit={saveNote}>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a private internal note..."
            maxLength={3000}
            required
          />
          <div>
            <button
              type="submit"
              className="btn"
              disabled={savingNote || !note.trim()}
            >
              {savingNote ? "Saving..." : "Save Internal Note"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
