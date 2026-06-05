import { Router } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import * as controller from '../controllers/analytics';

const router = Router();

router.get('/dashboard-realtime', authMiddleware, controller.getDashboardRealtime);
router.get('/operation', authMiddleware, roleMiddleware(['admin', 'manager']), controller.getOperationData);
router.post('/monthly-report', authMiddleware, roleMiddleware(['admin', 'manager']), controller.generateMonthlyReport);
router.post('/export', authMiddleware, roleMiddleware(['admin', 'manager']), controller.exportData);

export default router;
