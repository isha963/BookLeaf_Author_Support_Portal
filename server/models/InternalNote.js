import mongoose from "mongoose";

const { Schema } = mongoose;

const internalNoteSchema = new Schema(
  {
    ticket: {
      type: Schema.Types.ObjectId,
      ref: "Ticket",
      required: true,
      index: true,
    },

    admin: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    note: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 3000,
    },
  },
  {
    timestamps: true,
  },
);

internalNoteSchema.index({ ticket: 1, createdAt: -1 });

const InternalNote = mongoose.model("InternalNote", internalNoteSchema);

export default InternalNote;
