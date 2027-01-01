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

const leadIdsSchema = z
  .array(z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid lead ID'))
  .min(1, 'Select at least one lead')
  .max(500, 'At most 500 leads can be updated at once');

export const bulkUpdateLeadsSchema = z
  .object({
    leadIds: leadIdsSchema,
    assignedTo: z.string().min(1).nullable().optional(),
    addTags: z.array(z.string()).optional(),
    removeTags: z.array(z.string()).optional(),
  })
  .refine(
    (d) => d.assignedTo !== undefined || Boolean(d.addTags?.length) || Boolean(d.removeTags?.length),
    'Provide an assignee or tags to update'
  );

export const bulkUpdateStageSchema = z.object({
  leadIds: leadIdsSchema,
  stageId: z.string().min(1, 'Stage ID is required'),
});

const untouchedDurationSchema = z
  .string()
  .trim()
  .regex(/^\d+[hdwm]$/i, 'Invalid untouched duration (e.g. 1d, 3d, 7d, 14d, 30d)')
  .optional();

const baseLeadQueryFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  stageId: z.string().optional(),
  tagId: z.string().optional(),
  assignedTo: z.string().optional(),
  untouched: untouchedDurationSchema,
  source: z.string().trim().optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'name']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
};

export const listLeadsQuerySchema = z.object({
  ...baseLeadQueryFields,
  search: z.string().trim().optional(),
});

export const searchLeadsQuerySchema = z.object({
  ...baseLeadQueryFields,
  q: z.string().trim().optional(),
  search: z.string().trim().optional(),
});

export const filterLeadsQuerySchema = z.object({
  ...baseLeadQueryFields,
});
