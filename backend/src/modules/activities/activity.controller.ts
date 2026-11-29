import { Response } from 'express';
import { AuthRequest } from '../../middleware/authenticate.js';
import * as activityService from './activity.service.js';

export async function listLeadActivitiesHandler(req: AuthRequest, res: Response): Promise<void> {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const { activities, pagination } = await activityService.listActivitiesForLead(
    req.user!,
    String(req.params.leadId),
    page,
    limit
  );
  res.json({ success: true, data: activities, pagination });
}

export async function listRecentActivitiesHandler(req: AuthRequest, res: Response): Promise<void> {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
  const activities = await activityService.listRecentActivities(req.user!, limit);
  res.json({ success: true, data: activities });
}
