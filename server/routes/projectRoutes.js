import express from 'express';
import {
  createProject,
  deleteProject,
  getProjectById,
  getProjects,
  updateProject,
} from '../controllers/projectController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = express.Router();

router.use(protect);

router.route('/').get(getProjects).post(authorize('Admin'), createProject);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(getProjectById)
  .put(authorize('Admin'), updateProject)
  .delete(authorize('Admin'), deleteProject);

export default router;
