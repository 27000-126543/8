import { Router } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import * as controller from '../controllers/restroom';

const router = Router();

router.get('/status', authMiddleware, controller.getRestroomStatus);
router.get('/:id/stalls', authMiddleware, controller.getStalls);
router.post('/:id/cleaning', authMiddleware, roleMiddleware(['admin', 'manager', 'inspector']), controller.triggerCleaning);
router.post('/cleaning/:id/complete', authMiddleware, roleMiddleware(['admin', 'manager', 'inspector']), controller.completeCleaning);
router.get('/usage-statistics', authMiddleware, roleMiddleware(['admin', 'manager']), controller.getUsageStatistics);

export default router;
