import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/authenticate.js';
import {
  createTagHandler,
  deleteTagHandler,
  listTagsHandler,
  updateTagHandler,
} from './tag.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', listTagsHandler);
router.post('/', createTagHandler);
router.patch('/:id', updateTagHandler);
router.delete('/:id', requireAdmin, deleteTagHandler);

export default router;
