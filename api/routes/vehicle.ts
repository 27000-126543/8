import { Router } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import * as controller from '../controllers/vehicle';

const router = Router();

router.get('/', authMiddleware, roleMiddleware(['admin', 'manager']), controller.getVehicles);
router.post('/entry', authMiddleware, roleMiddleware(['admin', 'manager']), controller.vehicleEntry);
router.get('/:id/recommend-parking', authMiddleware, roleMiddleware(['admin', 'manager']), controller.recommendParking);
router.get('/parking/zones', authMiddleware, controller.getParkingZones);
router.get('/parking/spots', authMiddleware, controller.getParkingSpots);
router.post('/parking/spots/:id/lock', authMiddleware, roleMiddleware(['admin', 'manager']), controller.lockParkingSpot);
router.post('/parking/spots/:id/unlock', authMiddleware, roleMiddleware(['admin', 'manager']), controller.unlockParkingSpot);
router.post('/parking/spots/:id/confirm', authMiddleware, roleMiddleware(['admin', 'manager']), controller.confirmParkingSpot);

export default router;
