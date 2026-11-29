import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import {
  listLeadActivitiesHandler,
  listRecentActivitiesHandler,
} from './activity.controller.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

router.get('/recent', listRecentActivitiesHandler);
router.get('/:leadId/activities', listLeadActivitiesHandler);

export default router;
