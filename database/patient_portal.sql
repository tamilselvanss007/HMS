-- ================================================================
--  HMS Patient Portal — Schema Additions & Seed Data
--  Run this AFTER schema.sql and seed.sql
-- ================================================================
USE hospital_db;

-- 1. Add 'patient' role
INSERT IGNORE INTO roles (name, description)
VALUES ('patient', 'Self-registered patient with portal access');

-- 2. Link table: ties a patients row to a users row (portal login)
CREATE TABLE IF NOT EXISTS patient_users (
  patient_id BIGINT UNSIGNED NOT NULL,
  user_id    BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (patient_id),
  UNIQUE KEY uq_pu_user (user_id),
  FOREIGN KEY fk_pu_patient (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY fk_pu_user    (user_id)    REFERENCES users(id)    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Doctor<->Patient enrollment tracking
CREATE TABLE IF NOT EXISTS doctor_patients (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  doctor_id  BIGINT UNSIGNED NOT NULL,
  patient_id BIGINT UNSIGNED NOT NULL,
  enrolled_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  notes      TEXT NULL,
  UNIQUE KEY uq_dp (doctor_id, patient_id),
  FOREIGN KEY fk_dp_doctor  (doctor_id)  REFERENCES doctors(id)   ON DELETE CASCADE,
  FOREIGN KEY fk_dp_patient (patient_id) REFERENCES patients(id)  ON DELETE CASCADE,
  INDEX idx_dp_doctor  (doctor_id),
  INDEX idx_dp_patient (patient_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Patient role permissions
INSERT IGNORE INTO permissions (code, name, description) VALUES
  ('patient:self:read',   'Read own profile',  'Patient views own data'),
  ('patient:self:update', 'Update own profile', 'Patient updates own data'),
  ('doctor:list',         'List doctors',       'Patient can browse available doctors'),
  ('appointment:self',    'Own appointments',   'Patient sees own appointments');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.name = 'patient'
  AND p.code IN ('patient:self:read','patient:self:update','doctor:list','appointment:self');

-- ================================================================
--  5. Seed 5 demo patients WITH portal login accounts
--  Password for all: Patient@123
--  (bcrypt hash of 'Patient@123' with 12 rounds)
-- ================================================================
SET @patient_role_id = (SELECT id FROM roles WHERE name='patient' LIMIT 1);
SET @dept_id = (SELECT id FROM departments WHERE name='General Medicine' LIMIT 1);

-- Patient users
INSERT IGNORE INTO users (email, phone, password_hash, role_id, status) VALUES
('john.doe@patient.local',    '9100000001', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtG2xFbv5lE7RqPCyP7E6fGqT0v2', @patient_role_id, 'active'),
('jane.smith@patient.local',  '9100000002', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtG2xFbv5lE7RqPCyP7E6fGqT0v2', @patient_role_id, 'active'),
('robert.b@patient.local',    '9100000003', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtG2xFbv5lE7RqPCyP7E6fGqT0v2', @patient_role_id, 'active'),
('emily.d@patient.local',     '9100000004', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtG2xFbv5lE7RqPCyP7E6fGqT0v2', @patient_role_id, 'active'),
('michael.w@patient.local',   '9100000005', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtG2xFbv5lE7RqPCyP7E6fGqT0v2', @patient_role_id, 'active');

-- Patient profile records
INSERT IGNORE INTO patients (mrn, first_name, last_name, gender, dob, phone, email, blood_group, city) VALUES
('MRN-P001', 'John',    'Doe',    'male',   '1985-04-12', '9100000001', 'john.doe@patient.local',  'O+', 'Chennai'),
('MRN-P002', 'Jane',    'Smith',  'female', '1990-08-25', '9100000002', 'jane.smith@patient.local', 'A+', 'Bangalore'),
('MRN-P003', 'Robert',  'Brown',  'male',   '1975-11-03', '9100000003', 'robert.b@patient.local',  'B-', 'Mumbai'),
('MRN-P004', 'Emily',   'Davis',  'female', '2000-01-15', '9100000004', 'emily.d@patient.local',   'AB+','Hyderabad'),
('MRN-P005', 'Michael', 'Wilson', 'male',   '1988-06-30', '9100000005', 'michael.w@patient.local', 'O-', 'Delhi');

-- Link patients to their portal users
INSERT IGNORE INTO patient_users (patient_id, user_id)
SELECT p.id, u.id FROM patients p JOIN users u ON u.email = p.email
WHERE p.mrn IN ('MRN-P001','MRN-P002','MRN-P003','MRN-P004','MRN-P005');

-- ================================================================
--  NOTE: The bcrypt hash above is for 'Patient@123'
--  If it doesn't work, run the backend seed script which will
--  regenerate correct hashes:  npm run seed:patients
-- ================================================================
