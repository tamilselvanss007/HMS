import { pool } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { writeAuditLog } from '../utils/audit.js';

export const enrollPatient = asyncHandler(async (req, res) => {
  if (req.user.role !== 'doctor') {
    return res.status(403).json({ message: 'Only doctors can enroll patients' });
  }

  const [docRows] = await pool.execute('SELECT id FROM doctors WHERE user_id = ?', [req.user.id]);
  if (!docRows.length) return res.status(404).json({ message: 'Doctor profile not found' });
  const doctorId = docRows[0].id;
  const patientId = req.params.id;

  await pool.execute(
    `INSERT INTO doctor_patients (doctor_id, patient_id) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE enrolled_at = CURRENT_TIMESTAMP(6)`,
    [doctorId, patientId]
  );
  res.json({ message: 'Patient enrolled successfully' });
});

export const getEnrolledPatients = asyncHandler(async (req, res) => {
  if (req.user.role !== 'doctor') {
    return res.status(403).json({ message: 'Only doctors can view enrolled patients' });
  }

  const [docRows] = await pool.execute('SELECT id FROM doctors WHERE user_id = ?', [req.user.id]);
  if (!docRows.length) return res.status(404).json({ message: 'Doctor profile not found' });
  const doctorId = docRows[0].id;

  const [rows] = await pool.execute(
    `SELECT p.*, dp.enrolled_at 
     FROM patients p
     JOIN doctor_patients dp ON dp.patient_id = p.id
     WHERE dp.doctor_id = ?
     ORDER BY dp.enrolled_at DESC`,
    [doctorId]
  );
  res.json({ data: rows });
});

// Receptionist / Admin assigns a doctor to a patient
export const assignDoctorToPatient = asyncHandler(async (req, res) => {
  const allowedRoles = ['receptionist', 'admin'];
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Only reception or admin staff can assign doctors.' });
  }

  const patientId = req.params.id;
  const { doctor_id } = req.body;
  if (!doctor_id) return res.status(400).json({ message: 'doctor_id is required' });

  await pool.execute(
    `INSERT INTO doctor_patients (doctor_id, patient_id)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE enrolled_at = CURRENT_TIMESTAMP(6)`,
    [Number(doctor_id), Number(patientId)]
  );

  res.json({ message: 'Doctor assigned to patient successfully.' });
});

function toDbPatient(body) {
  return {
    ...body,
    dob: body.dob || null,
    insurance_valid_till: body.insurance_valid_till || null
  };
}

export const createPatient = asyncHandler(async (req, res) => {
  const p = toDbPatient(req.body);
  const [result] = await pool.execute(
    `INSERT INTO patients
     (mrn, first_name, last_name, gender, dob, phone, email, address, city, state, zip, country,
      emergency_contact_name, emergency_contact_phone, blood_group, allergies, chronic_conditions,
      insurance_provider, insurance_policy_number, insurance_valid_till, created_by_user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      p.mrn,
      p.first_name,
      p.last_name,
      p.gender || null,
      p.dob,
      p.phone || null,
      p.email || null,
      p.address || null,
      p.city || null,
      p.state || null,
      p.zip || null,
      p.country || 'India',
      p.emergency_contact_name || null,
      p.emergency_contact_phone || null,
      p.blood_group || null,
      p.allergies || null,
      p.chronic_conditions || null,
      p.insurance_provider || null,
      p.insurance_policy_number || null,
      p.insurance_valid_till,
      req.user.id
    ]
  );

  await writeAuditLog({
    actorUserId: req.user.id,
    entity: 'patients',
    entityId: result.insertId,
    action: 'create',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  res.status(201).json({ id: result.insertId });
});

export const searchPatients = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').toString().trim();
  const limit = Math.min(Number(req.query.limit || 20), 100);

  const queryBase = `
    SELECT p.*, d.id AS assigned_doctor_id, d.first_name AS doc_first, d.last_name AS doc_last
    FROM patients p
    LEFT JOIN doctor_patients dp ON dp.patient_id = p.id
    LEFT JOIN doctors d ON d.id = dp.doctor_id
  `;

  const [rows] = q
    ? await pool.execute(
        `${queryBase}
         WHERE p.mrn LIKE ? OR p.first_name LIKE ? OR p.last_name LIKE ? OR p.phone LIKE ?
         GROUP BY p.id
         ORDER BY p.created_at DESC
         LIMIT ?`,
        [`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, limit]
      )
    : await pool.execute(
        `${queryBase}
         GROUP BY p.id
         ORDER BY p.created_at DESC
         LIMIT ?`,
        [limit]
      );

  res.json({ data: rows });
});

export const getPatientById = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute('SELECT * FROM patients WHERE id = ?', [req.params.id]);
  if (!rows.length) {
    return res.status(404).json({ message: 'Patient not found' });
  }
  res.json(rows[0]);
});

export const updatePatient = asyncHandler(async (req, res) => {
  const p = toDbPatient(req.body);
  const [result] = await pool.execute(
    `UPDATE patients
     SET mrn = ?, first_name = ?, last_name = ?, gender = ?, dob = ?, phone = ?, email = ?,
         address = ?, city = ?, state = ?, zip = ?, country = ?, emergency_contact_name = ?,
         emergency_contact_phone = ?, blood_group = ?, allergies = ?, chronic_conditions = ?,
         insurance_provider = ?, insurance_policy_number = ?, insurance_valid_till = ?
     WHERE id = ?`,
    [
      p.mrn,
      p.first_name,
      p.last_name,
      p.gender || null,
      p.dob,
      p.phone || null,
      p.email || null,
      p.address || null,
      p.city || null,
      p.state || null,
      p.zip || null,
      p.country || 'India',
      p.emergency_contact_name || null,
      p.emergency_contact_phone || null,
      p.blood_group || null,
      p.allergies || null,
      p.chronic_conditions || null,
      p.insurance_provider || null,
      p.insurance_policy_number || null,
      p.insurance_valid_till,
      req.params.id
    ]
  );

  if (!result.affectedRows) {
    return res.status(404).json({ message: 'Patient not found' });
  }

  await writeAuditLog({
    actorUserId: req.user.id,
    entity: 'patients',
    entityId: Number(req.params.id),
    action: 'update',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  res.json({ message: 'Patient updated' });
});
