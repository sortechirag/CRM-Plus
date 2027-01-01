import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/authenticate.js';
import {
  assignLeadHandler,
  bulkUpdateLeadsHandler,
  bulkUpdateStageHandler,
  createLeadHandler,
  deleteLeadHandler,
  filterLeadsHandler,
  getLeadHandler,
  listLeadsHandler,
  searchLeadsHandler,
  updateLeadHandler,
  updateStageHandler,
} from './lead.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', listLeadsHandler);
router.get('/search', searchLeadsHandler);
router.get('/filter', filterLeadsHandler);
router.post('/', createLeadHandler);
// Bulk routes must be registered before the '/:id' routes
router.patch('/bulk', bulkUpdateLeadsHandler);
router.patch('/bulk/stage', bulkUpdateStageHandler);
router.get('/:id', getLeadHandler);
router.patch('/:id', updateLeadHandler);
router.delete('/:id', requireAdmin, deleteLeadHandler);
router.patch('/:id/stage', updateStageHandler);
router.patch('/:id/assign', requireAdmin, assignLeadHandler);

export default router;
