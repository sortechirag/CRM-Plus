import argon2 from 'argon2';
import { Employee } from '../../database/models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { EmployeeRole, LeadAccess } from '../../types/index.js';
import { normalizeEmail } from '../../utils/normalize.js';
import { revokeAllSessions } from '../auth/auth.service.js';

export async function listEmployees() {
  return Employee.find().select('-passwordHash').sort({ name: 1 });
}

export async function createEmployee(input: {
  name: string;
  email: string;
  password: string;
  role: EmployeeRole;
  leadAccess: LeadAccess;
}) {
  const email = normalizeEmail(input.email);
  const existing = await Employee.findOne({ email });
  if (existing) {
    throw new AppError('An employee with this email already exists', 409);
  }

  const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
  const employee = await Employee.create({
    name: input.name,
    email,
    passwordHash,
    role: input.role,
    leadAccess: input.leadAccess,
    isActive: true,
  });

  const obj = employee.toObject();
  const { passwordHash: _, ...safe } = obj;
  return safe;
}

export async function updateEmployee(
  id: string,
  input: { name?: string; email?: string; isActive?: boolean }
) {
  const employee = await Employee.findById(id);
  if (!employee) {
    throw new AppError('Employee not found', 404);
  }

  if (input.email) {
    const normalized = normalizeEmail(input.email);
    const dup = await Employee.findOne({ email: normalized, _id: { $ne: id } });
    if (dup) {
      throw new AppError('Email already in use by another employee', 409);
    }
    employee.email = normalized;
  }

  if (input.name !== undefined) employee.name = input.name;
  if (input.isActive !== undefined) {
    employee.isActive = input.isActive;
    if (!input.isActive) {
      await revokeAllSessions(id);
    }
  }

  await employee.save();
  const obj = employee.toObject();
  const { passwordHash: _, ...safe } = obj;
  return safe;
}

export async function updateEmployeeAccess(id: string, leadAccess: LeadAccess) {
  const employee = await Employee.findByIdAndUpdate(
    id,
    { leadAccess },
    { new: true, runValidators: true }
  ).select('-passwordHash');

  if (!employee) {
    throw new AppError('Employee not found', 404);
  }
  return employee;
}

export async function resetEmployeePassword(id: string, newPassword: string): Promise<void> {
  const employee = await Employee.findById(id);
  if (!employee) {
    throw new AppError('Employee not found', 404);
  }

  employee.passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });
  await employee.save();
  await revokeAllSessions(id);
}
