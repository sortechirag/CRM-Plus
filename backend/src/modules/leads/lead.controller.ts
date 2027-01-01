import { Response } from 'express';
import { AuthRequest } from '../../middleware/authenticate.js';
import * as leadService from './lead.service.js';
import {
  assignLeadSchema,
  bulkUpdateLeadsSchema,
  bulkUpdateStageSchema,
  createLeadSchema,
  filterLeadsQuerySchema,
  listLeadsQuerySchema,
  searchLeadsQuerySchema,
  updateLeadSchema,
  updateStageSchema,
} from './lead.validation.js';

export async function listLeadsHandler(req: AuthRequest, res: Response): Promise<void> {
  const query = listLeadsQuerySchema.parse(req.query);
  const { leads, pagination } = await leadService.listLeads(req.user!, query);
  res.json({ success: true, data: leads, pagination });
}

export async function searchLeadsHandler(req: AuthRequest, res: Response): Promise<void> {
  const query = searchLeadsQuerySchema.parse(req.query);
  const { leads, pagination } = await leadService.searchLeads(req.user!, query);
  res.json({ success: true, data: leads, pagination });
}

export async function filterLeadsHandler(req: AuthRequest, res: Response): Promise<void> {
  const query = filterLeadsQuerySchema.parse(req.query);
  const { leads, pagination } = await leadService.filterLeads(req.user!, query);
  res.json({ success: true, data: leads, pagination });
}

export async function getLeadHandler(req: AuthRequest, res: Response): Promise<void> {
  const lead = await leadService.getLeadById(req.user!, String(req.params.id));
  res.json({ success: true, data: lead });
}

export async function createLeadHandler(req: AuthRequest, res: Response): Promise<void> {
  const data = createLeadSchema.parse(req.body);
  const lead = await leadService.createLead(req.user!, data);
  res.status(201).json({ success: true, data: lead });
}

export async function updateLeadHandler(req: AuthRequest, res: Response): Promise<void> {
  const data = updateLeadSchema.parse(req.body);
  const lead = await leadService.updateLead(req.user!, String(req.params.id), data);
  res.json({ success: true, data: lead });
}

export async function bulkUpdateLeadsHandler(req: AuthRequest, res: Response): Promise<void> {
  const data = bulkUpdateLeadsSchema.parse(req.body);
  const result = await leadService.bulkUpdateLeads(req.user!, data);
  res.json({ success: true, data: result });
}

export async function bulkUpdateStageHandler(req: AuthRequest, res: Response): Promise<void> {
  const { leadIds, stageId } = bulkUpdateStageSchema.parse(req.body);
  const result = await leadService.bulkUpdateStage(req.user!, leadIds, stageId);
  res.json({ success: true, data: result });
}

export async function deleteLeadHandler(req: AuthRequest, res: Response): Promise<void> {
  await leadService.deleteLead(String(req.params.id));
  res.json({ success: true, message: 'Lead deleted successfully' });
}

export async function updateStageHandler(req: AuthRequest, res: Response): Promise<void> {
  const { stageId } = updateStageSchema.parse(req.body);
  const lead = await leadService.updateLeadStage(req.user!, String(req.params.id), stageId);
  res.json({ success: true, data: lead });
}

export async function assignLeadHandler(req: AuthRequest, res: Response): Promise<void> {
  const { assignedTo } = assignLeadSchema.parse(req.body);
  const lead = await leadService.assignLead(req.user!, String(req.params.id), assignedTo);
  res.json({ success: true, data: lead });
}
