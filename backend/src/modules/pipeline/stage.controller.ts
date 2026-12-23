import { Response } from 'express';
import { AuthRequest } from '../../middleware/authenticate.js';
import * as stageService from './stage.service.js';
import { createStageSchema, reorderStagesSchema, updateStageSchema } from './stage.validation.js';

export async function listStagesHandler(_req: AuthRequest, res: Response): Promise<void> {
  const stages = await stageService.listStages();
  res.json({ success: true, data: stages });
}

export async function createStageHandler(req: AuthRequest, res: Response): Promise<void> {
  const data = createStageSchema.parse(req.body);
  const stage = await stageService.createStage(data);
  res.status(201).json({ success: true, data: stage });
}

export async function updateStageHandler(req: AuthRequest, res: Response): Promise<void> {
  const data = updateStageSchema.parse(req.body);
  const stage = await stageService.updateStage(String(req.params.id), data);
  res.json({ success: true, data: stage });
}

export async function reorderStagesHandler(req: AuthRequest, res: Response): Promise<void> {
  const { stageIds } = reorderStagesSchema.parse(req.body);
  const stages = await stageService.reorderStages(stageIds);
  res.json({ success: true, data: stages });
}
