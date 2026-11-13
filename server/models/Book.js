import mongoose from 'mongoose';

const BOOK_STATUSES = [
  'Published & Live',
  'In Production - Cover Design',
  'In Production - Typesetting',
];

const PRINT_PARTNERS = ['In-House', 'Repro India', 'Epitome Books'];

const DISTRIBUTION_PLATFORMS = [
  'Amazon India',
  'Flipkart',
  'Amazon US',
  'Amazon UK',
  'BookLeaf Store',
];

const bookSchema = new mongoose.Schema(
  {
    bookId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Author',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    isbn: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    genre: {
      type: String,
      required: true,
      trim: true,
    },
    publicationDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: BOOK_STATUSES,
    },
    mrp: {
      type: Number,
      default: null,
    },
    authorRoyaltyPerCopy: {
      type: Number,
      default: null,
    },
    totalCopiesSold: {
      type: Number,
      required: true,
      default: 0,
    },
    totalRoyaltyEarned: {
      type: Number,
      required: true,
      default: 0,
    },
    royaltyPaid: {
      type: Number,
      required: true,
      default: 0,
    },
    royaltyPending: {
      type: Number,
      required: true,
      default: 0,
    },
    lastRoyaltyPayoutDate: {
      type: Date,
      default: null,
    },
    printPartner: {
      type: String,
      enum: [...PRINT_PARTNERS, null],
      default: null,
    },
    availableOn: {
      type: [
        {
          type: String,
          enum: DISTRIBUTION_PLATFORMS,
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
);

export default mongoose.model('Book', bookSchema);
