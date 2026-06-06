import { useEffect, useState } from 'react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function DoctorPage() {
  const { showToast } = useToast();
  const [appointments, setAppointments] = useState([]);
  const [enrolledPatients, setEnrolledPatients] = useState([]);
  const [allPatients, setAllPatients] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchAppointments();
    fetchEnrolled();
  }, []);

  async function fetchAppointments() {
    try {
      const res = await api.get('/appointments');
      setAppointments(res.data.data || []);
    } catch (e) {
      console.error(e);
    }
  }

  async function fetchEnrolled() {
    try {
      const res = await api.get('/patients/enrolled/me');
      setEnrolledPatients(res.data.data || []);
    } catch (e) {
      console.error(e);
    }
  }

  async function searchPatients(e) {
    e.preventDefault();
    try {
      const res = await api.get(`/patients/search?q=${searchQuery}`);
      setAllPatients(res.data.data || []);
    } catch (e) {
      console.error(e);
    }
  }

  async function enrollPatient(id) {
    try {
      await api.post(`/patients/${id}/enroll`);
      showToast('Patient enrolled successfully! ✅', 'success');
      fetchEnrolled();
    } catch (e) {
      showToast(e.response?.data?.message || 'Failed to enroll patient', 'error');
    }
  }

  async function issueBill(patientId) {
    try {
      const payload = {
        patient_id: patientId,
        items: [{ description: 'General Consultation', quantity: 1, unit_price: 500 }]
      };
      await api.post('/billing/invoices', payload);
      showToast('₹ Bill of ₹500 issued successfully!', 'success');
    } catch (e) {
      showToast(e.response?.data?.message || 'Failed to issue bill', 'error');
    }
  }

  return (
    <section>
      <div className="form-title">
        <h1>Doctor Dashboard</h1>
        <p>Manage your appointments and enroll patients into your care network.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginTop: '20px' }}>
        {/* Left Column */}
        <div>
          <h2 style={{ fontSize: '18px', marginBottom: '12px', color: '#f8fafc' }}>
            My Enrolled Patients
          </h2>
          {billError && <div className="feedback-box error-box mb-3">{billError}</div>}
          {billSuccess && <div className="feedback-box success-box mb-3">{billSuccess}</div>}
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>MRN</th>
                  <th>Name</th>
                  <th>Age/Gender</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {enrolledPatients.map((p) => (
                  <tr key={p.id}>
                    <td style={{ color: '#93c5fd' }}>{p.mrn}</td>
                    <td>{p.first_name} {p.last_name}</td>
                    <td>
                      {p.dob ? new Date().getFullYear() - new Date(p.dob).getFullYear() : 'N/A'} 
                      {p.gender ? ` / ${p.gender.charAt(0).toUpperCase()}` : ''}
                    </td>
                    <td>
                      <button 
                         className="btn-primary" 
                         style={{ padding: '6px 10px', fontSize: '11px', width: 'auto', background: '#3b82f6' }}
                         onClick={() => issueBill(p.id)}
                      >
                         Issue Bill
                      </button>
                    </td>
                  </tr>
                ))}
                {enrolledPatients.length === 0 && (
                  <tr><td colSpan="4" style={{ textAlign: 'center' }}>No enrolled patients yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <h2 style={{ fontSize: '18px', marginTop: '30px', marginBottom: '12px', color: '#f8fafc' }}>
            Today's Appointments
          </h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Patient</th>
                  <th>Status</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {appointments.slice(0, 10).map((a) => (
                  <tr key={a.id}>
                    <td>#{a.id}</td>
                    <td>{a.patient_first_name} {a.patient_last_name}</td>
                    <td>{a.status}</td>
                    <td>{new Date(a.scheduled_at).toLocaleString()}</td>
                  </tr>
                ))}
                {appointments.length === 0 && (
                  <tr><td colSpan="4" style={{ textAlign: 'center' }}>No appointments scheduled.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column */}
        <div>
          <h2 style={{ fontSize: '18px', marginBottom: '12px', color: '#f8fafc' }}>
            Find & Enroll Patients
          </h2>
          <form onSubmit={searchPatients} style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
            <input 
              type="text" 
              placeholder="Search by MRN, Name or Phone..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit">Search</button>
          </form>

          {enrollError && <div className="feedback-box error-box mb-3">{enrollError}</div>}
          {enrollSuccess && <div className="feedback-box success-box mb-3">{enrollSuccess}</div>}

          {allPatients.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Select</th>
                  </tr>
                </thead>
                <tbody>
                  {allPatients.map(p => {
                    const isEnrolled = enrolledPatients.some(ep => ep.id === p.id);
                    return (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.first_name} {p.last_name}</strong><br/>
                          <small style={{ color: '#94a3b8' }}>{p.mrn} | {p.phone}</small>
                        </td>
                        <td>
                          <button 
                            className={`btn-primary ${isEnrolled ? 'btn-green' : ''}`}
                            onClick={() => enrollPatient(p.id)}
                            disabled={isEnrolled}
                            style={{ padding: '8px 12px', fontSize: '13px', width: 'auto' }}
                          >
                            {isEnrolled ? 'Enrolled' : 'Enroll +'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
