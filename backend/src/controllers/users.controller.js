import bcrypt from 'bcrypt';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { badRequest } from '../utils/http.js';

const createUserSchema = z.object({
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8),
  role: z.enum(['doctor', 'receptionist']),
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  gender: z.enum(['male', 'female', 'other']).optional(),
  dob: z.string().optional(),
  department_id: z.number().int().positive().optional(),
  specialty_id: z.number().int().positive().optional(),
  qualification: z.string().optional(),
  license_number: z.string().optional(),
  experience_years: z.number().int().nonnegative().optional(),
  consultation_fee: z.number().nonnegative().optional(),
  employee_code: z.string().optional()
});

export const createUser = asyncHandler(async (req, res) => {
  const data = createUserSchema.parse(req.body);
  const [roles] = await pool.execute('SELECT id, name FROM roles WHERE name = ?', [data.role]);
  if (!roles.length) {
    throw badRequest('Role not found');
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const passwordHash = await bcrypt.hash(data.password, env.bcryptRounds);
    const [userResult] = await conn.execute(
      `INSERT INTO users (email, phone, password_hash, role_id, status)
       VALUES (?, ?, ?, ?, 'active')`,
      [data.email, data.phone || null, passwordHash, roles[0].id]
    );

    if (data.role === 'doctor') {
      if (!data.department_id) {
        throw badRequest('department_id is required for doctor');
      }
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
          data.department_id,
          data.specialty_id || null,
          data.qualification || null,
          data.license_number || null,
          data.experience_years || null,
          data.consultation_fee || null
        ]
      );
    }

    if (data.role === 'receptionist') {
      await conn.execute(
        `INSERT INTO receptionists
         (user_id, first_name, last_name, gender, dob, department_id, employee_code)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          userResult.insertId,
          data.first_name,
          data.last_name,
          data.gender || null,
          data.dob || null,
          data.department_id || null,
          data.employee_code || null
        ]
      );
    }

    await conn.commit();
    res.status(201).json({ id: userResult.insertId, role: data.role, email: data.email });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const listDoctors = asyncHandler(async (_req, res) => {
  const [rows] = await pool.execute(
    `SELECT d.id, d.first_name, d.last_name, d.department_id, d.specialty_id, d.consultation_fee,
            u.id AS user_id, u.email, u.phone, u.status
     FROM doctors d
     JOIN users u ON u.id = d.user_id
     ORDER BY d.first_name, d.last_name`
  );

  res.json({ data: rows });
});
