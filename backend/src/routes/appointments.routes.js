import { Router } from 'express';
import {
  createAppointment,
  listAppointments,
  updateAppointmentStatus
} from '../controllers/appointments.controller.js';
import { authenticate, requirePermission } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import { appointmentSchema } from '../utils/schemas.js';

const router = Router();

router.use(authenticate);
router.post('/', requirePermission('appointment:create'), validateBody(appointmentSchema), createAppointment);
router.get('/', requirePermission('appointment:read'), listAppointments);
router.patch('/:id/status', requirePermission('appointment:update'), updateAppointmentStatus);

export default router;
