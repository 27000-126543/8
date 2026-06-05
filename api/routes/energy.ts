import { Router } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import * as controller from '../controllers/energy';

const router = Router();

router.get('/chargers', authMiddleware, controller.getChargers);
router.get('/fuel-prices', authMiddleware, controller.getFuelPrices);
router.post('/reserve', authMiddleware, controller.reserve);
router.post('/chargers/:id/start', authMiddleware, controller.startCharging);
router.post('/chargers/:id/stop', authMiddleware, controller.stopCharging);

export default router;
