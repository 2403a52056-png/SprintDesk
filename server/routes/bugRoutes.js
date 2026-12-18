import express from 'express';
import {
  createBug,
  deleteBug,
  getBugById,
  getBugs,
  updateBug,
} from '../controllers/bugController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = express.Router();

router.use(protect);

router.route('/').get(getBugs).post(createBug);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(getBugById)
  .put(updateBug)
  .patch(updateBug)
  .delete(authorize('Admin'), deleteBug);

export default router;
