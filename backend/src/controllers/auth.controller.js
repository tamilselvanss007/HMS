import bcrypt from 'bcrypt';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { badRequest } from '../utils/http.js';
import { loginSchema } from '../utils/schemas.js';
import { loginWithPassword, logoutUser, refreshSession } from '../services/auth.service.js';

export const getPublicDoctors = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT d.id, d.first_name, d.last_name, dep.name as department, s.name as specialty, d.consultation_fee
     FROM doctors d
     JOIN departments dep ON dep.id = d.department_id
     LEFT JOIN specialties s ON s.id = d.specialty_id
     WHERE d.id IN (SELECT id FROM users WHERE status = 'active')`
  );
  res.json({ data: rows });
});

function setRefreshCookie(res, token) {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

export const login = asyncHandler(async (req, res) => {
  const parsed = loginSchema.parse(req.body);
  const result = await loginWithPassword(parsed.emailOrPhone, parsed.password);
  setRefreshCookie(res, result.refreshToken);
  res.json({ accessToken: result.accessToken, user: result.user });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken || req.body.refreshToken;
  if (!token) {
    return res.status(401).json({ message: 'Missing refresh token' });
  }

  const result = await refreshSession(token);
  setRefreshCookie(res, result.refreshToken);
  res.json({ accessToken: result.accessToken, user: result.user });
});

export const logout = asyncHandler(async (req, res) => {
  await logoutUser(req.user.id);
  res.clearCookie('refreshToken');
  res.json({ message: 'Logged out' });
});

export const me = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT u.id, u.email, u.phone, r.name AS role
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.id = ?`,
    [req.user.id]
  );

  res.json({ user: rows[0] || null });
});

const doctorRegisterSchema = z.object({
  email: z.string().email(),
  phone: z.string().min(7).max(20).optional(),
  password: z.string().min(8),
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  gender: z.enum(['male', 'female', 'other']).optional(),
  dob: z.string().optional(),
  qualification: z.string().optional(),
  license_number: z.string().min(3),
  experience_years: z.number().int().nonnegative().optional(),
  consultation_fee: z.number().nonnegative().optional()
});

const patientRegisterSchema = z.object({
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  gender: z.enum(['male', 'female', 'other']).optional(),
  dob: z.string().optional(),
  phone: z.string().min(7).max(20).optional(),
  email: z.string().email().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  emergency_contact_name: z.string().optional(),
  emergency_contact_phone: z.string().optional(),
  blood_group: z.string().optional(),
  password: z.string().min(8),
  doctor_id: z.string().optional()
});

function generateMrn() {
  return `MRN-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
}

export const registerDoctor = asyncHandler(async (req, res) => {
  const data = doctorRegisterSchema.parse(req.body);
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [roleRows] = await conn.execute('SELECT id FROM roles WHERE name = ?', ['doctor']);
    if (!roleRows.length) {
      throw badRequest('Doctor role is not configured');
    }

    const [deptRows] = await conn.execute(
      `SELECT id FROM departments
       WHERE name = 'General Medicine'
       ORDER BY id
       LIMIT 1`
    );
    if (!deptRows.length) {
      throw badRequest('Default department not configured');
    }

    const passwordHash = await bcrypt.hash(data.password, env.bcryptRounds);
    const [userResult] = await conn.execute(
      `INSERT INTO users (email, phone, password_hash, role_id, status)
       VALUES (?, ?, ?, ?, 'active')`,
      [data.email, data.phone || null, passwordHash, roleRows[0].id]
    );

    const [specialtyRows] = await conn.execute(
      `SELECT id FROM specialties
       WHERE department_id = ?
       ORDER BY id
       LIMIT 1`,
      [deptRows[0].id]
    );

    await conn.execute(
      `INSERT INTO doctors
       (user_id, first_name, last_name, gender, dob, department_id, specialty_id, qualification, license_number, experience_years, consultation_fee)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userResult.insertId,
        data.first_name,
        data.last_name,
        data.gender || null,
        data.dob || null,
        deptRows[0].id,
        specialtyRows[0]?.id || null,
        data.qualification || null,
        data.license_number,
        data.experience_years || null,
        data.consultation_fee || null
      ]
    );

    await conn.commit();
    res.status(201).json({
      message: 'Doctor registered successfully',
      doctorEmail: data.email
    });
  } catch (err) {
    await conn.rollback();
    // Surface friendly duplicate-entry messages
    if (err.code === 'ER_DUP_ENTRY') {
      const raw = err.message || '';
      if (raw.includes('email'))          throw badRequest('A user with this email already exists.');
      if (raw.includes('phone'))          throw badRequest('A user with this phone number already exists.');
      if (raw.includes('license_number')) throw badRequest('A doctor with this license number already exists.');
      throw badRequest('Duplicate entry — please check your details.');
    }
    throw err;
  } finally {
    conn.release();
  }
});

export const registerPatient = asyncHandler(async (req, res) => {
  const data = patientRegisterSchema.parse(req.body);
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [roleRows] = await conn.execute('SELECT id FROM roles WHERE name = ?', ['patient']);
    if (!roleRows.length) throw badRequest('Patient role is not configured');

    const passwordHash = await bcrypt.hash(data.password, env.bcryptRounds);

    const [userResult] = await conn.execute(
      `INSERT INTO users (email, phone, password_hash, role_id, status) VALUES (?, ?, ?, ?, 'active')`,
      [data.email, data.phone || null, passwordHash, roleRows[0].id]
    );

    const [patientResult] = await conn.execute(
      `INSERT INTO patients
       (mrn, first_name, last_name, gender, dob, phone, email, address, city, state, zip,
        emergency_contact_name, emergency_contact_phone, blood_group)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        generateMrn(), data.first_name, data.last_name, data.gender || null, data.dob || null,
        data.phone || null, data.email || null, data.address || null, data.city || null,
        data.state || null, data.zip || null, data.emergency_contact_name || null,
        data.emergency_contact_phone || null, data.blood_group || null
      ]
    );

    await conn.execute(
      `INSERT INTO patient_users (user_id, patient_id) VALUES (?, ?)`,
      [userResult.insertId, patientResult.insertId]
    );

    if (data.doctor_id) {
      await conn.execute(
        `INSERT INTO doctor_patients (doctor_id, patient_id) VALUES (?, ?)`,
        [Number(data.doctor_id), patientResult.insertId]
      );
    }

    await conn.commit();
    res.status(201).json({
      message: 'Patient registered successfully. You can now login.',
      patientId: patientResult.insertId
    });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      const raw = err.message || '';
      if (raw.includes('email')) throw badRequest('A user with this email already exists.');
      if (raw.includes('phone')) throw badRequest('A user with this phone number already exists.');
      throw badRequest('Duplicate entry — please check your details.');
    }
    throw err;
  } finally {
    conn.release();
  }
});
