import { Activity } from '../../database/models/index.js';
import { AuthUser } from '../../types/index.js';
import { ensureLeadAccess, getLeadScope } from '../leads/lead.service.js';
import { Lead } from '../../database/models/index.js';

export async function listActivitiesForLead(
  user: AuthUser,
  leadId: string,
  page = 1,
  limit = 50
) {
  await ensureLeadAccess(user, leadId);
  const skip = (page - 1) * limit;

  const [activities, total] = await Promise.all([
    Activity.find({ leadId })
      .populate('actorId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Activity.countDocuments({ leadId }),
  ]);

  return {
    activities,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function listRecentActivities(user: AuthUser, limit = 15) {
  const scope = getLeadScope(user);
  const accessibleLeadIds = await Lead.find(scope).distinct('_id');

  return Activity.find({ leadId: { $in: accessibleLeadIds } })
    .populate('actorId', 'name email')
    .populate('leadId', 'name mobile')
    .sort({ createdAt: -1 })
    .limit(limit);
}
