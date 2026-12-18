import express from 'express';
import { getDashboardStats, seedSampleWorkspace } from '../controllers/dashboardController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/stats', getDashboardStats);
router.post('/seed', authorize('Admin'), seedSampleWorkspace);

export default router;
