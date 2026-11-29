import { Response } from 'express';
import { AuthRequest } from '../../middleware/authenticate.js';
import * as noteService from './note.service.js';
import { createNoteSchema } from './note.validation.js';

export async function listNotesHandler(req: AuthRequest, res: Response): Promise<void> {
  const notes = await noteService.listNotes(req.user!, String(req.params.leadId));
  res.json({ success: true, data: notes });
}

export async function createNoteHandler(req: AuthRequest, res: Response): Promise<void> {
  const { content } = createNoteSchema.parse(req.body);
  const note = await noteService.createNote(req.user!, String(req.params.leadId), content);
  res.status(201).json({ success: true, data: note });
}
