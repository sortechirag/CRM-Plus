import { Response } from 'express';
import { env } from '../../config/env.js';
import { AuthRequest } from '../../middleware/authenticate.js';
import * as authService from './auth.service.js';
import { changePasswordSchema, loginSchema } from './auth.validation.js';

const REFRESH_COOKIE_NAME = 'crm_refresh_token';

function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
  });
}

export async function loginHandler(req: AuthRequest, res: Response): Promise<void> {
  const { email, password } = loginSchema.parse(req.body);
  const result = await authService.login(email, password);
  setRefreshCookie(res, result.refreshToken);

  res.json({
    success: true,
    data: {
      accessToken: result.accessToken,
      employee: result.employee,
    },
  });
}

export async function refreshHandler(req: AuthRequest, res: Response): Promise<void> {
  const tokenFromCookie = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  const result = await authService.refresh(tokenFromCookie);
  setRefreshCookie(res, result.refreshToken);

  res.json({
    success: true,
    data: {
      accessToken: result.accessToken,
      employee: result.employee,
    },
  });
}

export async function logoutHandler(req: AuthRequest, res: Response): Promise<void> {
  const tokenFromCookie = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  await authService.logout(tokenFromCookie);
  clearRefreshCookie(res);

  res.json({
    success: true,
    message: 'Logged out successfully',
  });
}

export async function meHandler(req: AuthRequest, res: Response): Promise<void> {
  const profile = await authService.getProfile(req.user!.id);
  res.json({
    success: true,
    data: profile,
  });
}

export async function changePasswordHandler(req: AuthRequest, res: Response): Promise<void> {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
  await authService.changePassword(req.user!.id, currentPassword, newPassword);
  clearRefreshCookie(res);
  res.json({
    success: true,
    message: 'Password updated successfully. Please sign in again.',
  });
}
