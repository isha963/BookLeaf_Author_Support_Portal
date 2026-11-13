import mongoose from "mongoose";
import Ticket from "../models/Ticket.js";
import Author from "../models/Author.js";
import Book from "../models/Book.js";
import Message from "../models/Message.js";
import InternalNote from "../models/InternalNote.js";
import {
  classifyTicket,
  generateResponseDraft,
} from "../services/ai.service.js";


const CATEGORIES = [
  "Royalty & Payments",
  "ISBN & Metadata Issues",
  "Printing & Quality",
  "Distribution & Availability",
  "Book Status & Production Updates",
  "General Inquiry",
];

const PRIORITIES = ["Critical", "High", "Medium", "Low"];

export async function createTicket(req, res) {
  try {
    const { subject, description, book } = req.body;

    if (!subject?.trim() || !description?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Subject and description are required",
      });
    }

    if (book && !mongoose.isValidObjectId(book)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book ID",
      });
    }

    if (book) {
      const authorBook = await Book.findOne({
        _id: book,
        author: req.user.author,
      });

      if (!authorBook) {
        return res.status(404).json({
          success: false,
          message: "Book not found",
        });
      }
    }

    // Temporary fallback until the AI service is connected.
   let classification;

   try {
     classification = await classifyTicket({
       subject,
       description,
     });
   } catch (error) {
     console.error("AI classification failed:", error.message);

     // Allow ticket creation even when the AI service is unavailable.
     classification = {
       category: "General Inquiry",
       priority: "Medium",
     };
   }

    const ticket = await Ticket.create({
      author: req.user.author,
      book: book || null,
      subject,
      description,
      category: classification.category,
      aiCategory: classification.category,
      priority: classification.priority,
      aiPriority: classification.priority,
    });

    return res.status(201).json({
      success: true,
      message: "Ticket created successfully",
      data: { ticket },
    });
  } catch (error) {
    console.error("Create ticket error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create ticket",
    });
  }
}


export async function getMyTickets(req, res) {
  try {
    const tickets = await Ticket.find({
      author: req.user.author,
    })
      .populate("book", "title bookId")
      .sort({ createdAt: -1 });

    const messages = await Message.find({
      ticket: { $in: tickets.map((ticket) => ticket._id) },
    })
      .sort({ createdAt: -1 })
      .select("ticket senderRole content createdAt");

    const latestMessages = new Map();

    for (const message of messages) {
      const ticketId = message.ticket.toString();

      if (!latestMessages.has(ticketId)) {
        latestMessages.set(ticketId, message);
      }
    }

    const ticketsWithMessages = tickets.map((ticket) => ({
      ...ticket.toObject(),
      latestMessage: latestMessages.get(ticket._id.toString()) || null,
    }));

    return res.status(200).json({
      success: true,
      data: { tickets: ticketsWithMessages },
    });
  } catch (error) {
    console.error("Get author tickets error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load tickets",
    });
  }
}

export async function getUnreadTickets(req, res) {
  try {
    const isAuthor = req.user.role === "author";
    const lastReadField = isAuthor ? "authorLastReadAt" : "adminLastReadAt";
    const incomingRole = isAuthor ? "admin" : "author";
    const ticketFilter = isAuthor ? { author: req.user.author } : {};

    const tickets = await Ticket.find(ticketFilter)
      .populate("author", "name email")
      .populate("book", "title bookId")
      .sort({ updatedAt: -1 });

    const messages = await Message.find({
      ticket: { $in: tickets.map((ticket) => ticket._id) },
    })
      .sort({ createdAt: -1 })
      .select("ticket senderRole content createdAt");

    const latestMessages = new Map();
    for (const message of messages) {
      const ticketId = message.ticket.toString();
      if (!latestMessages.has(ticketId)) {
        latestMessages.set(ticketId, message);
      }
    }

    const unreadTickets = tickets
      .filter((ticket) => {
        const latestMessage = latestMessages.get(ticket._id.toString());
        return (
          latestMessage?.senderRole === incomingRole &&
          (!ticket[lastReadField] ||
            latestMessage.createdAt > ticket[lastReadField])
        );
      })
      .map((ticket) => ({
        ...ticket.toObject(),
        latestMessage: latestMessages.get(ticket._id.toString()),
      }));

    return res.status(200).json({
      success: true,
      data: {
        unreadCount: unreadTickets.length,
        tickets: unreadTickets,
      },
    });
  } catch (error) {
    console.error("Get unread tickets error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load unread tickets",
    });
  }
}

export async function markTicketRead(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const isAuthor = req.user.role === "author";
    const filter = { _id: id };
    if (isAuthor) {
      filter.author = req.user.author;
    }

    const ticket = await Ticket.findOne(filter);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const lastReadField = isAuthor ? "authorLastReadAt" : "adminLastReadAt";
    ticket[lastReadField] = new Date();
    await ticket.save();

    return res.status(200).json({
      success: true,
      message: "Ticket marked as read",
      data: {
        ticketId: ticket._id,
        [lastReadField]: ticket[lastReadField],
      },
    });
  } catch (error) {
    console.error("Mark ticket read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to mark ticket as read",
    });
  }
}

export async function getMyTicketById(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const ticket = await Ticket.findOne({
      _id: id,
      author: req.user.author,
    }).populate("book", "title bookId");

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const messages = await Message.find({ ticket: ticket._id })
      .populate("sender", "email role")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      data: { ticket, messages },
    });
  } catch (error) {
    console.error("Get author ticket error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load ticket",
    });
  }
}


export async function getAdminTickets(req, res) {
  try {
    const { status, category, priority, date } = req.query;

    const filter = {};

    if (status) filter.status = status;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;
    if (date) {
      if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid ticket creation date",
        });
      }

      const startDate = new Date(`${date}T00:00:00.000Z`);
      if (
        Number.isNaN(startDate.getTime()) ||
        startDate.toISOString().slice(0, 10) !== date
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid ticket creation date",
        });
      }

      const endDate = new Date(startDate);
      endDate.setUTCDate(endDate.getUTCDate() + 1);
      filter.createdAt = { $gte: startDate, $lt: endDate };
    }

    const tickets = await Ticket.find(filter)
      .populate("author", "name email")
      .populate("book", "title bookId")
      .populate("assignedTo", "email")
      .sort({ createdAt: -1 });

    const messages = await Message.find({
      ticket: { $in: tickets.map((ticket) => ticket._id) },
    })
      .sort({ createdAt: -1 })
      .select("ticket senderRole content createdAt");

    const latestMessages = new Map();

    for (const message of messages) {
      const ticketId = message.ticket.toString();

      if (!latestMessages.has(ticketId)) {
        latestMessages.set(ticketId, message);
      }
    }

    const ticketsWithMessages = tickets.map((ticket) => ({
      ...ticket.toObject(),
      latestMessage: latestMessages.get(ticket._id.toString()) || null,
    }));

    return res.status(200).json({
      success: true,
      data: { tickets: ticketsWithMessages },
    });
  } catch (error) {
    console.error("Get admin tickets error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load ticket statistics",
    });
  }
}


export async function updateTicket(req, res) {
  try {
    const { id } = req.params;
    const { status, category, priority, assignedTo } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const updates = {};

    if (status !== undefined) {
      if (!["Open", "In Progress", "Resolved", "Closed"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid ticket status",
        });
      }
      updates.status = status;
    }

    if (category !== undefined) {
      if (!CATEGORIES.includes(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid ticket category",
        });
      }
      updates.category = category;
    }

    if (priority !== undefined) {
      if (!PRIORITIES.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid ticket priority",
        });
      }
      updates.priority = priority;
    }

    if (assignedTo !== undefined) {
      if (assignedTo !== null && !mongoose.isValidObjectId(assignedTo)) {
        return res.status(400).json({
          success: false,
          message: "Invalid admin ID",
        });
      }

      if (assignedTo !== null) {
        const User = (await import("../models/User.js")).default;
        const admin = await User.findOne({
          _id: assignedTo,
          role: "admin",
        });

        if (!admin) {
          return res.status(404).json({
            success: false,
            message: "Admin not found",
          });
        }
      }

      updates.assignedTo = assignedTo;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid updates provided",
      });
    }

    const ticket = await Ticket.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true },
    );

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Ticket updated successfully",
      data: { ticket },
    });
  } catch (error) {
    console.error("Update ticket error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update ticket",
    });
  }
}

export async function addInternalNote(req, res) {
  try {
    const { id } = req.params;
    const { note } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    if (!note?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Note is required",
      });
    }

    const ticketExists = await Ticket.exists({ _id: id });

    if (!ticketExists) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const internalNote = await InternalNote.create({
      ticket: id,
      admin: req.user._id,
      note,
    });

    return res.status(201).json({
      success: true,
      message: "Internal note added successfully",
      data: { internalNote },
    });
  } catch (error) {
    console.error("Add internal note error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add internal note",
    });
  }
}



async function createMessage(req, res, senderRole) {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message content is required",
      });
    }

    if (content.trim().length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 5000 characters",
      });
    }

    const filter = { _id: id };

    // Authors can only message on their own tickets.
    if (senderRole === "author") {
      filter.author = req.user.author;
    }

    const ticket = await Ticket.findOne(filter);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    if (ticket.status === "Closed") {
      return res.status(400).json({
        success: false,
        message: "Cannot send messages to a closed ticket",
      });
    }

    const message = await Message.create({
      ticket: ticket._id,
      sender: req.user._id,
      senderRole,
      content: content.trim(),
    });

    const lastReadField =
      senderRole === "author" ? "authorLastReadAt" : "adminLastReadAt";
    ticket[lastReadField] = message.createdAt;
    await ticket.save();

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: { message },
    });
  } catch (error) {
    console.error("Send message error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send message",
    });
  }
}

export async function sendAuthorMessage(req, res) {
  return createMessage(req, res, "author");
}

export async function sendAdminMessage(req, res) {
  return createMessage(req, res, "admin");
}



export async function getInternalNotes(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const ticketExists = await Ticket.exists({ _id: id });

    if (!ticketExists) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const notes = await InternalNote.find({ ticket: id })
      .populate("admin", "email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: { notes },
    });
  } catch (error) {
    console.error("Get internal notes error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load internal notes",
    });
  }
}



export async function generateTicketDraft(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const ticket = await Ticket.findById(id).populate("book", "title");

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const conversation = await Message.find({ ticket: ticket._id })
      .select("senderRole content createdAt")
      .sort({ createdAt: 1 });

    const draft = await generateResponseDraft({
      subject: ticket.subject,
      description: ticket.description,
      category: ticket.category,
      priority: ticket.priority,
      book: ticket.book,
      conversation,
    });

    return res.status(200).json({
      success: true,
      data: { draft },
    });
  } catch (error) {
    console.error("Generate response draft error:", error);

    return res.status(503).json({
      success: false,
      message:
        "AI response generation is temporarily unavailable. Please write a manual response.",
    });
  }
}


export async function getAdminTicketById(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const ticket = await Ticket.findById(id)
      .populate("author", "name email")
      .populate("book", "title bookId isbn")
      .populate("assignedTo", "email role");

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const messages = await Message.find({ ticket: id })
      .populate("sender", "email role")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      data: {
        ticket,
        messages,
      },
    });
  } catch (error) {
    console.error("Get admin ticket details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve ticket details",
    });
  }
}
