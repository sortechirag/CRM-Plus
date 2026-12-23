import { z } from 'zod';

export const createStageSchema = z.object({
  name: z.string().trim().min(1, 'Stage name is required'),
  color: z.string().trim().optional().default('#6b7280'),
  position: z.number().int().min(0).optional(),
});

export const updateStageSchema = z.object({
  name: z.string().trim().min(1).optional(),
  color: z.string().trim().optional(),
  position: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const reorderStagesSchema = z.object({
  stageIds: z.array(z.string().min(1)).min(1, 'At least one stage ID is required'),
});
