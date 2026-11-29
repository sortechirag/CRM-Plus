import argon2 from 'argon2';
import { env } from '../../config/env.js';
import { AuthSession, Employee } from '../../database/models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthUser } from '../../types/index.js';
import { normalizeEmail } from '../../utils/normalize.js';
import {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
} from '../../utils/token.js';

function toAuthUser(emp: {
  _id: { toString(): string };
  name: string;
  email: string;
  role: 'ADMIN' | 'EMPLOYEE';
  leadAccess: 'SELF' | 'ALL';
}): AuthUser {
  return {
    id: emp._id.toString(),
    name: emp.name,
    email: emp.email,
    role: emp.role,
    leadAccess: emp.leadAccess,
  };
}

export async function login(email: string, password: string) {
  const normalized = normalizeEmail(email);
  const employee = await Employee.findOne({ email: normalized });

  if (!employee || !employee.isActive) {
    throw new AppError('Invalid email or password', 401);
  }

  const valid = await argon2.verify(employee.passwordHash, password);
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }

  const user = toAuthUser(employee);
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashToken(refreshToken);

  const expiresAt = new Date(
    Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  await AuthSession.create({
    employeeId: employee._id,
    refreshTokenHash,
    expiresAt,
    lastUsedAt: new Date(),
  });

  return { accessToken, refreshToken, employee: user };
}

export async function refresh(refreshTokenFromCookie: string | undefined) {
  if (!refreshTokenFromCookie) {
    throw new AppError('Refresh token missing', 401);
  }

  const tokenHash = hashToken(refreshTokenFromCookie);
  const session = await AuthSession.findOne({ refreshTokenHash: tokenHash });

  if (!session) {
    throw new AppError('Invalid refresh session', 401);
  }

  if (session.revokedAt) {
    // Reuse detection: revoke all sessions for this employee
    await AuthSession.updateMany(
      { employeeId: session.employeeId, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } }
    );
    throw new AppError('Refresh token reuse detected; all sessions revoked', 401);
  }

  if (session.expiresAt <= new Date()) {
    throw new AppError('Refresh session expired', 401);
  }

  const employee = await Employee.findById(session.employeeId);
  if (!employee || !employee.isActive) {
    session.revokedAt = new Date();
    await session.save();
    throw new AppError('Account is inactive or no longer exists', 401);
  }

  // Rotate refresh token
  const newRefreshToken = generateRefreshToken();
  session.refreshTokenHash = hashToken(newRefreshToken);
  session.lastUsedAt = new Date();
  await session.save();

  const user = toAuthUser(employee);
  const accessToken = generateAccessToken(user);

  return { accessToken, refreshToken: newRefreshToken, employee: user };
}

export async function logout(refreshTokenFromCookie: string | undefined): Promise<void> {
  if (!refreshTokenFromCookie) return;
  const tokenHash = hashToken(refreshTokenFromCookie);
  await AuthSession.updateOne(
    { refreshTokenHash: tokenHash, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } }
  );
}

export async function revokeAllSessions(employeeId: string): Promise<void> {
  await AuthSession.updateMany(
    { employeeId, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } }
  );
}

export async function getProfile(employeeId: string): Promise<AuthUser> {
  const employee = await Employee.findById(employeeId).select('-passwordHash');
  if (!employee || !employee.isActive) {
    throw new AppError('Employee not found', 404);
  }
  return toAuthUser(employee);
}

export async function changePassword(
  employeeId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const employee = await Employee.findById(employeeId);
  if (!employee || !employee.isActive) {
    throw new AppError('Employee not found', 404);
  }

  const valid = await argon2.verify(employee.passwordHash, currentPassword);
  if (!valid) {
    throw new AppError('Current password is incorrect', 400);
  }

  employee.passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });
  await employee.save();
  await revokeAllSessions(employeeId);
}
