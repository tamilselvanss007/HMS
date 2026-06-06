import { useEffect, useState } from 'react';
import api, { apiError } from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function AdminPage() {
  const { showToast } = useToast();
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [departments] = useState([{ id: 1, name: 'General Medicine' }]);

  const SPECIALIZATIONS = [
    'General Medicine', 'Cardiology', 'Neurology', 'Orthopedics',
    'Dermatology', 'Pediatrics', 'Psychiatry', 'Gastroenterology',
    'Oncology', 'Dental', 'Ophthalmology', 'ENT', 'Gynecology', 'Urology'
  ];

  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', phone: '', password: '',
    department_id: '1', license_number: '', consultation_fee: '',
    experience_years: '', qualification: '', specialization: ''
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchDoctors();
    fetchPatients();
  }, []);

  async function fetchPatients() {
    try {
      const res = await api.get('/patients/search?limit=50');
      setPatients(res.data.data || []);
    } catch (e) { console.error(e); }
  }

  async function fetchDoctors() {
    try {
      const res = await api.get('/users/doctors');
      setDoctors(res.data.data || []);
    } catch (e) {
      console.error(e);
    }
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload = {
        ...form,
        role: 'doctor',
        department_id: Number(form.department_id),
        experience_years: form.experience_years ? Number(form.experience_years) : 0,
        consultation_fee: form.consultation_fee ? Number(form.consultation_fee) : 0
      };

      await api.post('/users', payload);
      showToast(`✅ Dr. ${form.first_name} ${form.last_name} added!`, 'success');
      setForm({
        first_name: '', last_name: '', email: '', phone: '', password: '',
        department_id: '1', license_number: '', consultation_fee: '',
        experience_years: '', qualification: '', specialization: ''
      });
      fetchDoctors();
    } catch (err) {
      showToast(apiError(err) || 'Failed to add doctor', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <div className="form-title">
        <h1>Admin Dashboard</h1>
        <p>Manage hospital staff, add new doctors, and oversee the master data.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '30px', marginTop: '20px' }}>
        
        {/* Left Column: List of Doctors */}
        <div>
          <h2 style={{ fontSize: '18px', marginBottom: '12px', color: '#f8fafc' }}>
            Registered Doctors
          </h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Credentials</th>
                  <th>Contact</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((d) => (
                  <tr key={d.id}>
                    <td><strong>Dr. {d.first_name} {d.last_name}</strong></td>
                  <td>
                    <small style={{ color: '#93c5fd' }}>{d.qualification || 'N/A'}</small><br/>
                    <small style={{ color: '#c4b5fd' }}>{d.specialization || 'General'}</small><br/>
                    <small>Fee: ₹{d.consultation_fee}</small>
                  </td>
                    <td>
                      {d.email}<br/>
                      <small style={{ color: '#94a3b8' }}>{d.phone}</small>
                    </td>
                    <td>
                      <span style={{
                        padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600',
                        backgroundColor: d.status === 'active' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                        color: d.status === 'active' ? '#34d399' : '#f87171'
                      }}>
                        {d.status?.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
                {doctors.length === 0 && (
                  <tr><td colSpan="4" style={{ textAlign: 'center' }}>No doctors found.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <h2 style={{ fontSize: '18px', marginTop: '30px', marginBottom: '12px', color: '#f8fafc' }}>
            Registered Patients
          </h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>MRN</th>
                  <th>Patient Name</th>
                  <th>Contact</th>
                  <th>Assigned Doctor</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p) => (
                  <tr key={p.id}>
                    <td style={{ color: '#93c5fd' }}>{p.mrn}</td>
                    <td><strong>{p.first_name} {p.last_name}</strong><br/>
                    <small>Sex: {p.gender}</small></td>
                    <td>{p.email}<br/><small style={{ color: '#94a3b8' }}>{p.phone}</small></td>
                    <td>
                      {p.assigned_doctor_id ? (
                        <span style={{ padding:'4px 10px', borderRadius:'20px', fontSize:'12px', fontWeight:'600',
                          backgroundColor:'rgba(16,185,129,0.15)', color:'#34d399' }}>
                          Dr. {p.doc_first} {p.doc_last}
                        </span>
                      ) : (
                        <span style={{ padding:'4px 10px', borderRadius:'20px', fontSize:'12px', fontWeight:'600',
                          backgroundColor:'rgba(245,158,11,0.15)', color:'#fbbf24' }}>Unassigned</span>
                      )}
                    </td>
                  </tr>
                ))}
                {patients.length === 0 && (
                  <tr><td colSpan="4" style={{ textAlign: 'center' }}>No patients found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Add Doctor Form */}
        <div>
          <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
            <h2 style={{ fontSize: '18px', marginBottom: '20px', color: '#f8fafc', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px' }}>
              ➕ Add New Doctor
            </h2>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input type="text" name="first_name" placeholder="First Name" required value={form.first_name} onChange={handleChange} />
                <input type="text" name="last_name" placeholder="Last Name" required value={form.last_name} onChange={handleChange} />
              </div>
              
              <input type="email" name="email" placeholder="Email Address" required value={form.email} onChange={handleChange} />
              <input type="text" name="phone" placeholder="Phone Number" required value={form.phone} onChange={handleChange} />
              <input type="password" name="password" placeholder="Temporary Password" required minLength="8" value={form.password} onChange={handleChange} />
              
              <select name="department_id" required value={form.department_id} onChange={handleChange}
                style={{ background: '#1e293b', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '10px' }}>
                {departments.map(dep => (
                  <option key={dep.id} value={dep.id}>{dep.name}</option>
                ))}
              </select>

              <select name="specialization" value={form.specialization} onChange={handleChange}
                style={{ background: '#1e293b', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '10px' }}>
                <option value="">Select Specialization (Type of Doctor)</option>
                {SPECIALIZATIONS.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              <div style={{ display: 'flex', gap: '10px' }}>
                <input type="text" name="license_number" placeholder="License Number" required value={form.license_number} onChange={handleChange} />
                <input type="text" name="qualification" placeholder="Qualifications (MD, MBBS)" required value={form.qualification} onChange={handleChange} />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <input type="number" name="experience_years" placeholder="Years of Exp." required value={form.experience_years} onChange={handleChange} />
                <input type="number" name="consultation_fee" placeholder="Consult Fee (₹)" required value={form.consultation_fee} onChange={handleChange} />
              </div>

              <button type="submit" className="btn-primary" disabled={submitting} style={{ marginTop: '10px' }}>
                {submitting ? 'Adding...' : 'Add Doctor'}
              </button>
            </form>
          </div>
        </div>

      </div>
    </section>
  );
}
