/**
 * Seeds 5 demo patient portal accounts with correct bcrypt hashes.
 * Run: node src/utils/seedPatients.js
 */
import bcrypt from 'bcrypt';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';

const PATIENT_PASSWORD = 'Patient@123';

const DEMO_PATIENTS = [
  { email: 'john.doe@patient.local',   phone: '9100000001', mrn: 'MRN-P001', first_name: 'John',    last_name: 'Doe',    gender: 'male',   dob: '1985-04-12', blood_group: 'O+',  city: 'Chennai' },
  { email: 'jane.smith@patient.local', phone: '9100000002', mrn: 'MRN-P002', first_name: 'Jane',    last_name: 'Smith',  gender: 'female', dob: '1990-08-25', blood_group: 'A+',  city: 'Bangalore' },
  { email: 'robert.b@patient.local',   phone: '9100000003', mrn: 'MRN-P003', first_name: 'Robert',  last_name: 'Brown',  gender: 'male',   dob: '1975-11-03', blood_group: 'B-',  city: 'Mumbai' },
  { email: 'emily.d@patient.local',    phone: '9100000004', mrn: 'MRN-P004', first_name: 'Emily',   last_name: 'Davis',  gender: 'female', dob: '2000-01-15', blood_group: 'AB+', city: 'Hyderabad' },
  { email: 'michael.w@patient.local',  phone: '9100000005', mrn: 'MRN-P005', first_name: 'Michael', last_name: 'Wilson', gender: 'male',   dob: '1988-06-30', blood_group: 'O-',  city: 'Delhi' },
];

async function seedPatients() {
  console.log('\n🏥  Seeding Patient Portal Accounts\n' + '─'.repeat(50));

  const hash = await bcrypt.hash(PATIENT_PASSWORD, env.bcryptRounds);
  const [roleRows] = await pool.execute("SELECT id FROM roles WHERE name = 'patient' LIMIT 1");
  if (!roleRows.length) throw new Error("'patient' role not found — run patient_portal.sql first");
  const roleId = roleRows[0].id;

  for (const p of DEMO_PATIENTS) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Upsert user
      await conn.execute(
        `INSERT INTO users (email, phone, password_hash, role_id, status)
         VALUES (?, ?, ?, ?, 'active')
         ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), status = 'active'`,
        [p.email, p.phone, hash, roleId]
      );
      const [[userRow]] = await conn.execute('SELECT id FROM users WHERE email = ? LIMIT 1', [p.email]);

      // Upsert patient record
      await conn.execute(
        `INSERT INTO patients (mrn, first_name, last_name, gender, dob, phone, email, blood_group, city)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE first_name=VALUES(first_name), last_name=VALUES(last_name),
           gender=VALUES(gender), dob=VALUES(dob), phone=VALUES(phone),
           email=VALUES(email), blood_group=VALUES(blood_group), city=VALUES(city)`,
        [p.mrn, p.first_name, p.last_name, p.gender, p.dob, p.phone, p.email, p.blood_group, p.city]
      );
      const [[patRow]] = await conn.execute('SELECT id FROM patients WHERE mrn = ? LIMIT 1', [p.mrn]);

      // Link patient → user
      await conn.execute(
        `INSERT IGNORE INTO patient_users (patient_id, user_id) VALUES (?, ?)`,
        [patRow.id, userRow.id]
      );

      await conn.commit();
      console.log(`✅  ${p.email}  (${p.mrn})`);
    } catch (err) {
      await conn.rollback();
      console.error(`❌  ${p.email}:`, err.message);
    } finally {
      conn.release();
    }
  }

  console.log('\n' + '─'.repeat(50));
  console.log(`✅  Done! Login with any patient email and password: ${PATIENT_PASSWORD}\n`);
}

seedPatients()
  .catch(err => { console.error(err); process.exitCode = 1; })
  .finally(() => pool.end());
