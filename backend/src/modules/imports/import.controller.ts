import { Response } from 'express';
import { AuthRequest } from '../../middleware/authenticate.js';
import { AppError } from '../../middleware/errorHandler.js';
import * as importService from './import.service.js';
import { confirmImportSchema } from './import.validation.js';

export async function previewImportHandler(req: AuthRequest, res: Response): Promise<void> {
  if (!req.file) {
    throw new AppError('Please upload a CSV or XLSX file', 400);
  }

  let mapping: Record<string, string> | undefined;
  if (req.body.mapping) {
    try {
      mapping = JSON.parse(req.body.mapping) as Record<string, string>;
    } catch {
      throw new AppError('Invalid column mapping format', 400);
    }
  }

  const preview = await importService.previewImport(
    req.file.buffer,
    req.file.originalname,
    mapping
  );

  res.json({ success: true, data: preview });
}

export async function confirmImportHandler(req: AuthRequest, res: Response): Promise<void> {
  const data = confirmImportSchema.parse(req.body);
  const job = await importService.confirmImport(req.user!, data);
  res.status(201).json({ success: true, data: job });
}

export async function getImportJobHandler(req: AuthRequest, res: Response): Promise<void> {
  const job = await importService.getImportJob(req.user!, String(req.params.id));
  res.json({ success: true, data: job });
}
