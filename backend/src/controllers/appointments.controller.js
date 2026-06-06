import { z } from 'zod';
import { pool } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { writeAuditLog } from '../utils/audit.js';

const statusSchema = z.object({
  status: z.enum(['scheduled', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'])
});

export const createAppointment = asyncHandler(async (req, res) => {
  const body = req.body;
  const [result] = await pool.execute(
    `INSERT INTO appointments
     (patient_id, doctor_id, department_id, scheduled_at, duration_minutes, reason, notes, booked_by_user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      body.patient_id,
      body.doctor_id,
      body.department_id,
      body.scheduled_at,
      body.duration_minutes || 30,
      body.reason || null,
      body.notes || null,
      req.user.id
    ]
  );

  await writeAuditLog({
    actorUserId: req.user.id,
    entity: 'appointments',
    entityId: result.insertId,
    action: 'create',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  res.status(201).json({ id: result.insertId });
});

export const listAppointments = asyncHandler(async (req, res) => {
  const from = req.query.from?.toString();
  const to = req.query.to?.toString();
  const doctorId = req.query.doctor_id ? Number(req.query.doctor_id) : null;

  const sql = `SELECT a.*, p.first_name AS patient_first_name, p.last_name AS patient_last_name,
                      d.first_name AS doctor_first_name, d.last_name AS doctor_last_name
               FROM appointments a
               JOIN patients p ON p.id = a.patient_id
               JOIN doctors d ON d.id = a.doctor_id
               WHERE (? IS NULL OR a.scheduled_at >= ?)
                 AND (? IS NULL OR a.scheduled_at <= ?)
                 AND (? IS NULL OR a.doctor_id = ?)
               ORDER BY a.scheduled_at DESC
               LIMIT 200`;

  const [rows] = await pool.execute(sql, [from || null, from || null, to || null, to || null, doctorId, doctorId]);
  res.json({ data: rows });
});

export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const data = statusSchema.parse(req.body);
  const [result] = await pool.execute('UPDATE appointments SET status = ? WHERE id = ?', [data.status, req.params.id]);

  if (!result.affectedRows) {
    return res.status(404).json({ message: 'Appointment not found' });
  }

  await writeAuditLog({
    actorUserId: req.user.id,
    entity: 'appointments',
    entityId: Number(req.params.id),
    action: `status:${data.status}`,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  res.json({ message: 'Appointment status updated' });
});
