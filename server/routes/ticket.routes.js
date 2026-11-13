import { Router } from "express";

import {
  createTicket,
  getMyTickets,
  getMyTicketById,
  getUnreadTickets,
  markTicketRead,
  getAdminTickets,
  updateTicket,
  addInternalNote,
  sendAuthorMessage,
  sendAdminMessage,
  getInternalNotes,
  generateTicketDraft,
  getAdminTicketById
} from "../controllers/ticket.controller.js";



import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

// All ticket routes require authentication.
router.use(authenticate);

// Author routes
router.post("/", authorize("author"), createTicket);
router.get("/my-tickets", authorize("author"), getMyTickets);
router.get("/my-tickets/:id", authorize("author"), getMyTicketById);
router.get("/unread", authorize("author", "admin"), getUnreadTickets);
router.post("/:id/read", authorize("author", "admin"), markTicketRead);

// Admin routes
router.get("/admin", authorize("admin"), getAdminTickets);
router.patch("/admin/:id", authorize("admin"), updateTicket);
router.post("/admin/:id/notes", authorize("admin"), addInternalNote);
router.get("/admin/:id", authorize("admin"), getAdminTicketById);
router.post("/my-tickets/:id/messages", authorize("author"), sendAuthorMessage);

router.post("/admin/:id/draft", authorize("admin"), generateTicketDraft);
router.get("/admin/:id/notes", authorize("admin"), getInternalNotes);
router.post("/admin/:id/messages", authorize("admin"), sendAdminMessage);

export default router;
