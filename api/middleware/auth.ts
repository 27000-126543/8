import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { UserInfo, UserRole } from '../../shared/types';

const JWT_SECRET = process.env.JWT_SECRET || 'expressway-service-area-secret-key';

export interface AuthRequest extends Request {
  user?: UserInfo;
}

export const generateToken = (user: UserInfo): string => {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '24h' });
};

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({
      code: 401,
      message: '未提供认证令牌',
      data: null,
      timestamp: Date.now(),
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as UserInfo;
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      code: 401,
      message: '认证令牌无效或已过期',
      data: null,
      timestamp: Date.now(),
    });
  }
};

export const roleMiddleware = (allowedRoles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        code: 401,
        message: '未认证',
        data: null,
        timestamp: Date.now(),
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        code: 403,
        message: '权限不足',
        data: null,
        timestamp: Date.now(),
      });
    }

    next();
  };
};

export const success = <T>(res: Response, data: T, message = '操作成功') => {
  return res.json({
    code: 200,
    message,
    data,
    timestamp: Date.now(),
  });
};

export const error = (res: Response, message: string, code = 400) => {
  return res.status(code).json({
    code,
    message,
    data: null,
    timestamp: Date.now(),
  });
};
