import { Response } from 'express';
import { AuthRequest } from '../../middleware/authenticate.js';
import * as tagService from './tag.service.js';
import { createTagSchema, updateTagSchema } from './tag.validation.js';

export async function listTagsHandler(_req: AuthRequest, res: Response): Promise<void> {
  const tags = await tagService.listTags();
  res.json({ success: true, data: tags });
}

export async function createTagHandler(req: AuthRequest, res: Response): Promise<void> {
  const data = createTagSchema.parse(req.body);
  const tag = await tagService.createTag(req.user!, data);
  res.status(201).json({ success: true, data: tag });
}

export async function updateTagHandler(req: AuthRequest, res: Response): Promise<void> {
  const data = updateTagSchema.parse(req.body);
  const tag = await tagService.updateTag(String(req.params.id), data);
  res.json({ success: true, data: tag });
}

export async function deleteTagHandler(req: AuthRequest, res: Response): Promise<void> {
  await tagService.deleteTag(String(req.params.id));
  res.json({ success: true, message: 'Tag deleted successfully' });
}
