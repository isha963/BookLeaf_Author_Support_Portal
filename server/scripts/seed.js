import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { connectDb } from '../config/db.js';
import Author from '../models/Author.js';
import Book from '../models/Book.js';
import User from '../models/User.js';

dotenv.config();

const DEFAULT_AUTHOR_PASSWORD = process.env.SEED_AUTHOR_PASSWORD || 'Password123!';
const dataPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../data/bookleaf_sample_data.json',
);

async function upsertAuthorUser(email, authorId) {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    existingUser.role = 'author';
    existingUser.author = authorId;
    await existingUser.save();
    return;
  }

  await User.create({
    email,
    password: DEFAULT_AUTHOR_PASSWORD,
    role: 'author',
    author: authorId,
  });
}

async function seed() {
  await connectDb();

  const { authors } = JSON.parse(await readFile(dataPath, 'utf8'));
  let bookCount = 0;

  for (const authorData of authors) {
    const author = await Author.findOneAndUpdate(
      { authorId: authorData.author_id },
      {
        authorId: authorData.author_id,
        name: authorData.name,
        email: authorData.email,
        phone: authorData.phone,
        city: authorData.city,
        joinedDate: authorData.joined_date,
      },
      { upsert: true, new: true },
    );

    await upsertAuthorUser(authorData.email, author._id);

    for (const book of authorData.books) {
      await Book.findOneAndUpdate(
        { bookId: book.book_id },
        {
          bookId: book.book_id,
          author: author._id,
          title: book.title,
          isbn: book.isbn,
          genre: book.genre,
          publicationDate: book.publication_date,
          status: book.status,
          mrp: book.mrp,
          authorRoyaltyPerCopy: book.author_royalty_per_copy,
          totalCopiesSold: book.total_copies_sold,
          totalRoyaltyEarned: book.total_royalty_earned,
          royaltyPaid: book.royalty_paid,
          royaltyPending: book.royalty_pending,
          lastRoyaltyPayoutDate: book.last_royalty_payout_date,
          printPartner: book.print_partner,
          availableOn: book.available_on,
        },
        { upsert: true, new: true },
      );
      bookCount += 1;
    }
  }

  console.log(`Seeded ${authors.length} authors and ${bookCount} books.`);
}

async function run() {
  try {
    await seed();
  } catch (error) {
    console.error('Seed failed', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

run();
