import mongoose from "mongoose";

const { Schema } = mongoose;

const TICKET_CATEGORIES = [
  "Royalty & Payments",
  "ISBN & Metadata Issues",
  "Printing & Quality",
  "Distribution & Availability",
  "Book Status & Production Updates",
  "General Inquiry",
];

const TICKET_PRIORITIES = ["Critical", "High", "Medium", "Low"];

const TICKET_STATUSES = ["Open", "In Progress", "Resolved", "Closed"];

const ticketSchema = new Schema(
  {
    author: {
      type: Schema.Types.ObjectId,
      ref: "Author",
      required: true,
      index: true,
    },

    book: {
      type: Schema.Types.ObjectId,
      ref: "Book",
      default: null,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },

    // Final values, which admins can override.
    category: {
      type: String,
      enum: TICKET_CATEGORIES,
      required: true,
    },

    priority: {
      type: String,
      enum: TICKET_PRIORITIES,
      required: true,
    },

    // Original AI suggestions, retained even after admin overrides.
    aiCategory: {
      type: String,
      enum: TICKET_CATEGORIES,
      default: null,
    },

    aiPriority: {
      type: String,
      enum: TICKET_PRIORITIES,
      default: null,
    },

    status: {
      type: String,
      enum: TICKET_STATUSES,
      default: "Open",
      index: true,
    },

    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    authorLastReadAt: {
      type: Date,
      default: Date.now,
    },

    adminLastReadAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);


ticketSchema.index({ author: 1, createdAt: -1 });

ticketSchema.index({ status: 1, priority: 1, createdAt: -1 });


ticketSchema.index({ assignedTo: 1, status: 1 });

const Ticket = mongoose.model("Ticket", ticketSchema);

export default Ticket;
