import { Response } from 'express';
import { AuthRequest, success, error } from '../middleware/auth';
import { db } from '../data/database';
import type { UsageStat } from '../../shared/types';

export const getRestroomStatus = (req: AuthRequest, res: Response) => {
  const { restroomId } = req.query;
  
  let restrooms = [...db.restrooms];
  
  if (restroomId) {
    restrooms = restrooms.filter(r => r.id === Number(restroomId));
  }
  
  const restroomsWithStatus = restrooms.map(restroom => {
    const stalls = db.stalls.filter(s => s.restroomId === restroom.id);
    const availableStalls = stalls.filter(s => s.status === 'available').length;
    const occupiedStalls = stalls.filter(s => s.status === 'occupied').length;
    const queueLength = Math.max(0, occupiedStalls - availableStalls + Math.floor(Math.random() * 3));
    
    return {
      ...restroom,
      availableStalls,
      totalStalls: stalls.length,
      queueLength,
      waitTime: queueLength * 2,
    };
  });
  
  const queueStatus = restroomsWithStatus.map(r => ({
    restroomId: r.id,
    restroom: r.name,
    queueLength: r.queueLength,
    waitTime: r.waitTime,
  }));
  
  return success(res, { restrooms: restroomsWithStatus, queueStatus });
};

export const getStalls = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  
  const restroom = db.restrooms.find(r => r.id === Number(id));
  if (!restroom) {
    return error(res, '卫生间不存在', 404);
  }
  
  const stalls = db.stalls.filter(s => s.restroomId === Number(id));
  const availableCount = stalls.filter(s => s.status === 'available').length;
  
  return success(res, { stalls, availableCount, restroom });
};

export const triggerCleaning = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { triggerType = 'manual', reason } = req.body;
  
  const restroom = db.restrooms.find(r => r.id === Number(id));
  if (!restroom) {
    return error(res, '卫生间不存在', 404);
  }
  
  const existingOrder = db.workOrders.find(wo => 
    wo.type === 'cleaning' && 
    wo.sourceId === Number(id) && 
    wo.status !== 'completed' && 
    wo.status !== 'closed'
  );
  
  if (existingOrder) {
    return error(res, '该卫生间已有未完成的保洁工单');
  }
  
  const workOrder = {
    id: db.workOrders.length + 1,
    orderNo: db.generateWorkOrderNo(),
    type: 'cleaning' as const,
    source: triggerType as 'automatic' | 'manual' | 'inspection',
    sourceId: Number(id),
    priority: 'normal' as const,
    title: `${restroom.name} 保洁工单`,
    description: reason || `${restroom.name} 需要保洁`,
    status: 'pending' as const,
    createdAt: db.now(),
    deadline: new Date(Date.now() + 3600000).toISOString(),
  };
  
  db.workOrders.push(workOrder);
  
  return success(res, { workOrder }, '保洁工单已生成');
};

export const completeCleaning = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { cleanerId, remark } = req.body;
  
  const workOrder = db.workOrders.find(wo => wo.id === Number(id) && wo.type === 'cleaning');
  if (!workOrder) {
    return error(res, '保洁工单不存在', 404);
  }
  
  if (workOrder.status === 'completed' || workOrder.status === 'closed') {
    return error(res, '该工单已完成');
  }
  
  workOrder.handlerId = cleanerId;
  workOrder.status = 'completed';
  workOrder.completedAt = db.now();
  workOrder.closeRemark = remark;
  
  const cleaner = db.users.find(u => Number(u.id) === Number(cleanerId));
  workOrder.handlerName = cleaner?.name;
  
  return success(res, { workOrder }, '保洁已完成');
};

export const getUsageStatistics = (req: AuthRequest, res: Response) => {
  const { dateRange } = req.query;
  
  const statistics: UsageStat[] = db.restrooms.map(restroom => {
    const records = db.usageRecords.filter(r => r.restroomId === restroom.id);
    const totalDuration = records.reduce((sum, r) => {
      if (r.endTime) {
        return sum + (new Date(r.endTime).getTime() - new Date(r.startTime).getTime());
      }
      return sum;
    }, 0);
    
    return {
      date: new Date().toISOString().split('T')[0],
      restroomId: restroom.id,
      usageCount: records.length,
      avgDuration: records.length > 0 ? Math.round(totalDuration / records.length / 1000) : 0,
    };
  });
  
  return success(res, { statistics });
};
