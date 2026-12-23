import { z } from 'zod';

const hexColorRegex = /^#[0-9a-fA-F]{6}$/;

export const createTagSchema = z.object({
  name: z.string().trim().min(1, 'Tag name is required').max(40, 'Tag name must be at most 40 characters'),
  color: z
    .string()
    .trim()
    .regex(hexColorRegex, 'Color must be a valid hex code (e.g. #6366f1)')
    .optional()
    .default('#6366f1'),
});

export const updateTagSchema = z.object({
  name: z.string().trim().min(1, 'Tag name is required').max(40, 'Tag name must be at most 40 characters').optional(),
  color: z
    .string()
    .trim()
    .regex(hexColorRegex, 'Color must be a valid hex code (e.g. #6366f1)')
    .optional(),
});
