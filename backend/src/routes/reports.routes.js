import { Router } from 'express';
import { dailySummary } from '../controllers/reports.controller.js';
import { authenticate, requirePermission } from '../middlewares/auth.js';

const router = Router();

router.use(authenticate);
router.get('/daily', requirePermission('reports:daily'), dailySummary);

export default router;
