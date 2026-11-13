import mongoose from 'mongoose';
import Book from '../models/Book.js';

export async function getMyBooks(req, res) {
  try {
    const books = await Book.find({ author: req.user.author }).sort({ title: 1 });

    return res.json({
      success: true,
      data: { books },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Failed to load books',
    });
  }
}

export async function getMyBookById(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: 'Book not found',
      });
    }

    const book = await Book.findOne({
      _id: req.params.id,
      author: req.user.author,
    });

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found',
      });
    }

    return res.json({
      success: true,
      data: { book },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Failed to load book',
    });
  }
}
