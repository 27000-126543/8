import cron from 'node-cron';
import { db } from '../data/database';

let tasks: Array<() => void> = [];

const checkParkingTimeouts = () => {
  const now = new Date();
  db.parkingSpots.forEach(spot => {
    if (spot.status === 'locked' && spot.lockedExpireAt) {
      const expireTime = new Date(spot.lockedExpireAt);
      if (now >= expireTime) {
        spot.status = 'available';
        spot.lockedBy = undefined;
        spot.lockedAt = undefined;
        spot.lockedExpireAt = undefined;
        console.log(`车位 ${spot.spotNumber} 锁定超时，已自动释放`);
      }
    }
  });
};

const checkOrderTimeouts = () => {
  const now = new Date();
  db.orders.forEach(order => {
    if (order.status === 'ready' && order.pickupDeadline) {
      const deadline = new Date(order.pickupDeadline);
      if (now >= deadline) {
        order.status = 'expired';
        order.cancelReason = '取餐超时，订单自动取消';
        console.log(`订单 ${order.orderNo} 取餐超时，已自动取消`);
      }
    }
  });
};

const checkWorkOrderTimeouts = () => {
  const now = new Date();
  db.workOrders.forEach(order => {
    if (order.status !== 'completed' && order.status !== 'closed' && order.status !== 'escalated' && order.deadline) {
      const deadline = new Date(order.deadline);
      if (now >= deadline) {
        order.status = 'escalated';
        order.escalatedAt = now.toISOString();
        order.escalateReason = '处理超时，自动升级至区域经理';
        order.managerId = 2;
        console.log(`工单 ${order.orderNo} 处理超时，已自动升级至区域经理`);
      }
    }
  });
};

const checkRestroomCleaning = () => {
  const now = new Date();
  const threshold = db.systemConfig.restroomUsageThreshold;
  const interval = db.systemConfig.restroomCleaningInterval;

  db.restrooms.forEach(restroom => {
    const recentUsage = db.usageRecords.filter(r => {
      if (r.restroomId !== restroom.id) return false;
      const time = new Date(r.startTime);
      return now.getTime() - time.getTime() < interval * 1000;
    }).length;

    if (recentUsage >= threshold) {
      const existingOrder = db.workOrders.find(wo => 
        wo.type === 'cleaning' && 
        wo.sourceId === restroom.id && 
        wo.status !== 'completed' && 
        wo.status !== 'closed'
      );

      if (!existingOrder) {
        db.workOrders.push({
          id: db.workOrders.length + 1,
          orderNo: db.generateWorkOrderNo(),
          type: 'cleaning',
          source: 'automatic',
          sourceId: restroom.id,
          priority: 'normal',
          title: `${restroom.name} 保洁工单`,
          description: `使用频次达到阈值（${recentUsage}次/${threshold}次），请安排保洁`,
          status: 'pending',
          createdAt: now.toISOString(),
          deadline: new Date(now.getTime() + 3600000).toISOString(),
        });
        console.log(`${restroom.name} 使用频次达阈值，已自动生成保洁工单`);
      }
    }
  });
};

const updateChargerPower = () => {
  db.chargers.forEach(charger => {
    if (charger.status === 'charging') {
      charger.currentPower = Math.max(10, Math.min(charger.powerKw, charger.currentPower + (Math.random() - 0.5) * 10));
    } else if (charger.status === 'available') {
      charger.currentPower = 0;
    }
  });
};

const updateStallStatus = () => {
  db.stalls.forEach(stall => {
    if (stall.status === 'occupied' && stall.occupiedSince) {
      const duration = Date.now() - new Date(stall.occupiedSince).getTime();
      if (duration > 600000 && Math.random() > 0.7) {
        stall.status = 'available';
        stall.occupiedSince = undefined;
      }
    } else if (stall.status === 'available' && Math.random() > 0.95) {
      stall.status = 'occupied';
      stall.occupiedSince = new Date().toISOString();
    }
  });
};

export const initScheduler = () => {
  tasks.push(checkParkingTimeouts);
  tasks.push(checkOrderTimeouts);
  tasks.push(checkWorkOrderTimeouts);
  tasks.push(checkRestroomCleaning);
  tasks.push(updateChargerPower);
  tasks.push(updateStallStatus);

  cron.schedule('* * * * *', () => {
    checkParkingTimeouts();
    checkOrderTimeouts();
    checkWorkOrderTimeouts();
    updateChargerPower();
    updateStallStatus();
  });

  cron.schedule('*/5 * * * *', () => {
    checkRestroomCleaning();
  });

  console.log('定时任务调度器已启动');
};

export const runAllTasks = () => {
  tasks.forEach(task => task());
};

export const stopScheduler = () => {
  cron.getTasks().forEach(task => task.stop());
  console.log('定时任务调度器已停止');
};
