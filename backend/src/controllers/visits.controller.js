import { pool } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { writeAuditLog } from '../utils/audit.js';

export const createVisit = asyncHandler(async (req, res) => {
  const body = req.body;
  const [result] = await pool.execute(
    `INSERT INTO visits
     (appointment_id, patient_id, doctor_id, check_in_at, chief_complaint, status)
     VALUES (?, ?, ?, CURRENT_TIMESTAMP(6), ?, 'open')`,
    [body.appointment_id || null, body.patient_id, body.doctor_id, body.chief_complaint || null]
  );

  await writeAuditLog({
    actorUserId: req.user.id,
    entity: 'visits',
    entityId: result.insertId,
    action: 'create',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  res.status(201).json({ id: result.insertId });
});

export const updateVisit = asyncHandler(async (req, res) => {
  const b = req.body;
  const [result] = await pool.execute(
    `UPDATE visits
     SET chief_complaint = COALESCE(?, chief_complaint),
         vitals_height_cm = COALESCE(?, vitals_height_cm),
         vitals_weight_kg = COALESCE(?, vitals_weight_kg),
         vitals_temp_c = COALESCE(?, vitals_temp_c),
         vitals_bp_systolic = COALESCE(?, vitals_bp_systolic),
         vitals_bp_diastolic = COALESCE(?, vitals_bp_diastolic),
         vitals_pulse_bpm = COALESCE(?, vitals_pulse_bpm),
         vitals_spo2 = COALESCE(?, vitals_spo2),
         check_out_at = CASE WHEN ? = true THEN CURRENT_TIMESTAMP(6) ELSE check_out_at END,
         status = CASE WHEN ? = true THEN 'closed' ELSE status END
     WHERE id = ?`,
    [
      b.chief_complaint,
      b.vitals_height_cm,
      b.vitals_weight_kg,
      b.vitals_temp_c,
      b.vitals_bp_systolic,
      b.vitals_bp_diastolic,
      b.vitals_pulse_bpm,
      b.vitals_spo2,
      Boolean(b.check_out),
      Boolean(b.check_out),
      req.params.id
    ]
  );

  if (!result.affectedRows) {
    return res.status(404).json({ message: 'Visit not found' });
  }

  res.json({ message: 'Visit updated' });
});

export const addDiagnosis = asyncHandler(async (req, res) => {
  const [visitRows] = await pool.execute('SELECT doctor_id FROM visits WHERE id = ?', [req.body.visit_id]);
  if (!visitRows.length) {
    return res.status(404).json({ message: 'Visit not found' });
  }

  const [result] = await pool.execute(
    `INSERT INTO diagnoses (visit_id, doctor_id, icd_code, diagnosis, notes)
     VALUES (?, ?, ?, ?, ?)`,
    [req.body.visit_id, visitRows[0].doctor_id, req.body.icd_code || null, req.body.diagnosis, req.body.notes || null]
  );

  await writeAuditLog({
    actorUserId: req.user.id,
    entity: 'diagnoses',
    entityId: result.insertId,
    action: 'create',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  res.status(201).json({ id: result.insertId });
});

export const addPrescription = asyncHandler(async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [visitRows] = await conn.execute('SELECT doctor_id FROM visits WHERE id = ?', [req.body.visit_id]);
    if (!visitRows.length) {
      return res.status(404).json({ message: 'Visit not found' });
    }

    const [prescriptionResult] = await conn.execute(
      `INSERT INTO prescriptions (visit_id, doctor_id, notes)
       VALUES (?, ?, ?)`,
      [req.body.visit_id, visitRows[0].doctor_id, req.body.notes || null]
    );

    for (const item of req.body.items) {
      await conn.execute(
        `INSERT INTO prescription_items
         (prescription_id, medicine_name, dosage, frequency, duration, instructions)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          prescriptionResult.insertId,
          item.medicine_name,
          item.dosage || null,
          item.frequency || null,
          item.duration || null,
          item.instructions || null
        ]
      );
    }

    await conn.commit();
    res.status(201).json({ id: prescriptionResult.insertId });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const addClinicalNote = asyncHandler(async (req, res) => {
  const [visitRows] = await pool.execute('SELECT doctor_id FROM visits WHERE id = ?', [req.body.visit_id]);
  if (!visitRows.length) {
    return res.status(404).json({ message: 'Visit not found' });
  }

  const [result] = await pool.execute(
    `INSERT INTO clinical_notes (visit_id, doctor_id, note_type, content)
     VALUES (?, ?, ?, ?)`,
    [req.body.visit_id, visitRows[0].doctor_id, req.body.note_type || null, req.body.content]
  );

  res.status(201).json({ id: result.insertId });
});

export const getVisitDetails = asyncHandler(async (req, res) => {
  const [visitRows] = await pool.execute('SELECT * FROM visits WHERE id = ?', [req.params.id]);
  if (!visitRows.length) {
    return res.status(404).json({ message: 'Visit not found' });
  }

  const visitId = req.params.id;
  const [diagnoses] = await pool.execute('SELECT * FROM diagnoses WHERE visit_id = ? ORDER BY created_at DESC', [visitId]);
  const [prescriptions] = await pool.execute('SELECT * FROM prescriptions WHERE visit_id = ? ORDER BY created_at DESC', [visitId]);
  const [prescriptionItems] = await pool.execute(
    `SELECT pi.*
     FROM prescription_items pi
     JOIN prescriptions p ON p.id = pi.prescription_id
     WHERE p.visit_id = ?`,
    [visitId]
  );
  const [notes] = await pool.execute('SELECT * FROM clinical_notes WHERE visit_id = ? ORDER BY created_at DESC', [visitId]);

  res.json({
    visit: visitRows[0],
    diagnoses,
    prescriptions,
    prescriptionItems,
    notes
  });
});
