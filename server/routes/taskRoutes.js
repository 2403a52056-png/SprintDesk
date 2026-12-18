import express from 'express';
import {
  createTask,
  deleteTask,
  getTaskById,
  getTasks,
  updateTask,
  updateTaskStatus,
} from '../controllers/taskController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = express.Router();

router.use(protect);

router.route('/').get(getTasks).post(authorize('Admin'), createTask);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(getTaskById)
  .put(authorize('Admin'), updateTask)
  .delete(authorize('Admin'), deleteTask);

router.patch('/:id/status', validateObjectId('id'), updateTaskStatus);

export default router;
