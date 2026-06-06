import { z } from 'zod';

export const loginSchema = z.object({
  emailOrPhone: z.string().min(3),
  password: z.string().min(8)
});

export const resetRequestSchema = z.object({
  email: z.string().email()
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  newPassword: z
    .string()
    .min(8)
    .regex(/[A-Z]/, 'Must include one uppercase letter')
    .regex(/[a-z]/, 'Must include one lowercase letter')
    .regex(/[0-9]/, 'Must include one digit')
    .regex(/[^A-Za-z0-9]/, 'Must include one special character')
});

export const patientSchema = z.object({
  mrn: z.string().min(3),
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  gender: z.enum(['male', 'female', 'other']).optional(),
  dob: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  country: z.string().optional(),
  emergency_contact_name: z.string().optional(),
  emergency_contact_phone: z.string().optional(),
  blood_group: z.string().optional(),
  allergies: z.string().optional(),
  chronic_conditions: z.string().optional(),
  insurance_provider: z.string().optional(),
  insurance_policy_number: z.string().optional(),
  insurance_valid_till: z.string().optional()
});

export const appointmentSchema = z.object({
  patient_id: z.number().int().positive(),
  doctor_id: z.number().int().positive(),
  department_id: z.number().int().positive(),
  scheduled_at: z.string().min(5),
  duration_minutes: z.number().int().min(5).max(180).default(30),
  reason: z.string().optional(),
  notes: z.string().optional()
});

export const visitSchema = z.object({
  appointment_id: z.number().int().positive().optional(),
  patient_id: z.number().int().positive(),
  doctor_id: z.number().int().positive(),
  chief_complaint: z.string().optional()
});

export const visitUpdateSchema = z.object({
  check_out: z.boolean().optional(),
  chief_complaint: z.string().optional(),
  vitals_height_cm: z.number().optional(),
  vitals_weight_kg: z.number().optional(),
  vitals_temp_c: z.number().optional(),
  vitals_bp_systolic: z.number().int().optional(),
  vitals_bp_diastolic: z.number().int().optional(),
  vitals_pulse_bpm: z.number().int().optional(),
  vitals_spo2: z.number().optional()
});

export const diagnosisSchema = z.object({
  visit_id: z.number().int().positive(),
  icd_code: z.string().optional(),
  diagnosis: z.string().min(2),
  notes: z.string().optional()
});

export const prescriptionSchema = z.object({
  visit_id: z.number().int().positive(),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        medicine_name: z.string().min(2),
        dosage: z.string().optional(),
        frequency: z.string().optional(),
        duration: z.string().optional(),
        instructions: z.string().optional()
      })
    )
    .min(1)
});

export const clinicalNoteSchema = z.object({
  visit_id: z.number().int().positive(),
  note_type: z.string().optional(),
  content: z.string().min(3)
});

export const invoiceSchema = z.object({
  patient_id: z.number().int().positive(),
  visit_id: z.number().int().positive().optional(),
  appointment_id: z.number().int().positive().optional(),
  due_at: z.string().optional(),
  items: z
    .array(
      z.object({
        service_id: z.number().int().positive().optional(),
        description: z.string().min(2),
        quantity: z.number().positive(),
        unit_price: z.number().nonnegative()
      })
    )
    .min(1)
});

export const paymentSchema = z.object({
  invoice_id: z.number().int().positive(),
  amount: z.number().positive(),
  payment_method: z.enum(['cash', 'card', 'upi', 'netbanking', 'insurance', 'other']),
  reference: z.string().optional()
});
