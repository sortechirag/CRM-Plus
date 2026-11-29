import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../../middleware/authenticate.js';
import {
  confirmImportHandler,
  getImportJobHandler,
  previewImportHandler,
} from './import.controller.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const router = Router();

router.use(authenticate);

router.post('/preview', upload.single('file'), previewImportHandler);
router.post('/confirm', confirmImportHandler);
router.get('/:id', getImportJobHandler);

export default router;
