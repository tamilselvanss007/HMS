import bcrypt from 'bcrypt';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';

async function upsertUser({ email, phone, password, roleName, profile }) {
  const [roleRows] = await pool.execute('SELECT id FROM roles WHERE name = ?', [roleName]);
  if (!roleRows.length) {
    throw new Error(`Missing role: ${roleName}`);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  await pool.execute(
    `INSERT INTO users (email, phone, password_hash, role_id, status)
     VALUES (?, ?, ?, ?, 'active')
     ON DUPLICATE KEY UPDATE
       phone = VALUES(phone),
       password_hash = VALUES(password_hash),
       role_id = VALUES(role_id),
       status = 'active'`,
    [email, phone || null, passwordHash, roleRows[0].id]
  );

  const [userRows] = await pool.execute('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
  const userId = userRows[0].id;

  if (roleName === 'doctor') {
    await pool.execute(
      `INSERT INTO doctors
       (user_id, first_name, last_name, department_id, specialty_id, qualification, license_number, experience_years, consultation_fee)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         first_name = VALUES(first_name),
         last_name = VALUES(last_name),
         department_id = VALUES(department_id),
         specialty_id = VALUES(specialty_id),
         qualification = VALUES(qualification),
         license_number = VALUES(license_number),
         experience_years = VALUES(experience_years),
         consultation_fee = VALUES(consultation_fee)`,
      [
        userId,
        profile.first_name,
        profile.last_name,
        profile.department_id,
        profile.specialty_id,
        profile.qualification,
        profile.license_number,
        profile.experience_years,
        profile.consultation_fee
      ]
    );
  }

  if (roleName === 'receptionist') {
    await pool.execute(
      `INSERT INTO receptionists
       (user_id, first_name, last_name, department_id, employee_code)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         first_name = VALUES(first_name),
         last_name = VALUES(last_name),
         department_id = VALUES(department_id),
         employee_code = VALUES(employee_code)`,
      [userId, profile.first_name, profile.last_name, profile.department_id || null, profile.employee_code || null]
    );
  }

  return userId;
}

async function seed() {
  const [deptRows] = await pool.execute(`SELECT id FROM departments WHERE name = 'General Medicine' LIMIT 1`);
  const departmentId = deptRows[0]?.id || null;

  const [specRows] = await pool.execute(
    `SELECT id FROM specialties WHERE name = 'General Physician' LIMIT 1`
  );
  const specialtyId = specRows[0]?.id || null;

  await upsertUser({
    email: 'admin@hms.local',
    phone: '9000000001',
    password: 'Admin@123',
    roleName: 'admin',
    profile: {}
  });

  await upsertUser({
    email: 'doctor@hms.local',
    phone: '9000000002',
    password: 'Doctor@123',
    roleName: 'doctor',
    profile: {
      first_name: 'Anita',
      last_name: 'Sharma',
      department_id: departmentId,
      specialty_id: specialtyId,
      qualification: 'MBBS, MD',
      license_number: 'DOC-HMS-1001',
      experience_years: 8,
      consultation_fee: 500
    }
  });

  await upsertUser({
    email: 'reception@hms.local',
    phone: '9000000003',
    password: 'Reception@123',
    roleName: 'receptionist',
    profile: {
      first_name: 'Meena',
      last_name: 'Patel',
      department_id: departmentId,
      employee_code: 'REC-1001'
    }
  });

  // eslint-disable-next-line no-console
  console.log('Seed users created/updated successfully');
}

seed()
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
