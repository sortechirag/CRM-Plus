import { z } from 'zod';

export const createLeadSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  mobile: z.string().trim().min(10, 'Mobile number must be at least 10 digits'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  company: z.string().trim().optional(),
  source: z.string().trim().optional(),
  stageId: z.string().optional(),
  tags: z.array(z.string()).optional(),
  assignedTo: z.string().optional(),
});

export const updateLeadSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty').optional(),
  mobile: z.string().trim().min(10, 'Mobile number must be at least 10 digits').optional(),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  company: z.string().trim().optional(),
  source: z.string().trim().optional(),
  stageId: z.string().optional(),
  tags: z.array(z.string()).optional(),
  assignedTo: z.string().nullable().optional(),
});

export const updateStageSchema = z.object({
  stageId: z.string().min(1, 'Stage ID is required'),
});

export const assignLeadSchema = z.object({
  assignedTo: z.string().nullable(),
});

export const listLeadsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  stageId: z.string().optional(),
  tagId: z.string().optional(),
  assignedTo: z.string().optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'name']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});
