import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/authenticate.js';
import {
  createStageHandler,
  listStagesHandler,
  reorderStagesHandler,
  updateStageHandler,
} from './stage.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', listStagesHandler);
router.post('/', requireAdmin, createStageHandler);
router.put('/reorder', requireAdmin, reorderStagesHandler);
router.patch('/:id', requireAdmin, updateStageHandler);

export default router;
