import mongoose from 'mongoose';

const authorSchema = new mongoose.Schema(
  {
    authorId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    joinedDate: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true },
);

export default mongoose.model('Author', authorSchema);
