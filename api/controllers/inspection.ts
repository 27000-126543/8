import { Response } from 'express';
import { AuthRequest, success, error } from '../middleware/auth';
import { db } from '../data/database';
import type { WorkOrder, Priority } from '../../shared/types';

export const getInspectionTasks = (req: AuthRequest, res: Response) => {
  const { status, inspectorId, date, page = 1, pageSize = 20 } = req.query;
  
  let tasks = [...db.inspectionTasks];
  
  if (status) {
    tasks = tasks.filter(t => t.status === status);
  }
  
  if (inspectorId) {
    tasks = tasks.filter(t => t.inspectorId === Number(inspectorId));
  } else if (req.user?.role === 'inspector') {
    tasks = tasks.filter(t => t.inspectorId === req.user?.id);
  }
  
  if (date) {
    tasks = tasks.filter(t => t.scheduledDate === String(date));
  }
  
  const tasksWithDetails = tasks.map(task => {
    const device = db.devices.find(d => d.id === task.deviceId);
    const inspector = task.inspectorId ? db.users.find(u => Number(u.id) === task.inspectorId) : undefined;
    
    return {
      ...task,
      deviceName: device?.name,
      deviceType: device?.type,
      location: device?.location,
      inspectorName: inspector?.name,
    };
  });
  
  tasksWithDetails.sort((a, b) => {
    const dateA = new Date(a.scheduledDate);
    const dateB = new Date(b.scheduledDate);
    return dateA.getTime() - dateB.getTime();
  });
  
  const total = tasksWithDetails.length;
  const start = (Number(page) - 1) * Number(pageSize);
  const list = tasksWithDetails.slice(start, start + Number(pageSize));
  
  return success(res, {
    list,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
  });
};

export const checkinTask = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { inspectorId, deviceCode, location } = req.body;
  
  const task = db.inspectionTasks.find(t => t.id === Number(id));
  if (!task) {
    return error(res, '巡检任务不存在', 404);
  }
  
  if (task.status !== 'pending') {
    return error(res, '任务状态不允许签到');
  }
  
  const device = db.devices.find(d => d.id === task.deviceId);
  if (device && device.qrCode !== deviceCode) {
    return error(res, '设备二维码不匹配');
  }
  
  task.status = 'in_progress';
  task.inspectorId = Number(inspectorId);
  task.checkinTime = db.now();
  task.checkinLocation = location;
  
  const inspector = db.users.find(u => Number(u.id) === Number(inspectorId));
  
  return success(res, {
    task: {
      ...task,
      deviceName: device?.name,
      deviceType: device?.type,
      location: device?.location,
      inspectorName: inspector?.name,
    },
  }, '签到成功');
};

export const reportAbnormality = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { inspectorId, description, severity } = req.body;
  
  const task = db.inspectionTasks.find(t => t.id === Number(id));
  if (!task) {
    return error(res, '巡检任务不存在', 404);
  }
  
  if (task.status !== 'in_progress') {
    return error(res, '任务状态不允许上报异常');
  }
  
  task.hasAbnormality = true;
  task.abnormalityDescription = description;
  task.status = 'abnormal';
  task.completedAt = db.now();
  
  const device = db.devices.find(d => d.id === task.deviceId);
  device!.status = 'fault';
  device!.lastCheckDate = new Date().toISOString().split('T')[0];
  
  const priorityMap: Record<string, Priority> = {
    low: 'low',
    medium: 'normal',
    high: 'high',
  };
  
  const workOrder: WorkOrder = {
    id: db.workOrders.length + 1,
    orderNo: db.generateWorkOrderNo(),
    type: 'repair',
    source: 'inspection',
    sourceId: task.id,
    priority: priorityMap[severity] || 'normal',
    title: `${device?.name || '设备'} 维修工单`,
    description: description,
    status: 'pending',
    createdAt: db.now(),
    deadline: new Date(Date.now() + db.systemConfig.workOrderTimeout * 1000).toISOString(),
  };
  
  db.workOrders.push(workOrder);
  
  const inspector = db.users.find(u => Number(u.id) === Number(inspectorId));
  
  return success(res, {
    task: {
      ...task,
      deviceName: device?.name,
      deviceType: device?.type,
      location: device?.location,
      inspectorName: inspector?.name,
    },
    workOrder,
  }, '异常已上报，维修工单已生成');
};

export const getWorkOrders = (req: AuthRequest, res: Response) => {
  const { status, priority, page = 1, pageSize = 20 } = req.query;
  
  let orders = [...db.workOrders];
  
  if (status) {
    orders = orders.filter(o => o.status === status);
  }
  
  if (priority) {
    orders = orders.filter(o => o.priority === priority);
  }
  
  if (req.user?.role === 'inspector') {
    orders = orders.filter(o => o.handlerId === req.user?.id || o.status === 'pending');
  } else if (req.user?.role === 'manager') {
    orders = orders.filter(o => o.managerId === req.user?.id || o.status === 'escalated');
  }
  
  const ordersWithDetails = orders.map(order => {
    const handler = order.handlerId ? db.users.find(u => Number(u.id) === order.handlerId) : undefined;
    const remainingHours = order.deadline 
      ? Math.max(0, Math.round((new Date(order.deadline).getTime() - Date.now()) / 3600000))
      : undefined;
    
    return {
      ...order,
      handlerName: handler?.name,
      remainingHours,
    };
  });
  
  ordersWithDetails.sort((a, b) => {
    const priorityOrder = { urgent: 0, high: 1, normal: 2, low: 3 };
    return (priorityOrder[a.priority] || 0) - (priorityOrder[b.priority] || 0);
  });
  
  const total = ordersWithDetails.length;
  const start = (Number(page) - 1) * Number(pageSize);
  const list = ordersWithDetails.slice(start, start + Number(pageSize));
  
  return success(res, {
    list,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
  });
};

export const processWorkOrder = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { handlerId, action, remark } = req.body;
  
  const order = db.workOrders.find(o => o.id === Number(id));
  if (!order) {
    return error(res, '工单不存在', 404);
  }
  
  if (action === 'accept') {
    if (order.status !== 'pending') {
      return error(res, '工单状态不允许接单');
    }
    order.handlerId = Number(handlerId);
    order.status = 'accepted';
    order.acceptedAt = db.now();
  } else if (action === 'complete') {
    if (order.status !== 'accepted' && order.status !== 'processing') {
      return error(res, '工单状态不允许完成');
    }
    order.status = 'completed';
    order.completedAt = db.now();
    order.closeRemark = remark;
    
    if (order.type === 'repair' && order.source === 'inspection') {
      const task = db.inspectionTasks.find(t => t.id === order.sourceId);
      if (task) {
        const device = db.devices.find(d => d.id === task.deviceId);
        if (device) {
          device.status = 'normal';
        }
      }
    }
  } else if (action === 'escalate') {
    if (order.status === 'completed' || order.status === 'closed' || order.status === 'escalated') {
      return error(res, '工单状态不允许升级');
    }
    order.status = 'escalated';
    order.escalatedAt = db.now();
    order.escalateReason = remark || '手动升级';
    order.managerId = 2;
  } else {
    return error(res, '无效的操作');
  }
  
  const handler = order.handlerId ? db.users.find(u => Number(u.id) === order.handlerId) : undefined;
  const remainingHours = order.deadline 
    ? Math.max(0, Math.round((new Date(order.deadline).getTime() - Date.now()) / 3600000))
    : undefined;
  
  return success(res, {
    workOrder: {
      ...order,
      handlerName: handler?.name,
      remainingHours,
    },
  }, '工单处理成功');
};

export const escalateWorkOrder = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { reason } = req.body;
  
  const order = db.workOrders.find(o => o.id === Number(id));
  if (!order) {
    return error(res, '工单不存在', 404);
  }
  
  if (order.status === 'completed' || order.status === 'closed' || order.status === 'escalated') {
    return error(res, '工单已处理或已升级');
  }
  
  order.status = 'escalated';
  order.escalatedAt = db.now();
  order.escalateReason = reason || '超时未处理，自动升级';
  order.managerId = 2;
  
  const manager = db.users.find(u => Number(u.id) === 2);
  
  return success(res, {
    workOrder: order,
    notifiedManagerId: 2,
  }, `工单已升级至区域经理：${manager?.name}`);
};

export const getDevices = (req: AuthRequest, res: Response) => {
  const { status, type, page = 1, pageSize = 50 } = req.query;
  
  let devices = [...db.devices];
  
  if (status) {
    devices = devices.filter(d => d.status === status);
  }
  
  if (type) {
    devices = devices.filter(d => d.type === type);
  }
  
  const total = devices.length;
  const start = (Number(page) - 1) * Number(pageSize);
  const list = devices.slice(start, start + Number(pageSize));
  
  return success(res, {
    list,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
  });
};
