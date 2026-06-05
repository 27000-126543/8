import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import * as controller from '../controllers/auth';

const router = Router();

router.post('/login', controller.login);
router.get('/me', authMiddleware, controller.getCurrentUser);
router.get('/roles', authMiddleware, controller.getRoles);

export default router;
