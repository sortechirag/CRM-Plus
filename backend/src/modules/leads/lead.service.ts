import mongoose from 'mongoose';
import { Activity, Employee, Lead, LeadStage, Tag } from '../../database/models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthUser } from '../../types/index.js';
import { normalizeEmail, normalizeMobile } from '../../utils/normalize.js';

export function getLeadScope(user: AuthUser): Record<string, unknown> {
  if (user.role === 'ADMIN' || user.leadAccess === 'ALL') {
    return {};
  }
  return { assignedTo: new mongoose.Types.ObjectId(user.id) };
}

async function resolveTagIds(tagIds?: string[]): Promise<mongoose.Types.ObjectId[]> {
  if (!tagIds || tagIds.length === 0) return [];
  const uniqueIds = Array.from(
    new Set(tagIds.filter((id) => mongoose.Types.ObjectId.isValid(id)))
  );
  if (uniqueIds.length === 0) return [];
  const existing = await Tag.find({ _id: { $in: uniqueIds } }).select('_id');
  return existing.map((t) => t._id);
}

export async function ensureLeadAccess(user: AuthUser, leadId: string) {
  if (!mongoose.Types.ObjectId.isValid(leadId)) {
    throw new AppError('Invalid lead ID', 400);
  }
  const scope = getLeadScope(user);
  const lead = await Lead.findOne({ _id: leadId, ...scope });
  if (!lead) {
    throw new AppError('Lead not found or access denied', 404);
  }
  return lead;
}

// Runs in a transaction, falling back to plain writes on a standalone MongoDB.
async function runInTransaction(
  work: (session?: mongoose.ClientSession) => Promise<void>
): Promise<void> {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await work(session);
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('Transaction numbers are only allowed on a replica set')) {
      await work(undefined);
    } else {
      throw err;
    }
  } finally {
    await session.endSession();
  }
}

interface LeadQueryParams {
  page: number;
  limit: number;
  search?: string;
  q?: string;
  stageId?: string;
  tagId?: string;
  assignedTo?: string;
  untouched?: string;
  source?: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

const DURATION_UNIT_MS: Record<string, number> = {
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
  m: 30 * 24 * 60 * 60 * 1000,
};

function parseDurationToMs(duration: string): number {
  const match = duration.trim().match(/^(\d+)([hdwm])$/i);
  if (!match) {
    throw new AppError('Invalid untouched duration format. Use e.g. 1d, 3d, 7d, 14d, 30d', 400);
  }
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  return value * DURATION_UNIT_MS[unit];
}

function buildLeadFilter(user: AuthUser, query: LeadQueryParams): Record<string, unknown> {
  const scope = getLeadScope(user);
  const filter: Record<string, unknown> = { ...scope };

  if (query.stageId && mongoose.Types.ObjectId.isValid(query.stageId)) {
    filter.stageId = new mongoose.Types.ObjectId(query.stageId);
  }

  if (query.tagId && mongoose.Types.ObjectId.isValid(query.tagId)) {
    filter.tags = new mongoose.Types.ObjectId(query.tagId);
  }

  if (query.assignedTo && mongoose.Types.ObjectId.isValid(query.assignedTo)) {
    if (user.role === 'ADMIN' || user.leadAccess === 'ALL') {
      filter.assignedTo = new mongoose.Types.ObjectId(query.assignedTo);
    }
  }

  if (query.source) {
    const escapedSource = query.source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.source = new RegExp(`^${escapedSource}$`, 'i');
  }

  if (query.untouched) {
    const ms = parseDurationToMs(query.untouched);
    const cutoff = new Date(Date.now() - ms);
    filter.updatedAt = { $lte: cutoff };
  }

  const searchTerm = (query.q ?? query.search)?.trim();
  if (searchTerm) {
    const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { name: regex },
      { mobile: regex },
      { normalizedMobile: regex },
      { email: regex },
      { company: regex },
    ];
  }

  return filter;
}

async function executeLeadQuery(filter: Record<string, unknown>, query: LeadQueryParams) {
  const skip = (query.page - 1) * query.limit;
  const sort: Record<string, 1 | -1> = {
    [query.sortBy]: query.sortOrder === 'asc' ? 1 : -1,
  };

  const [leads, total] = await Promise.all([
    Lead.find(filter)
      .populate('stageId', 'name color position')
      .populate('tags', 'name color')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(query.limit),
    Lead.countDocuments(filter),
  ]);

  return {
    leads,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function listLeads(user: AuthUser, query: LeadQueryParams) {
  const filter = buildLeadFilter(user, query);
  return executeLeadQuery(filter, query);
}

export async function searchLeads(user: AuthUser, query: LeadQueryParams) {
  const filter = buildLeadFilter(user, query);
  return executeLeadQuery(filter, query);
}

export async function filterLeads(user: AuthUser, query: LeadQueryParams) {
  const filter = buildLeadFilter(user, query);
  return executeLeadQuery(filter, query);
}

export async function getLeadById(user: AuthUser, id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid lead ID', 400);
  }
  const scope = getLeadScope(user);
  const lead = await Lead.findOne({ _id: id, ...scope })
    .populate('stageId', 'name color position')
    .populate('tags', 'name color')
    .populate('assignedTo', 'name email')
    .populate('createdBy', 'name email');

  if (!lead) {
    throw new AppError('Lead not found or access denied', 404);
  }
  return lead;
}

export async function createLead(
  user: AuthUser,
  input: {
    name: string;
    mobile: string;
    email?: string;
    company?: string;
    source?: string;
    stageId?: string;
    tags?: string[];
    assignedTo?: string;
  }
) {
  const normalizedMobile = normalizeMobile(input.mobile);
  if (normalizedMobile.length < 10) {
    throw new AppError('Mobile number must contain at least 10 digits', 400);
  }

  const existingMobile = await Lead.findOne({ normalizedMobile });
  if (existingMobile) {
    throw new AppError('A lead with this mobile number already exists', 409);
  }

  let normalizedEmail: string | undefined;
  const cleanEmail = input.email?.trim();
  if (cleanEmail) {
    normalizedEmail = normalizeEmail(cleanEmail);
    const existingEmail = await Lead.findOne({ normalizedEmail });
    if (existingEmail) {
      throw new AppError('A lead with this email address already exists', 409);
    }
  }

  let stageId = input.stageId;
  if (stageId) {
    if (!mongoose.Types.ObjectId.isValid(stageId)) {
      throw new AppError('Invalid stage ID', 400);
    }
    const stageExists = await LeadStage.findById(stageId);
    if (!stageExists) {
      throw new AppError('Stage not found', 404);
    }
  } else {
    const firstStage = await LeadStage.findOne({ isActive: true }).sort({ position: 1 });
    if (!firstStage) {
      throw new AppError('No active pipeline stages configured', 500);
    }
    stageId = firstStage._id.toString();
  }

  let assignedToId: string | undefined = input.assignedTo;
  if (user.role !== 'ADMIN') {
    // Non-admin employees can assign to self or leave as assignedTo if specified;
    // per architecture ownership rule, if not specified, assign to self
    assignedToId = assignedToId || user.id;
  }

  if (assignedToId) {
    if (!mongoose.Types.ObjectId.isValid(assignedToId)) {
      throw new AppError('Invalid assigned employee ID', 400);
    }
    const emp = await Employee.findById(assignedToId);
    if (!emp || !emp.isActive) {
      throw new AppError('Assigned employee not found or inactive', 404);
    }
  }

  const validTagIds = await resolveTagIds(input.tags);

  const lead = await Lead.create({
    name: input.name,
    mobile: input.mobile,
    normalizedMobile,
    email: cleanEmail || undefined,
    normalizedEmail,
    company: input.company || undefined,
    source: input.source || undefined,
    stageId,
    tags: validTagIds,
    assignedTo: assignedToId || undefined,
    createdBy: user.id,
  });

  await Activity.create({
    leadId: lead._id,
    actorId: user.id,
    action: 'LEAD_CREATED',
    newValue: {
      name: lead.name,
      mobile: lead.mobile,
      stageId: lead.stageId,
      assignedTo: lead.assignedTo,
    },
  });

  return getLeadById(user, lead._id.toString());
}

export async function updateLead(
  user: AuthUser,
  id: string,
  input: {
    name?: string;
    mobile?: string;
    email?: string;
    company?: string;
    source?: string;
    stageId?: string;
    tags?: string[];
    assignedTo?: string | null;
  }
) {
  const lead = await ensureLeadAccess(user, id);
  const oldValue: Record<string, unknown> = {};
  const newValue: Record<string, unknown> = {};

  if (input.name !== undefined && input.name !== lead.name) {
    oldValue.name = lead.name;
    newValue.name = input.name;
    lead.name = input.name;
  }

  if (input.mobile !== undefined && input.mobile !== lead.mobile) {
    const normalizedMobile = normalizeMobile(input.mobile);
    if (normalizedMobile.length < 10) {
      throw new AppError('Mobile number must contain at least 10 digits', 400);
    }
    const dup = await Lead.findOne({ normalizedMobile, _id: { $ne: lead._id } });
    if (dup) {
      throw new AppError('Another lead already has this mobile number', 409);
    }
    oldValue.mobile = lead.mobile;
    newValue.mobile = input.mobile;
    lead.mobile = input.mobile;
    lead.normalizedMobile = normalizedMobile;
  }

  if (input.email !== undefined) {
    const cleanEmail = input.email.trim();
    const normalizedEmail = cleanEmail ? normalizeEmail(cleanEmail) : undefined;
    if (normalizedEmail !== lead.normalizedEmail) {
      if (normalizedEmail) {
        const dup = await Lead.findOne({ normalizedEmail, _id: { $ne: lead._id } });
        if (dup) {
          throw new AppError('Another lead already has this email address', 409);
        }
      }
      oldValue.email = lead.email;
      newValue.email = cleanEmail || undefined;
      lead.email = cleanEmail || undefined;
      lead.normalizedEmail = normalizedEmail;
    }
  }

  if (input.company !== undefined && input.company !== lead.company) {
    oldValue.company = lead.company;
    newValue.company = input.company;
    lead.company = input.company || undefined;
  }

  if (input.source !== undefined && input.source !== lead.source) {
    oldValue.source = lead.source;
    newValue.source = input.source;
    lead.source = input.source || undefined;
  }

  if (input.tags !== undefined) {
    const nextTagIds = await resolveTagIds(input.tags);
    const prevIds = (lead.tags || []).map((t) => t.toString()).sort();
    const nextIdsStr = nextTagIds.map((t) => t.toString()).sort();
    if (JSON.stringify(prevIds) !== JSON.stringify(nextIdsStr)) {
      oldValue.tags = prevIds;
      newValue.tags = nextIdsStr;
      lead.tags = nextTagIds;
    }
  }

  if (input.assignedTo !== undefined && user.role === 'ADMIN') {
    const nextAssignee = input.assignedTo || undefined;
    if (nextAssignee !== lead.assignedTo?.toString()) {
      oldValue.assignedTo = lead.assignedTo;
      newValue.assignedTo = nextAssignee;
      lead.assignedTo = nextAssignee ? new mongoose.Types.ObjectId(nextAssignee) : undefined;
    }
  }

  await lead.save();

  if (Object.keys(newValue).length > 0) {
    await Activity.create({
      leadId: lead._id,
      actorId: user.id,
      action: 'LEAD_UPDATED',
      oldValue,
      newValue,
    });
  }

  return getLeadById(user, lead._id.toString());
}

export async function deleteLead(id: string): Promise<void> {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid lead ID', 400);
  }
  const lead = await Lead.findByIdAndDelete(id);
  if (!lead) {
    throw new AppError('Lead not found', 404);
  }
}

export async function updateLeadStage(user: AuthUser, id: string, stageId: string) {
  if (!mongoose.Types.ObjectId.isValid(stageId)) {
    throw new AppError('Invalid stage ID', 400);
  }

  const lead = await ensureLeadAccess(user, id);
  const targetStage = await LeadStage.findById(stageId);
  if (!targetStage) {
    throw new AppError('Stage not found', 404);
  }

  const previousStage = await LeadStage.findById(lead.stageId);
  if (lead.stageId.toString() === stageId) {
    return getLeadById(user, id);
  }

  await runInTransaction(async (session) => {
    await Lead.updateOne(
      { _id: lead._id },
      { $set: { stageId: targetStage._id } },
      { session }
    );
    await Activity.create(
      [
        {
          leadId: lead._id,
          actorId: user.id,
          action: 'STAGE_CHANGED',
          oldValue: { stageId: lead.stageId, stageName: previousStage?.name || 'Unknown' },
          newValue: { stageId: targetStage._id, stageName: targetStage.name },
        },
      ],
      { session }
    );
  });

  return getLeadById(user, id);
}

export async function assignLead(
  user: AuthUser,
  id: string,
  assignedTo: string | null
) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid lead ID', 400);
  }

  const lead = await Lead.findById(id);
  if (!lead) {
    throw new AppError('Lead not found', 404);
  }

  let newAssigneeName = 'Unassigned';
  if (assignedTo) {
    if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
      throw new AppError('Invalid employee ID', 400);
    }
    const emp = await Employee.findById(assignedTo);
    if (!emp || !emp.isActive) {
      throw new AppError('Employee not found or inactive', 404);
    }
    newAssigneeName = emp.name;
  }

  const oldAssignee = lead.assignedTo
    ? await Employee.findById(lead.assignedTo).select('name')
    : null;

  lead.assignedTo = assignedTo ? new mongoose.Types.ObjectId(assignedTo) : undefined;
  await lead.save();

  await Activity.create({
    leadId: lead._id,
    actorId: user.id,
    action: 'LEAD_ASSIGNED',
    oldValue: { assignedTo: oldAssignee?._id, name: oldAssignee?.name || 'Unassigned' },
    newValue: { assignedTo: assignedTo || null, name: newAssigneeName },
  });

  return getLeadById(user, id);
}

async function findBulkLeads(user: AuthUser, leadIds: string[]) {
  const leads = await Lead.find({ _id: { $in: leadIds }, ...getLeadScope(user) }).select(
    'stageId tags assignedTo'
  );
  if (leads.length === 0) {
    throw new AppError('Leads not found or access denied', 404);
  }
  return leads;
}

/**
 * Updates the assignee and/or tags of many leads. Leads that already have the
 * requested values are left alone so their `updatedAt` and history stay accurate.
 */
export async function bulkUpdateLeads(
  user: AuthUser,
  input: {
    leadIds: string[];
    assignedTo?: string | null;
    addTags?: string[];
    removeTags?: string[];
  }
) {
  const { assignedTo } = input;
  let assigneeName = 'Unassigned';
  if (assignedTo !== undefined) {
    if (user.role !== 'ADMIN') {
      throw new AppError('Admin privileges required to assign leads', 403);
    }
    if (assignedTo) {
      if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
        throw new AppError('Invalid employee ID', 400);
      }
      const emp = await Employee.findById(assignedTo);
      if (!emp || !emp.isActive) {
        throw new AppError('Employee not found or inactive', 404);
      }
      assigneeName = emp.name;
    }
  }

  const addTagIds = await resolveTagIds(input.addTags);
  const removeTagIds = await resolveTagIds(input.removeTags);
  if (assignedTo === undefined && addTagIds.length === 0 && removeTagIds.length === 0) {
    throw new AppError('Selected tags no longer exist', 404);
  }

  const leads = await findBulkLeads(user, input.leadIds);
  const activities: Record<string, unknown>[] = [];
  const changedIds = new Set<string>();

  const assignIds: mongoose.Types.ObjectId[] = [];
  if (assignedTo !== undefined) {
    const changing = leads.filter((l) => (l.assignedTo?.toString() ?? null) !== assignedTo);
    const previous = await Employee.find({
      _id: { $in: changing.flatMap((l) => (l.assignedTo ? [l.assignedTo] : [])) },
    }).select('name');
    const previousNames = new Map(previous.map((e) => [e._id.toString(), e.name]));
    for (const lead of changing) {
      assignIds.push(lead._id);
      changedIds.add(lead._id.toString());
      activities.push({
        leadId: lead._id,
        actorId: user.id,
        action: 'LEAD_ASSIGNED',
        oldValue: {
          assignedTo: lead.assignedTo,
          name: previousNames.get(lead.assignedTo?.toString() ?? '') || 'Unassigned',
        },
        newValue: { assignedTo, name: assigneeName },
      });
    }
  }

  const tagLeadIds: mongoose.Types.ObjectId[] = [];
  const addIds = addTagIds.map(String);
  const removeIds = new Set(removeTagIds.map(String));
  for (const lead of leads) {
    const before = (lead.tags || []).map(String).sort();
    const after = Array.from(new Set([...before, ...addIds]))
      .filter((id) => !removeIds.has(id))
      .sort();
    if (before.join() === after.join()) continue;
    tagLeadIds.push(lead._id);
    changedIds.add(lead._id.toString());
    activities.push({
      leadId: lead._id,
      actorId: user.id,
      action: 'LEAD_UPDATED',
      oldValue: { tags: before },
      newValue: { tags: after },
    });
  }

  if (changedIds.size > 0) {
    await runInTransaction(async (session) => {
      if (assignIds.length > 0) {
        await Lead.updateMany(
          { _id: { $in: assignIds } },
          assignedTo ? { $set: { assignedTo } } : { $unset: { assignedTo: 1 } },
          { session }
        );
      }
      // $addToSet and $pull cannot target the same field in one update
      if (tagLeadIds.length > 0 && addTagIds.length > 0) {
        await Lead.updateMany(
          { _id: { $in: tagLeadIds } },
          { $addToSet: { tags: { $each: addTagIds } } },
          { session }
        );
      }
      if (tagLeadIds.length > 0 && removeTagIds.length > 0) {
        await Lead.updateMany(
          { _id: { $in: tagLeadIds } },
          { $pull: { tags: { $in: removeTagIds } } },
          { session }
        );
      }
      await Activity.insertMany(activities, { session });
    });
  }

  return { matched: leads.length, updated: changedIds.size };
}

export async function bulkUpdateStage(user: AuthUser, leadIds: string[], stageId: string) {
  if (!mongoose.Types.ObjectId.isValid(stageId)) {
    throw new AppError('Invalid stage ID', 400);
  }
  const targetStage = await LeadStage.findById(stageId);
  if (!targetStage) {
    throw new AppError('Stage not found', 404);
  }

  const leads = await findBulkLeads(user, leadIds);
  const moving = leads.filter((l) => l.stageId.toString() !== targetStage._id.toString());

  if (moving.length > 0) {
    const previousStages = await LeadStage.find({
      _id: { $in: moving.map((l) => l.stageId) },
    }).select('name');
    const stageNames = new Map(previousStages.map((s) => [s._id.toString(), s.name]));

    await runInTransaction(async (session) => {
      await Lead.updateMany(
        { _id: { $in: moving.map((l) => l._id) } },
        { $set: { stageId: targetStage._id } },
        { session }
      );
      await Activity.insertMany(
        moving.map((lead) => ({
          leadId: lead._id,
          actorId: user.id,
          action: 'STAGE_CHANGED',
          oldValue: {
            stageId: lead.stageId,
            stageName: stageNames.get(lead.stageId.toString()) || 'Unknown',
          },
          newValue: { stageId: targetStage._id, stageName: targetStage.name },
        })),
        { session }
      );
    });
  }

  return { matched: leads.length, updated: moving.length };
}
