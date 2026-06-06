import { Router } from 'express';
import { createUser, listDoctors } from '../controllers/users.controller.js';
import { authenticate, requirePermission, requireRole } from '../middlewares/auth.js';

const router = Router();

router.use(authenticate);

router.post('/', requireRole('admin'), requirePermission('users:create'), createUser);
router.get('/doctors', listDoctors);

export default router;
