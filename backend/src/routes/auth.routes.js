import { Router } from 'express';
import {
	login,
	logout,
	me,
	refresh,
	registerDoctor,
	registerPatient,
	getPublicDoctors
} from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import { loginSchema } from '../utils/schemas.js';

const router = Router();

router.post('/login', validateBody(loginSchema), login);
router.post('/register/doctor', registerDoctor);
router.post('/register/patient', registerPatient);
router.get('/doctors', getPublicDoctors);
router.post('/refresh', refresh);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, me);

export default router;
