import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

/* ─── icon helpers (inline SVG, no dependencies) ─── */
function Icon({ d, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const EyeOpen  = () => <Icon d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />;
const EyeClosed = () => <Icon d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22" />;

function PasswordInput({ id, value, onChange, placeholder = 'password', required }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw-wrap">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        autoComplete="new-password"
      />
      <button type="button" className="pw-toggle" onClick={() => setShow(s => !s)}>
        {show ? <EyeClosed /> : <EyeOpen />}
      </button>
    </div>
  );
}

/* ─── field component ─── */
function Field({ label, required, children }) {
  return (
    <div className="field-wrap">
      <label>
        {label}{required && <span className="req-star">*</span>}
      </label>
      {children}
    </div>
  );
}

/* ─── initial form states ─── */
const INIT_DOCTOR = {
  first_name: '', last_name: '', email: '', phone: '',
  password: '', confirm_password: '',
  gender: '', dob: '',
  license_number: '', qualification: '',
  experience_years: '', consultation_fee: ''
};

const INIT_PATIENT = {
  first_name: '', last_name: '', phone: '', email: '', password: '',
  gender: '', dob: '', blood_group: '', doctor_id: '',
  address: '', city: '', state: '', zip: '',
  emergency_contact_name: '', emergency_contact_phone: ''
};

/* ═══════════════════ MAIN COMPONENT ═══════════════════ */
export default function LoginPage() {
  const navigate = useNavigate();
  const { login, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [mode, setMode] = useState('login');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Helper to show top-right toast pop message
  function showToast(msg, type = 'info') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }

  const [doctorForm, setDoctorForm] = useState(INIT_DOCTOR);
  const [patientForm, setPatientForm] = useState(INIT_PATIENT);
  const [publicDoctors, setPublicDoctors] = useState([]);
  const [selectedTreatment, setSelectedTreatment] = useState('');

  // Comprehensive static treatments merged with any dynamic ones from the db
  const standardTreatments = [
    'General Medicine', 'Cardiology', 'Dermatology', 'Neurology',
    'Orthopedics', 'Pediatrics', 'Psychiatry', 'Gastroenterology',
    'Oncology', 'Dental', 'Ophthalmology', 'ENT', 'Gynecology', 'Urology'
  ];
  const dynamicTreatments = publicDoctors.map(d => d.specialty || d.department).filter(Boolean);
  const availableTreatments = [...new Set([...standardTreatments, ...dynamicTreatments])].sort();

  const filteredDoctors = selectedTreatment 
    ? publicDoctors.filter(d => (d.specialty || d.department) === selectedTreatment)
    : publicDoctors;

  // Fetch doctors when page loads so patient registration has them ready
  useEffect(() => {
    api.get('/auth/doctors').then(res => setPublicDoctors(res.data.data || [])).catch(() => {});
  }, []);

  /* ── helpers ── */
  function switchMode(next) { setMode(next); setError(''); setSuccess(''); }
  function setD(field) { return e => setDoctorForm(f => ({ ...f, [field]: e.target.value })); }
  function setP(field) { return e => setPatientForm(f => ({ ...f, [field]: e.target.value })); }

  function apiError(err) {
    const msg = err?.response?.data?.message;
    if (msg) return msg;
    const issues = err?.response?.data?.errors;
    if (issues?.length) return issues.map(i => i.message).join(' · ');
    return 'Something went wrong. Please try again.';
  }

  /* ── login ── */
  async function onLogin(e) {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      const user = await login(emailOrPhone, password);
      if (user.role === 'admin') navigate('/dashboard/admin');
      else if (user.role === 'doctor') navigate('/dashboard/doctor');
      else if (user.role === 'patient') navigate('/dashboard/patient');
      else navigate('/dashboard/receptionist');
    } catch (err) {
      setError(apiError(err));
    }
  }

  /* ── register doctor ── */
  async function onRegisterDoctor(e) {
    e.preventDefault();
    setError(''); setSuccess('');

    // Client-side checks
    if (doctorForm.password !== doctorForm.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    if (doctorForm.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        first_name: doctorForm.first_name,
        last_name: doctorForm.last_name,
        email: doctorForm.email,
        phone: doctorForm.phone || undefined,
        password: doctorForm.password,
        gender: doctorForm.gender || undefined,
        dob: doctorForm.dob || undefined,
        license_number: doctorForm.license_number,
        qualification: doctorForm.qualification || undefined,
        experience_years: doctorForm.experience_years ? Number(doctorForm.experience_years) : undefined,
        consultation_fee: doctorForm.consultation_fee ? Number(doctorForm.consultation_fee) : undefined
      };

      const res = await api.post('/auth/register/doctor', payload);
      setSuccess(`✓ ${res.data.message || 'Doctor registered!'} You can now log in with ${doctorForm.email}`);
      setDoctorForm(INIT_DOCTOR);
      setTimeout(() => switchMode('login'), 3000);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  /* ── register patient ── */
  async function onRegisterPatient(e) {
    e.preventDefault();
    setError(''); setSuccess('');
    setSubmitting(true);
    try {
      // If the patient chose "receptionist", do not send a doctor_id to the DB
      const payload = { ...patientForm };
      if (payload.doctor_id === 'receptionist') {
         delete payload.doctor_id;
      }
      
      const res = await api.post('/auth/register/patient', payload);
      setSuccess(`✓ ${res.data.message || 'Patient registered!'} MRN assigned.`);
      setPatientForm(INIT_PATIENT);

      if (patientForm.doctor_id === 'receptionist') {
         showToast('Receptionist will assign your doctor shortly.', 'info');
      } else {
         showToast('Patient Registered Successfully!', 'success');
      }
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  /* ══════════════════════════ RENDER ══════════════════════════ */
  return (
    <div className="login-wrap relative-container">
      
      {/* Top Right Theme Toggle */}
      <button 
        onClick={toggleTheme} 
        className="floating-theme-toggle"
        title="Toggle Theme"
      >
        {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
      </button>

      {/* Toast Notification Top Right */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.type === 'success' ? '✅' : '🔔'} {toast.msg}
          </div>
        </div>
      )}

      {/* background particles */}
      <div className="particles" aria-hidden="true">
        {[...Array(6)].map((_, i) => <span key={i} className={`particle p${i + 1}`} />)}
      </div>

      <div className="auth-shell">
        {/* ── LEFT: hero ── */}
        <div className="auth-hero">
          <span className="auth-pill">🏥 HMS Portal</span>

          <h1>Hospital<br /><span className="hero-accent">Management</span><br />System</h1>

          <p>Streamline care, manage registrations &amp; appointments — all in one secure portal.</p>

          <div className="hero-stats">
            <div className="stat-chip"><span className="stat-num">3</span><span>Roles</span></div>
            <div className="stat-chip"><span className="stat-num">BCrypt</span><span>Secure</span></div>
            <div className="stat-chip"><span className="stat-num">JWT</span><span>Auth</span></div>
          </div>

          <div className="demo-block">
            <strong>Demo Credentials</strong>
            <div>📧 admin@hms.local / Admin@123</div>
            <div>🩺 doctor@hms.local / Doctor@123</div>
            <div>📋 reception@hms.local / Reception@123</div>
          </div>
        </div>

        {/* ── RIGHT: panel ── */}
        <div className="auth-panel auth-panel-blur">
          {/* tab switcher */}
          <div className="mode-switch" role="tablist">
            {[['login', '🔑 Login'], ['doctor', '🩺 Register Doctor'], ['patient', '👤 Register Patient']].map(([m, label]) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                className={`mode-btn${mode === m ? ' active' : ''}`}
                onClick={() => switchMode(m)}
              >{label}</button>
            ))}
          </div>

          {/* ── LOGIN ── */}
          {mode === 'login' && (
            <form className="form-grid" onSubmit={onLogin}>
              <div className="form-title">
                <h2>Welcome Back</h2>
                <p>Sign in to your HMS account</p>
              </div>

              <Field label="Email or Phone" required>
                <input
                  id="emailOrPhone"
                  type="text"
                  value={emailOrPhone}
                  onChange={e => setEmailOrPhone(e.target.value)}
                  placeholder="admin@hms.local or +91..."
                  required
                  autoComplete="username"
                />
              </Field>

              <Field label="Password" required>
                <PasswordInput
                  id="login_password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </Field>

              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? <span className="spinner" /> : '→'} &nbsp;
                {loading ? 'Signing in…' : 'Sign In'}
              </button>
            </form>
          )}

          {/* ── REGISTER DOCTOR ── */}
          {mode === 'doctor' && (
            <form className="form-grid" onSubmit={onRegisterDoctor}>
              <div className="form-title">
                <h2>Register Doctor</h2>
                <p>Create a doctor account — credentials stored securely with bcrypt</p>
              </div>

              <div className="two-col">
                <Field label="First Name" required>
                  <input id="doc_first" value={doctorForm.first_name} onChange={setD('first_name')}
                    placeholder="Sarah" required />
                </Field>
                <Field label="Last Name" required>
                  <input id="doc_last" value={doctorForm.last_name} onChange={setD('last_name')}
                    placeholder="Adams" required />
                </Field>
              </div>

              <Field label="Email" required>
                <input id="doc_email" type="email" value={doctorForm.email}
                  onChange={setD('email')} placeholder="doctor@hospital.com" required />
              </Field>

              <div className="two-col">
                <Field label="Phone">
                  <input id="doc_phone" value={doctorForm.phone} onChange={setD('phone')}
                    placeholder="+91 9876543210" />
                </Field>
                <Field label="Gender">
                  <select id="doc_gender" value={doctorForm.gender} onChange={setD('gender')}
                    className="select-field">
                    <option value="">Select</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </Field>
              </div>

              <Field label="Date of Birth">
                <input id="doc_dob" type="date" value={doctorForm.dob} onChange={setD('dob')} />
              </Field>

              <div className="section-divider"><span>Professional Details</span></div>

              <Field label="License Number" required>
                <input id="doc_license" value={doctorForm.license_number}
                  onChange={setD('license_number')} placeholder="MCI-12345" required />
              </Field>

              <Field label="Qualification">
                <input id="doc_qual" value={doctorForm.qualification}
                  onChange={setD('qualification')} placeholder="MBBS, MD, DNB..." />
              </Field>

              <div className="two-col">
                <Field label="Experience (years)">
                  <input id="doc_exp" type="number" min="0" max="60"
                    value={doctorForm.experience_years} onChange={setD('experience_years')}
                    placeholder="10" />
                </Field>
                <Field label="Consultation Fee (₹)">
                  <input id="doc_fee" type="number" min="0"
                    value={doctorForm.consultation_fee} onChange={setD('consultation_fee')}
                    placeholder="500" />
                </Field>
              </div>

              <div className="section-divider"><span>Set Login Password</span></div>

              <Field label="Password" required>
                <PasswordInput id="doc_pass" value={doctorForm.password}
                  onChange={setD('password')} placeholder="Min 8 characters" required />
              </Field>
              <Field label="Confirm Password" required>
                <PasswordInput id="doc_confirm" value={doctorForm.confirm_password}
                  onChange={setD('confirm_password')} placeholder="Repeat password" required />
              </Field>

              {doctorForm.password && doctorForm.confirm_password && (
                <p className={doctorForm.password === doctorForm.confirm_password ? 'pw-match ok' : 'pw-match bad'}>
                  {doctorForm.password === doctorForm.confirm_password ? '✓ Passwords match' : '✗ Passwords do not match'}
                </p>
              )}

              <button type="submit" className="btn-primary btn-accent" disabled={submitting}>
                {submitting ? <><span className="spinner" /> Registering…</> : '🩺 Register Doctor'}
              </button>
            </form>
          )}

          {/* ── REGISTER PATIENT ── */}
          {mode === 'patient' && (
            <form className="form-grid" onSubmit={onRegisterPatient}>
              <div className="form-title">
                <h2>Register Patient</h2>
                <p>Create a new patient record — MRN auto-generated</p>
              </div>

              <div className="two-col">
                <Field label="First Name" required>
                  <input id="pat_first" value={patientForm.first_name} onChange={setP('first_name')}
                    placeholder="John" required />
                </Field>
                <Field label="Last Name" required>
                  <input id="pat_last" value={patientForm.last_name} onChange={setP('last_name')}
                    placeholder="Doe" required />
                </Field>
              </div>

              <div className="two-col">
                <Field label="Gender">
                  <select id="pat_gender" value={patientForm.gender} onChange={setP('gender')}
                    className="select-field">
                    <option value="">Select</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </Field>
                <Field label="Date of Birth">
                  <input id="pat_dob" type="date" value={patientForm.dob} onChange={setP('dob')} />
                </Field>
              </div>

              <div className="two-col">
                <Field label="Phone">
                  <input id="pat_phone" value={patientForm.phone} onChange={setP('phone')}
                    placeholder="+91 9876543210" />
                </Field>
                <Field label="Blood Group">
                  <select id="pat_blood" value={patientForm.blood_group} onChange={setP('blood_group')}
                    className="select-field">
                    <option value="">Select</option>
                    {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(g =>
                      <option key={g} value={g}>{g}</option>)}
                  </select>
                </Field>
              </div>

              <div className="two-col">
                <Field label="Email" required>
                  <input id="pat_email" type="email" value={patientForm.email}
                    onChange={setP('email')} placeholder="patient@example.com" required />
                </Field>
                <Field label="Phone">
                  <input id="pat_phone2" value={patientForm.phone} onChange={setP('phone')}
                    placeholder="+91 9876543210" />
                </Field>
              </div>

              <div className="section-divider"><span>🩺 Medical Needs</span></div>

              <div className="two-col">
                <Field label="Type of Treatment">
                  <select 
                    value={selectedTreatment} 
                    onChange={e => { setSelectedTreatment(e.target.value); setPatientForm(f => ({...f, doctor_id: ''})); }} 
                    className="select-field"
                  >
                    <option value="">Any Treatment</option>
                    {availableTreatments.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Assign Doctor" required>
                  <select id="pat_doctor" value={patientForm.doctor_id} 
                    onChange={(e) => {
                      setP('doctor_id')(e);
                      if (e.target.value === 'receptionist') showToast('Assigned to Receptionist Queue', 'info');
                    }}
                    className="select-field" required>
                    <option value="">Select a Doctor</option>
                    <option value="receptionist" style={{ fontWeight: 'bold', color: '#fbbf24' }}>Receptionist will assign</option>
                    {filteredDoctors.map(d => (
                      <option key={d.id} value={d.id}>
                        Dr. {d.first_name} {d.last_name} {selectedTreatment ? '' : `(${d.specialty || d.department})`}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="section-divider"><span>Set Login Password</span></div>
              <div className="two-col">
                <Field label="Password" required>
                   <PasswordInput id="pat_pass" value={patientForm.password}
                     onChange={setP('password')} placeholder="Min 8 characters" required />
                </Field>
              </div>

              <div className="section-divider"><span>Address</span></div>

              <Field label="Address">
                <input id="pat_addr" value={patientForm.address} onChange={setP('address')}
                  placeholder="123 Main St" />
              </Field>

              <div className="two-col">
                <Field label="City">
                  <input id="pat_city" value={patientForm.city} onChange={setP('city')}
                    placeholder="Chennai" />
                </Field>
                <Field label="State">
                  <input id="pat_state" value={patientForm.state} onChange={setP('state')}
                    placeholder="Tamil Nadu" />
                </Field>
              </div>

              <Field label="ZIP Code">
                <input id="pat_zip" value={patientForm.zip} onChange={setP('zip')}
                  placeholder="600001" />
              </Field>

              <div className="section-divider"><span>Emergency Contact</span></div>

              <div className="two-col">
                <Field label="Contact Name">
                  <input id="pat_ec_name" value={patientForm.emergency_contact_name}
                    onChange={setP('emergency_contact_name')} placeholder="Jane Doe" />
                </Field>
                <Field label="Contact Phone">
                  <input id="pat_ec_phone" value={patientForm.emergency_contact_phone}
                    onChange={setP('emergency_contact_phone')} placeholder="+91 9876543210" />
                </Field>
              </div>

              <button type="submit" className="btn-primary btn-green" disabled={submitting}>
                {submitting ? <><span className="spinner" /> Registering…</> : '👤 Register Patient'}
              </button>
            </form>
          )}

          {/* feedback */}
          {error   && <div className="feedback-box error-box">⚠ {error}</div>}
          {success && <div className="feedback-box success-box">{success}</div>}
        </div>
      </div>
    </div>
  );
}
