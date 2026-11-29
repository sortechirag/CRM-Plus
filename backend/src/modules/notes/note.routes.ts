import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { createNoteHandler, listNotesHandler } from './note.controller.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

router.get('/:leadId/notes', listNotesHandler);
router.post('/:leadId/notes', createNoteHandler);

export default router;
