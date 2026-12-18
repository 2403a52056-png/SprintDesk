import express from 'express';
import {
  createComment,
  deleteComment,
  getComments,
} from '../controllers/commentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = express.Router();

router.use(protect);

router.route('/').get(getComments).post(createComment);
router.delete('/:id', validateObjectId('id'), deleteComment);

export default router;
