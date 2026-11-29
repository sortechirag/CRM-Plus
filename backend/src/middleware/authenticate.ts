import { NextFunction, Request, Response } from 'express';
import { AuthUser } from '../types/index.js';
import { verifyAccessToken } from '../utils/token.js';
import { AppError } from './errorHandler.js';
import { Employee } from '../database/models/Employee.js';

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export async function authenticate(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required', 401);
  }

  const token = authHeader.slice(7);
  const payload = verifyAccessToken(token);

  const employee = await Employee.findById(payload.id).select('isActive role leadAccess email name');
  if (!employee || !employee.isActive) {
    throw new AppError('Account is inactive or no longer exists', 401);
  }

  req.user = {
    id: employee._id.toString(),
    name: employee.name,
    email: employee.email,
    role: employee.role,
    leadAccess: employee.leadAccess,
  };

  next();
}

export function requireAdmin(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): void {
  if (!req.user || req.user.role !== 'ADMIN') {
    throw new AppError('Admin privileges required', 403);
  }
  next();
}
