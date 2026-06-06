USE hospital_db;

INSERT INTO roles (name, description)
VALUES
  ('admin', 'System administrator'),
  ('receptionist', 'Front desk and billing operations'),
  ('doctor', 'Clinical care provider')
ON DUPLICATE KEY UPDATE description = VALUES(description);

INSERT INTO permissions (code, name, description)
VALUES
  ('users:create', 'Create users', 'Create new system users'),
  ('users:read', 'Read users', 'Read user profiles'),
  ('users:update', 'Update users', 'Update user details'),
  ('users:delete', 'Delete users', 'Delete users from system'),
  ('patient:create', 'Create patient', 'Register patients'),
  ('patient:read', 'Read patient', 'View patient data'),
  ('patient:update', 'Update patient', 'Edit patient demographics'),
  ('patient:search', 'Search patients', 'Search patients by MRN/name'),
  ('appointment:create', 'Create appointment', 'Book appointments'),
  ('appointment:read', 'Read appointment', 'View appointments'),
  ('appointment:update', 'Update appointment', 'Reschedule appointments'),
  ('appointment:cancel', 'Cancel appointment', 'Cancel appointments'),
  ('visit:create', 'Create visit', 'Check-in visits'),
  ('visit:read', 'Read visit', 'Read visit details'),
  ('visit:update', 'Update visit', 'Update visit lifecycle and vitals'),
  ('clinical:diagnosis:create', 'Create diagnosis', 'Add diagnosis in visit'),
  ('clinical:prescription:create', 'Create prescription', 'Add prescription in visit'),
  ('clinical:notes:create', 'Create clinical note', 'Add clinical notes'),
  ('clinical:read', 'Read clinical', 'Read clinical data'),
  ('billing:invoice:create', 'Create invoice', 'Create invoice for patient'),
  ('billing:invoice:read', 'Read invoices', 'Read invoice details'),
  ('billing:invoice:update', 'Update invoice', 'Modify invoice metadata'),
  ('billing:payment:create', 'Create payment', 'Accept payments'),
  ('billing:payment:read', 'Read payments', 'Read payment history'),
  ('reports:daily', 'Daily reports', 'View daily summary reports'),
  ('audit:read', 'Read audit logs', 'View audit events'),
  ('department:manage', 'Manage departments', 'CRUD for departments and specialties'),
  ('service:manage', 'Manage services', 'CRUD for billing services')
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description);

INSERT IGNORE INTO departments (name, description)
VALUES ('General Medicine', 'Primary care and general consultation');

INSERT IGNORE INTO specialties (department_id, name, description)
SELECT d.id, 'General Physician', 'General medicine specialist'
FROM departments d WHERE d.name = 'General Medicine';

-- Role to permission mapping
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p
WHERE r.name = 'admin';

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p
WHERE r.name = 'receptionist'
  AND p.code IN (
    'patient:create','patient:read','patient:update','patient:search',
    'appointment:create','appointment:read','appointment:update','appointment:cancel',
    'visit:create','visit:read','visit:update',
    'billing:invoice:create','billing:invoice:read','billing:invoice:update',
    'billing:payment:create','billing:payment:read','reports:daily'
  );

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p
WHERE r.name = 'doctor'
  AND p.code IN (
    'patient:read','patient:search',
    'appointment:read',
    'visit:read','visit:update',
    'clinical:diagnosis:create','clinical:prescription:create','clinical:notes:create','clinical:read',
    'billing:invoice:read','billing:payment:read','reports:daily'
  );

INSERT IGNORE INTO services (name, department_id, price, description)
SELECT 'General Consultation', d.id, 500.00, 'Standard OP consultation'
FROM departments d
WHERE d.name = 'General Medicine';

-- Users and profile records with bcrypt hashes are created by backend seed script:
-- backend/src/utils/seedData.js
