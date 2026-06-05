import { Response } from 'express';
import { AuthRequest, success, error } from '../middleware/auth';
import { db } from '../data/database';
import type { VehicleEntry, VehicleType, ParkingZone } from '../../shared/types';

export const getVehicles = (req: AuthRequest, res: Response) => {
  const { page = 1, pageSize = 20, plateNumber, vehicleType } = req.query;
  
  let vehicles = [...db.vehicleEntries];
  
  if (plateNumber) {
    vehicles = vehicles.filter(v => v.plateNumber.includes(String(plateNumber)));
  }
  
  if (vehicleType) {
    vehicles = vehicles.filter(v => v.vehicleType === vehicleType);
  }
  
  vehicles.sort((a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime());
  
  const total = vehicles.length;
  const start = (Number(page) - 1) * Number(pageSize);
  const list = vehicles.slice(start, start + Number(pageSize));
  
  return success(res, { list, total, page: Number(page), pageSize: Number(pageSize) });
};

export const vehicleEntry = (req: AuthRequest, res: Response) => {
  const { plateNumber, vehicleType, imageUrl } = req.body;
  
  if (!plateNumber || !vehicleType) {
    return error(res, '车牌号和车型不能为空');
  }
  
  const recommendedZone = recommendParkingZone(vehicleType);
  
  const vehicle: VehicleEntry = {
    id: db.vehicleEntries.length + 1,
    plateNumber,
    vehicleType,
    serviceAreaId: 1,
    entryTime: db.now(),
    recommendedZoneId: recommendedZone?.id,
    imageUrl,
  };
  
  db.vehicleEntries.unshift(vehicle);
  
  return success(res, {
    vehicle,
    recommendedZone,
  }, '车辆入场识别成功');
};

export const recommendParking = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const vehicle = db.vehicleEntries.find(v => v.id === Number(id));
  
  if (!vehicle) {
    return error(res, '车辆记录不存在', 404);
  }
  
  const zones = getParkingZonesWithAvailability();
  const bestZone = recommendParkingZone(vehicle.vehicleType);
  
  return success(res, { zones, bestZone });
};

const getParkingZonesWithAvailability = (): (ParkingZone & { availableSpots: number })[] => {
  return db.parkingZones.map(zone => {
    const availableSpots = db.parkingSpots.filter(
      s => s.zoneId === zone.id && s.status === 'available'
    ).length;
    return { ...zone, availableSpots };
  });
};

const recommendParkingZone = (vehicleType: VehicleType): (ParkingZone & { availableSpots: number }) | null => {
  const zones = getParkingZonesWithAvailability();
  
  let suitableZones = zones.filter(z => 
    z.vehicleType === vehicleType || z.vehicleType === 'all'
  );
  
  if (suitableZones.length === 0) {
    suitableZones = zones;
  }
  
  suitableZones.sort((a, b) => b.availableSpots - a.availableSpots);
  
  return suitableZones[0] || null;
};

export const getParkingZones = (_req: AuthRequest, res: Response) => {
  const zones = getParkingZonesWithAvailability();
  return success(res, { zones });
};

export const getParkingSpots = (req: AuthRequest, res: Response) => {
  const { zone, status } = req.query;
  
  let spots = [...db.parkingSpots];
  
  if (zone) {
    const zoneObj = db.parkingZones.find(z => z.name.includes(String(zone)) || z.id === Number(zone));
    if (zoneObj) {
      spots = spots.filter(s => s.zoneId === zoneObj.id);
    }
  }
  
  if (status) {
    spots = spots.filter(s => s.status === status);
  }
  
  const spotsWithZoneName = spots.map(spot => ({
    ...spot,
    zoneName: db.parkingZones.find(z => z.id === spot.zoneId)?.name,
  }));
  
  const zones = getParkingZonesWithAvailability();
  
  return success(res, { spots: spotsWithZoneName, zones });
};

export const lockParkingSpot = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { vehicleId, duration } = req.body;
  
  const spot = db.parkingSpots.find(s => s.id === Number(id));
  if (!spot) {
    return error(res, '车位不存在', 404);
  }
  
  if (spot.status !== 'available') {
    return error(res, '车位不可用');
  }
  
  const lockDuration = duration || db.systemConfig.parkingLockDuration;
  const now = new Date();
  const expireAt = new Date(now.getTime() + lockDuration * 1000);
  
  spot.status = 'locked';
  spot.lockedBy = String(vehicleId);
  spot.lockedAt = now.toISOString();
  spot.lockedExpireAt = expireAt.toISOString();
  
  return success(res, {
    spot,
    expireAt: expireAt.getTime(),
  }, '车位锁定成功');
};

export const unlockParkingSpot = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { vehicleId } = req.body;
  
  const spot = db.parkingSpots.find(s => s.id === Number(id));
  if (!spot) {
    return error(res, '车位不存在', 404);
  }
  
  if (spot.status !== 'locked' || spot.lockedBy !== String(vehicleId)) {
    return error(res, '无法解锁此车位');
  }
  
  spot.status = 'available';
  spot.lockedBy = undefined;
  spot.lockedAt = undefined;
  spot.lockedExpireAt = undefined;
  
  return success(res, { spot }, '车位已解锁');
};

export const confirmParkingSpot = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { vehicleId } = req.body;
  
  const spot = db.parkingSpots.find(s => s.id === Number(id));
  if (!spot) {
    return error(res, '车位不存在', 404);
  }
  
  if (spot.status !== 'locked' || spot.lockedBy !== String(vehicleId)) {
    return error(res, '无法确认此车位');
  }
  
  const now = new Date();
  spot.status = 'occupied';
  spot.occupiedBy = String(vehicleId);
  spot.occupiedAt = now.toISOString();
  spot.lockedBy = undefined;
  spot.lockedAt = undefined;
  spot.lockedExpireAt = undefined;
  
  return success(res, {
    spot,
    startTime: now.getTime(),
  }, '车辆到位确认成功');
};
