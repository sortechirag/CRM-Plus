import { z } from 'zod';

export const confirmImportSchema = z.object({
  filename: z.string().min(1),
  totalRows: z.number().int().min(0),
  duplicateRows: z.number().int().min(0).default(0),
  invalidRows: z.number().int().min(0).default(0),
  assignTo: z.string().nullable().optional(),
  rows: z.array(
    z.object({
      name: z.string().trim().min(1),
      mobile: z.string().trim().min(10),
      email: z.string().email().optional().or(z.literal('')),
      company: z.string().trim().optional(),
      source: z.string().trim().optional(),
    })
  ),
});
