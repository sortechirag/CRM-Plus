import { Response } from 'express';
import { AuthRequest } from '../../middleware/authenticate.js';
import * as employeeService from './employee.service.js';
import {
  createEmployeeSchema,
  resetPasswordSchema,
  updateAccessSchema,
  updateEmployeeSchema,
} from './employee.validation.js';

export async function listEmployeesHandler(_req: AuthRequest, res: Response): Promise<void> {
  const employees = await employeeService.listEmployees();
  res.json({ success: true, data: employees });
}

export async function createEmployeeHandler(req: AuthRequest, res: Response): Promise<void> {
  const data = createEmployeeSchema.parse(req.body);
  const employee = await employeeService.createEmployee(data);
  res.status(201).json({ success: true, data: employee });
}

export async function updateEmployeeHandler(req: AuthRequest, res: Response): Promise<void> {
  const data = updateEmployeeSchema.parse(req.body);
  const employee = await employeeService.updateEmployee(String(req.params.id), data);
  res.json({ success: true, data: employee });
}

export async function updateAccessHandler(req: AuthRequest, res: Response): Promise<void> {
  const { leadAccess } = updateAccessSchema.parse(req.body);
  const employee = await employeeService.updateEmployeeAccess(String(req.params.id), leadAccess);
  res.json({ success: true, data: employee });
}

export async function resetPasswordHandler(req: AuthRequest, res: Response): Promise<void> {
  const { password } = resetPasswordSchema.parse(req.body);
  await employeeService.resetEmployeePassword(String(req.params.id), password);
  res.json({ success: true, message: 'Password reset and active sessions revoked' });
}
