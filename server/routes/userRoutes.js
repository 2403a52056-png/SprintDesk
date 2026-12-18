import express from 'express';
import {
  createUser,
  deleteUser,
  getUsers,
  updateUserRole,
} from '../controllers/userController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = express.Router();

router.use(protect);

router.get('/', getUsers);
router.post('/', authorize('Admin'), createUser);
router.patch('/:id/role', authorize('Admin'), validateObjectId('id'), updateUserRole);
router.delete('/:id', authorize('Admin'), validateObjectId('id'), deleteUser);

export default router;
