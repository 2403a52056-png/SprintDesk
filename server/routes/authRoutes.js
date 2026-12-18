import express from 'express';
import {
  bootstrapDemoWorkspace,
  getBootstrapStatus,
  getMe,
  login,
  logout,
  register,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/bootstrap-status', getBootstrapStatus);
router.post('/bootstrap-demo', bootstrapDemoWorkspace);
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

export default router;
