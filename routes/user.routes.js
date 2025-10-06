import { Router } from 'express';
import { me, updateProfile } from '../controllers/user.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
const router = Router();
router.get('/me', authMiddleware, me);
router.put('/me', authMiddleware, updateProfile);
export default router;
