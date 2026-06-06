import { pool } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { writeAuditLog } from '../utils/audit.js';

export const getMyInvoices = asyncHandler(async (req, res) => {
  const [pu] = await pool.execute('SELECT patient_id FROM patient_users WHERE user_id = ?', [req.user.id]);
  if (!pu.length) return res.status(404).json({ message: 'Patient profile not found' });
  const patientId = pu[0].patient_id;

  const [rows] = await pool.execute('SELECT * FROM invoices WHERE patient_id = ? ORDER BY issued_at DESC', [patientId]);
  res.json({ data: rows });
});

export const payMyInvoice = asyncHandler(async (req, res) => {
  const [pu] = await pool.execute('SELECT patient_id FROM patient_users WHERE user_id = ?', [req.user.id]);
  if (!pu.length) return res.status(404).json({ message: 'Patient profile not found' });
  const patientId = pu[0].patient_id;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [invoiceRows] = await conn.execute('SELECT * FROM invoices WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!invoiceRows.length) return res.status(404).json({ message: 'Invoice not found' });
    
    const invoice = invoiceRows[0];
    if (invoice.patient_id !== patientId) return res.status(403).json({ message: 'Not authorized for this invoice' });
    
    const balance = Number(invoice.balance_amount);
    if (balance <= 0) return res.status(400).json({ message: 'Invoice is already fully paid.' });

    await conn.execute(
      `INSERT INTO payments (invoice_id, amount, payment_method, received_by_user_id) VALUES (?, ?, ?, ?)`,
      [invoice.id, balance, req.body.payment_method || 'online', req.user.id]
    );

    const newPaidAmount = Number(invoice.paid_amount) + balance;
    await conn.execute(
      `UPDATE invoices SET paid_amount = ?, balance_amount = 0, status = 'paid' WHERE id = ?`,
      [newPaidAmount, invoice.id]
    );

    await conn.commit();
    res.json({ message: 'Payment successful', status: 'paid' });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

function computeInvoiceTotals(items) {
  let total = 0;
  const normalized = items.map((item) => {
    const quantity = Number(item.quantity || 1);
    const unitPrice = Number(item.unit_price || 0);
    const lineTotal = Number((quantity * unitPrice).toFixed(2));
    total += lineTotal;
    return { ...item, quantity, unitPrice, lineTotal };
  });
  return { items: normalized, total: Number(total.toFixed(2)) };
}

function makeInvoiceNumber(id) {
  const y = new Date().getFullYear();
  return `INV-${y}-${String(id).padStart(6, '0')}`;
}

export const createInvoice = asyncHandler(async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { items, total } = computeInvoiceTotals(req.body.items);

    const [invoiceResult] = await conn.execute(
      `INSERT INTO invoices
       (invoice_number, patient_id, visit_id, appointment_id, status, total_amount, paid_amount, balance_amount, issued_by_user_id, issued_at, due_at)
       VALUES (?, ?, ?, ?, 'issued', ?, 0.00, ?, ?, CURRENT_TIMESTAMP(6), ?)`,
      ['TEMP', req.body.patient_id, req.body.visit_id || null, req.body.appointment_id || null, total, total, req.user.id, req.body.due_at || null]
    );

    const invoiceNumber = makeInvoiceNumber(invoiceResult.insertId);
    await conn.execute('UPDATE invoices SET invoice_number = ? WHERE id = ?', [invoiceNumber, invoiceResult.insertId]);

    for (const item of items) {
      await conn.execute(
        `INSERT INTO invoice_items
         (invoice_id, service_id, description, quantity, unit_price, line_total)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [invoiceResult.insertId, item.service_id || null, item.description, item.quantity, item.unitPrice, item.lineTotal]
      );
    }

    await conn.commit();

    await writeAuditLog({
      actorUserId: req.user.id,
      entity: 'invoices',
      entityId: invoiceResult.insertId,
      action: 'create',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(201).json({ id: invoiceResult.insertId, invoice_number: invoiceNumber, total_amount: total });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const getInvoiceById = asyncHandler(async (req, res) => {
  const [invoiceRows] = await pool.execute('SELECT * FROM invoices WHERE id = ?', [req.params.id]);
  if (!invoiceRows.length) {
    return res.status(404).json({ message: 'Invoice not found' });
  }

  const [items] = await pool.execute('SELECT * FROM invoice_items WHERE invoice_id = ?', [req.params.id]);
  const [payments] = await pool.execute('SELECT * FROM payments WHERE invoice_id = ? ORDER BY paid_at DESC', [req.params.id]);

  res.json({ invoice: invoiceRows[0], items, payments });
});

export const createPayment = asyncHandler(async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [invoiceRows] = await conn.execute('SELECT * FROM invoices WHERE id = ? FOR UPDATE', [req.body.invoice_id]);
    if (!invoiceRows.length) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const invoice = invoiceRows[0];
    const newPaidAmount = Number(invoice.paid_amount) + Number(req.body.amount);
    const balance = Number(invoice.total_amount) - newPaidAmount;
    const status = balance <= 0 ? 'paid' : 'partially_paid';

    const [paymentResult] = await conn.execute(
      `INSERT INTO payments
       (invoice_id, amount, payment_method, reference, received_by_user_id)
       VALUES (?, ?, ?, ?, ?)`,
      [req.body.invoice_id, req.body.amount, req.body.payment_method, req.body.reference || null, req.user.id]
    );

    await conn.execute(
      `UPDATE invoices
       SET paid_amount = ?, balance_amount = ?, status = ?
       WHERE id = ?`,
      [newPaidAmount, Math.max(balance, 0), status, req.body.invoice_id]
    );

    await conn.commit();
    res.status(201).json({ id: paymentResult.insertId, status, balance_amount: Math.max(balance, 0) });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const listPayments = asyncHandler(async (req, res) => {
  const invoiceId = req.query.invoice_id ? Number(req.query.invoice_id) : null;
  const [rows] = await pool.execute(
    `SELECT * FROM payments
     WHERE (? IS NULL OR invoice_id = ?)
     ORDER BY paid_at DESC
     LIMIT 200`,
    [invoiceId, invoiceId]
  );

  res.json({ data: rows });
});
