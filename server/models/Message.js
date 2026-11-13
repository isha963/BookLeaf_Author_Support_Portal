import mongoose from "mongoose";

const { Schema } = mongoose;

const messageSchema = new Schema(
  {
    ticket: {
      type: Schema.Types.ObjectId,
      ref: "Ticket",
      required: true,
      index: true,
    },

    sender: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    senderRole: {
      type: String,
      enum: ["author", "admin"],
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 5000,
    },
  },
  {
    timestamps: true,
  },
);

messageSchema.index({ ticket: 1, createdAt: 1 });

const Message = mongoose.model("Message", messageSchema);

export default Message;
