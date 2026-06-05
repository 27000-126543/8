import { Router } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import * as controller from '../controllers/inspection';

const router = Router();

router.get('/tasks', authMiddleware, roleMiddleware(['admin', 'manager', 'inspector']), controller.getInspectionTasks);
router.post('/tasks/:id/checkin', authMiddleware, roleMiddleware(['admin', 'manager', 'inspector']), controller.checkinTask);
router.post('/tasks/:id/report', authMiddleware, roleMiddleware(['admin', 'manager', 'inspector']), controller.reportAbnormality);
router.get('/work-orders', authMiddleware, roleMiddleware(['admin', 'manager', 'inspector']), controller.getWorkOrders);
router.post('/work-orders/:id/process', authMiddleware, roleMiddleware(['admin', 'manager', 'inspector']), controller.processWorkOrder);
router.post('/work-orders/:id/escalate', authMiddleware, roleMiddleware(['admin', 'manager']), controller.escalateWorkOrder);
router.get('/devices', authMiddleware, roleMiddleware(['admin', 'manager', 'inspector']), controller.getDevices);

export default router;
