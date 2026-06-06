import { Router } from 'express';
import {
  createPatient,
  getPatientById,
  searchPatients,
  updatePatient,
  enrollPatient,
  getEnrolledPatients,
  assignDoctorToPatient
} from '../controllers/patients.controller.js';
import { authenticate, requirePermission } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import { patientSchema } from '../utils/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/enrolled/me', getEnrolledPatients);
router.post('/:id/enroll', enrollPatient);
router.post('/:id/assign-doctor', assignDoctorToPatient);

router.post('/', requirePermission('patient:create'), validateBody(patientSchema), createPatient);
router.get('/search', requirePermission('patient:search'), searchPatients);
router.get('/:id', requirePermission('patient:read'), getPatientById);
router.put('/:id', requirePermission('patient:update'), validateBody(patientSchema), updatePatient);

export default router;
