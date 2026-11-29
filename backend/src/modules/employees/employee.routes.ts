import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/authenticate.js';
import {
  createEmployeeHandler,
  listEmployeesHandler,
  resetPasswordHandler,
  updateAccessHandler,
  updateEmployeeHandler,
} from './employee.controller.js';

const router = Router();

router.use(authenticate);

// Allow any authenticated user to fetch basic employee list for dropdowns (id, name, email, role)
// Full management mutations are restricted to ADMIN
router.get('/', listEmployeesHandler);
router.post('/', requireAdmin, createEmployeeHandler);
router.patch('/:id', requireAdmin, updateEmployeeHandler);
router.patch('/:id/access', requireAdmin, updateAccessHandler);
router.post('/:id/reset-password', requireAdmin, resetPasswordHandler);

export default router;
