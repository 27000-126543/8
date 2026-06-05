import { Router } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import * as controller from '../controllers/permissions';

const router = Router();

router.get('/users', authMiddleware, roleMiddleware(['admin']), controller.getUsers);
router.post('/users', authMiddleware, roleMiddleware(['admin']), controller.createUser);
router.put('/users/:id', authMiddleware, roleMiddleware(['admin']), controller.updateUser);
router.get('/config', authMiddleware, roleMiddleware(['admin']), controller.getSystemConfig);
router.put('/config', authMiddleware, roleMiddleware(['admin']), controller.updateSystemConfig);

export default router;
