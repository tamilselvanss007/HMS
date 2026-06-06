import { Router } from 'express';
import {
  addClinicalNote,
  addDiagnosis,
  addPrescription,
  createVisit,
  getVisitDetails,
  updateVisit
} from '../controllers/visits.controller.js';
import { authenticate, requirePermission } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import {
  clinicalNoteSchema,
  diagnosisSchema,
  prescriptionSchema,
  visitSchema,
  visitUpdateSchema
} from '../utils/schemas.js';

const router = Router();

router.use(authenticate);

router.post('/', requirePermission('visit:create'), validateBody(visitSchema), createVisit);
router.patch('/:id', requirePermission('visit:update'), validateBody(visitUpdateSchema), updateVisit);
router.get('/:id', requirePermission('visit:read'), getVisitDetails);

router.post('/diagnoses', requirePermission('clinical:diagnosis:create'), validateBody(diagnosisSchema), addDiagnosis);
router.post('/prescriptions', requirePermission('clinical:prescription:create'), validateBody(prescriptionSchema), addPrescription);
router.post('/notes', requirePermission('clinical:notes:create'), validateBody(clinicalNoteSchema), addClinicalNote);

export default router;
