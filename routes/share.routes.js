import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { shareItem, createShareLink } from '../controllers/share.controller.js';
const router = Router();
router.post('/', authMiddleware, shareItem);
router.post('/link', authMiddleware, createShareLink);
export default router;
