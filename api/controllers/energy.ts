import { Response } from 'express';
import { AuthRequest, success, error } from '../middleware/auth';
import { db } from '../data/database';
import type { ChargerStats, Reservation, ChargeSession } from '../../shared/types';

export const getChargers = (req: AuthRequest, res: Response) => {
  const { status, power } = req.query;
  
  let chargers = [...db.chargers];
  
  if (status) {
    chargers = chargers.filter(c => c.status === status);
  }
  
  if (power) {
    chargers = chargers.filter(c => c.powerType === power);
  }
  
  const statistics: ChargerStats = {
    total: db.chargers.length,
    available: db.chargers.filter(c => c.status === 'available').length,
    charging: db.chargers.filter(c => c.status === 'charging').length,
    reserved: db.chargers.filter(c => c.status === 'reserved').length,
    fault: db.chargers.filter(c => c.status === 'fault').length,
    utilizationRate: db.chargers.length > 0 
      ? Math.round(((db.chargers.filter(c => c.status === 'charging' || c.status === 'reserved').length) / db.chargers.length) * 100)
      : 0,
  };
  
  return success(res, { chargers, statistics });
};

export const getFuelPrices = (_req: AuthRequest, res: Response) => {
  const prices = db.fuelPrices.map(p => ({
    ...p,
    updateTime: db.now(),
  }));
  
  return success(res, {
    prices,
    updateTime: Date.now(),
  });
};

export const reserve = (req: AuthRequest, res: Response) => {
  const { type, resourceId, vehicleId, duration } = req.body;
  
  if (!type || !resourceId || !vehicleId) {
    return error(res, '预约类型、资源ID和车辆ID不能为空');
  }
  
  if (type === 'charge') {
    const charger = db.chargers.find(c => c.id === Number(resourceId));
    if (!charger) {
      return error(res, '充电桩不存在', 404);
    }
    if (charger.status !== 'available') {
      return error(res, '充电桩不可用');
    }
    charger.status = 'reserved';
  } else if (type === 'fuel') {
    const fuel = db.fuelPrices.find(f => f.id === Number(resourceId));
    if (!fuel) {
      return error(res, '油品不存在', 404);
    }
  }
  
  const reserveDuration = duration || db.systemConfig.parkingLockDuration;
  const now = new Date();
  const expireAt = new Date(now.getTime() + reserveDuration * 1000);
  
  const reservation: Reservation = {
    id: db.reservations.length + 1,
    type,
    resourceId: Number(resourceId),
    vehicleId: Number(vehicleId),
    userId: Number(req.user?.id),
    status: 'active',
    createdAt: now.toISOString(),
    expireAt: expireAt.toISOString(),
  };
  
  db.reservations.push(reservation);
  
  return success(res, {
    reservation,
    expireAt: expireAt.getTime(),
  }, '预约成功');
};

export const startCharging = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { vehicleId } = req.body;
  
  const charger = db.chargers.find(c => c.id === Number(id));
  if (!charger) {
    return error(res, '充电桩不存在', 404);
  }
  
  if (charger.status !== 'available' && charger.status !== 'reserved') {
    return error(res, '充电桩不可用');
  }
  
  const reservation = db.reservations.find(r => 
    r.type === 'charge' && 
    r.resourceId === Number(id) && 
    r.vehicleId === Number(vehicleId) &&
    r.status === 'active'
  );
  
  if (reservation) {
    reservation.status = 'completed';
  }
  
  const session: ChargeSession = {
    id: db.chargeSessions.length + 1,
    chargerId: Number(id),
    vehicleId: Number(vehicleId),
    startTime: db.now(),
    startKwh: Math.random() * 10,
    status: 'active',
  };
  
  db.chargeSessions.push(session);
  
  charger.status = 'charging';
  charger.currentPower = charger.powerKw * 0.8;
  charger.currentVehicle = String(vehicleId);
  
  return success(res, { session }, '开始充电');
};

export const stopCharging = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { sessionId } = req.body;
  
  const charger = db.chargers.find(c => c.id === Number(id));
  if (!charger) {
    return error(res, '充电桩不存在', 404);
  }
  
  const session = db.chargeSessions.find(s => s.id === Number(sessionId) && s.status === 'active');
  if (!session) {
    return error(res, '充电会话不存在或已结束');
  }
  
  const durationHours = (Date.now() - new Date(session.startTime).getTime()) / 3600000;
  const endKwh = session.startKwh + charger.powerKw * durationHours * 0.8;
  const totalKwh = endKwh - session.startKwh;
  const cost = totalKwh * 1.5;
  
  session.endTime = db.now();
  session.endKwh = endKwh;
  session.totalKwh = Number(totalKwh.toFixed(2));
  session.cost = Number(cost.toFixed(2));
  session.status = 'completed';
  
  charger.status = 'available';
  charger.currentPower = 0;
  charger.currentVehicle = undefined;
  
  return success(res, {
    session,
    cost: session.cost,
  }, '充电结束');
};
