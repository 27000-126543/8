import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { AuthRequest, success, error } from '../middleware/auth';
import { db } from '../data/database';
import { updateRefreshInterval } from '../services/WebSocketService';
import type { User, SystemConfig } from '../../shared/types';

export const getUsers = (req: AuthRequest, res: Response) => {
  const { role, serviceAreaId, page = 1, pageSize = 20 } = req.query;
  
  let users = [...db.users];
  
  if (role) {
    users = users.filter(u => u.role === role);
  }
  
  if (serviceAreaId) {
    users = users.filter(u => u.role !== 'admin');
  }
  
  const total = users.length;
  const start = (Number(page) - 1) * Number(pageSize);
  const list = users.slice(start, start + Number(pageSize));
  
  return success(res, {
    list,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
  });
};

export const createUser = async (req: AuthRequest, res: Response) => {
  const { username, password, name, realName, role, shopId, email, phone, serviceArea, storeId, status } = req.body;
  
  if (!username || !password || !name || !role) {
    return error(res, '用户名、密码、姓名和角色不能为空');
  }
  
  const existingUser = db.users.find(u => u.username === username);
  if (existingUser) {
    return error(res, '用户名已存在');
  }
  
  const passwordHash = await bcrypt.hash(password, 10);
  
  const user: User = {
    id: String(db.users.length + 1),
    username,
    name,
    realName: name,
    role,
    shopId,
    email,
    phone,
    serviceArea,
    storeId,
    status: 'active',
    createdAt: db.now(),
    updatedAt: db.now(),
  };
  
  db.users.push(user);
  
  return success(res, { user }, '用户创建成功');
};

export const updateUser = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, role, serviceAreaIds, status } = req.body;
  
  const user = db.users.find(u => Number(u.id) === Number(id));
  if (!user) {
    return error(res, '用户不存在', 404);
  }
  
  if (name) user.name = name;
  if (role) user.role = role;
  if (status) user.status = status as 'active' | 'inactive';
  user.updatedAt = db.now();
  
  return success(res, { user }, '用户更新成功');
};

export const getSystemConfig = (_req: AuthRequest, res: Response) => {
  const config: SystemConfig = { ...db.systemConfig };
  return success(res, { config });
};

export const updateSystemConfig = (req: AuthRequest, res: Response) => {
  const { config } = req.body;
  
  if (!config) {
    return error(res, '配置参数不能为空');
  }
  
  if (config.parkingLockDuration !== undefined) {
    db.systemConfig.parkingLockDuration = config.parkingLockDuration;
  }
  if (config.orderPickupTimeout !== undefined) {
    db.systemConfig.orderPickupTimeout = config.orderPickupTimeout;
  }
  if (config.workOrderTimeout !== undefined) {
    db.systemConfig.workOrderTimeout = config.workOrderTimeout;
  }
  if (config.restroomCleaningInterval !== undefined) {
    db.systemConfig.restroomCleaningInterval = config.restroomCleaningInterval;
  }
  if (config.restroomUsageThreshold !== undefined) {
    db.systemConfig.restroomUsageThreshold = config.restroomUsageThreshold;
  }
  if (config.dashboardRefreshInterval !== undefined) {
    db.systemConfig.dashboardRefreshInterval = config.dashboardRefreshInterval;
    updateRefreshInterval(config.dashboardRefreshInterval);
  }
  
  return success(res, { config: db.systemConfig }, '系统配置更新成功');
};
