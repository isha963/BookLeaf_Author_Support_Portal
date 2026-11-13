import { Router } from 'express';
import { getMyBookById, getMyBooks } from '../controllers/book.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';

const router = Router();

router.use(authenticate, authorize('author'));
router.get('/my-books', getMyBooks);
router.get('/:id', getMyBookById);

export default router;
