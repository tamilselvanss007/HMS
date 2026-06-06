import { Router } from 'express';
import {
  createInvoice,
  createPayment,
  getInvoiceById,
  listPayments,
  getMyInvoices,
  payMyInvoice
} from '../controllers/billing.controller.js';
import { authenticate, requirePermission } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import { invoiceSchema, paymentSchema } from '../utils/schemas.js';

const router = Router();

router.use(authenticate);

// Patient routes (No strict permission required; validated by user ID)
router.get('/my-invoices', getMyInvoices);
router.post('/my-invoices/:id/pay', payMyInvoice);

router.post('/invoices', requirePermission('billing:invoice:create'), validateBody(invoiceSchema), createInvoice);
router.get('/invoices/:id', requirePermission('billing:invoice:read'), getInvoiceById);
router.post('/payments', requirePermission('billing:payment:create'), validateBody(paymentSchema), createPayment);
router.get('/payments', requirePermission('billing:payment:read'), listPayments);

export default router;
