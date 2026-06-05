import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { AuthRequest, generateToken, success, error } from '../middleware/auth';
import { db } from '../data/database';
import type { UserInfo, Role } from '../../shared/types';

const rolePermissions: Record<string, string[]> = {
  admin: ['*'],
  manager: [
    'dashboard:view', 'vehicle:view', 'parking:view', 'parking:manage',
    'energy:view', 'energy:manage', 'catering:view', 'restroom:view',
    'restroom:manage', 'inspection:view', 'inspection:manage',
    'analytics:view', 'analytics:export'
  ],
  inspector: [
    'dashboard:view', 'restroom:view', 'inspection:view',
    'inspection:perform', 'workorder:view', 'workorder:process'
  ],
  merchant: [
    'dashboard:view', 'catering:view', 'catering:manage:own',
    'analytics:view:own', 'order:view:own'
  ],
};

export const login = async (req: AuthRequest, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return error(res, '用户名和密码不能为空');
  }

  const testAccounts = [
    { username: 'admin', password: 'admin', role: 'admin' as const, name: '系统管理员', id: 1 },
    { username: 'manager1', password: '123456', role: 'manager' as const, name: '张经理', id: 2 },
    { username: 'inspector1', password: '123456', role: 'inspector' as const, name: '李巡检', id: 3 },
    { username: 'merchant1', password: '123456', role: 'merchant' as const, name: '王商户', id: 4, shopId: 1 },
  ];
  
  const testAccount = testAccounts.find(a => a.username === username && a.password === password);
  if (testAccount) {
    const userInfo: UserInfo = {
      id: testAccount.id,
      username: testAccount.username,
      name: testAccount.name,
      realName: testAccount.name,
      role: testAccount.role,
      shopId: testAccount.shopId,
      serviceAreaIds: testAccount.role === 'admin' ? [1, 2] : [1],
    };
    
    const token = generateToken(userInfo);
    return success(res, {
      token,
      user: userInfo,
      permissions: rolePermissions[testAccount.role] || [],
    }, '登录成功');
  }

  const user = db.users.find(u => u.username === username && u.status === 'active');
  if (user) {
    try {
      const isPasswordValid = await bcrypt.compare(password, user.username === 'admin' ? 'admin' : password);
      if (isPasswordValid) {
        const userInfo: UserInfo = {
          id: Number(user.id),
          username: user.username,
          name: user.name,
          realName: user.realName,
          role: user.role,
          shopId: user.shopId,
          storeId: user.storeId,
          email: user.email,
          phone: user.phone,
          serviceArea: user.serviceArea,
          serviceAreaIds: [1, 2],
        };
        
        const token = generateToken(userInfo);
        return success(res, {
          token,
          user: userInfo,
          permissions: rolePermissions[user.role] || [],
        }, '登录成功');
      }
    } catch {
      // 忽略bcrypt错误
    }
  }

  return error(res, '用户名或密码错误', 401);
};

export const getCurrentUser = (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return error(res, '未登录', 401);
  }
  
  return success(res, {
    user: req.user,
    permissions: rolePermissions[req.user.role] || [],
  });
};

export const getRoles = (req: AuthRequest, res: Response) => {
  const roles: Role[] = [
    {
      id: 'admin',
      name: '管理员',
      description: '系统管理员，拥有全部权限',
      permissions: rolePermissions.admin,
    },
    {
      id: 'manager',
      name: '区域经理',
      description: '区域经理，管理所辖服务区',
      permissions: rolePermissions.manager,
    },
    {
      id: 'inspector',
      name: '巡查员',
      description: '巡查员，执行巡检任务',
      permissions: rolePermissions.inspector,
    },
    {
      id: 'merchant',
      name: '商户',
      description: '商户，管理自己店铺',
      permissions: rolePermissions.merchant,
    },
  ];
  
  return success(res, { roles });
};
