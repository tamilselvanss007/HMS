import { Router } from 'express';
import appointmentsRouter from './appointments.routes.js';
import authRouter from './auth.routes.js';
import billingRouter from './billing.routes.js';
import patientsRouter from './patients.routes.js';
import reportsRouter from './reports.routes.js';
import usersRouter from './users.routes.js';
import visitsRouter from './visits.routes.js';

const router = Router();

router.use('/auth', authRouter);
router.use('/users', usersRouter);
router.use('/patients', patientsRouter);
router.use('/appointments', appointmentsRouter);
router.use('/visits', visitsRouter);
router.use('/billing', billingRouter);
router.use('/reports', reportsRouter);

export default router;
