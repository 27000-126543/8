import { Router } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import * as controller from '../controllers/catering';

const router = Router();

router.get('/menu', authMiddleware, controller.getMenu);
router.post('/orders', authMiddleware, controller.createOrder);
router.get('/orders', authMiddleware, controller.getOrders);
router.post('/orders/:id/pickup', authMiddleware, controller.pickupOrder);
router.post('/orders/:id/cancel', authMiddleware, controller.cancelOrder);
router.get('/sales-statistics', authMiddleware, roleMiddleware(['admin', 'manager', 'merchant']), controller.getSalesStatistics);

export default router;
