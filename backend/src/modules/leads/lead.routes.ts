import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/authenticate.js';
import {
  assignLeadHandler,
  createLeadHandler,
  deleteLeadHandler,
  getLeadHandler,
  listLeadsHandler,
  updateLeadHandler,
  updateStageHandler,
} from './lead.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', listLeadsHandler);
router.post('/', createLeadHandler);
router.get('/:id', getLeadHandler);
router.patch('/:id', updateLeadHandler);
router.delete('/:id', requireAdmin, deleteLeadHandler);
router.patch('/:id/stage', updateStageHandler);
router.patch('/:id/assign', requireAdmin, assignLeadHandler);

export default router;
