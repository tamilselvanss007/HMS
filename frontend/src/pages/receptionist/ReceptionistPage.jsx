import { useEffect, useState } from 'react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function ReceptionistPage() {
  const { showToast } = useToast();
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchPatients();
    api.get('/auth/doctors').then(r => setDoctors(r.data.data || [])).catch(() => {});
  }, []);

  async function fetchPatients(query = '') {
    try {
      const res = await api.get(`/patients/search?q=${query}&limit=50`);
      setPatients(res.data.data || []);
    } catch (err) { console.error(err); }
  }

  async function assignDoctor(patientId, doctorId) {
    if (!doctorId) return;
    try {
      await api.post(`/patients/${patientId}/assign-doctor`, { doctor_id: doctorId });
      showToast('Doctor assigned successfully! ✅', 'success');
      fetchPatients(searchQuery);
    } catch (e) {
      showToast(e.response?.data?.message || 'Failed to assign doctor', 'error');
    }
  }

  function handleSearch(e) {
    e.preventDefault();
    fetchPatients(searchQuery);
  }

  return (
    <section>
      <div className="form-title">
        <h1>Reception Handler</h1>
        <p>Monitor patient registrations and assigned doctors in real-time.</p>
      </div>

      <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px', marginTop: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
           <h2 style={{ fontSize: '18px', color: '#f8fafc' }}>Registered Patients</h2>
           <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px' }}>
             <input 
               type="text" 
               placeholder="Search Name or MRN..." 
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
               style={{ width: '250px' }}
             />
             <button type="submit" className="btn-primary">Search</button>
           </form>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>MRN</th>
                <th>Patient Details</th>
                <th>Contact</th>
                <th>Assigned Doctor</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id}>
                  <td style={{ color: '#93c5fd', fontWeight: 600 }}>{p.mrn}</td>
                  <td>
                    <strong>{p.first_name} {p.last_name}</strong><br/>
                    <small>Gender: {p.gender ? p.gender.charAt(0).toUpperCase() + p.gender.slice(1) : 'N/A'}</small>
                  </td>
                  <td>
                    {p.phone || 'No Phone'}<br/>
                    <small style={{ color: '#94a3b8' }}>{p.email || 'No Email'}</small>
                  </td>
                  <td>
                    {p.assigned_doctor_id ? (
                      <span style={{
                        padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600',
                        backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#34d399'
                      }}>
                        Dr. {p.doc_first} {p.doc_last}
                      </span>
                    ) : (
                      <span style={{
                        padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600',
                        backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24'
                      }}>Unassigned</span>
                    )}
                  </td>
                  <td>
                    {!p.assigned_doctor_id && (
                      <select
                        className="select-field"
                        style={{ fontSize: '12px', padding: '5px 8px' }}
                        defaultValue=""
                        onChange={e => assignDoctor(p.id, e.target.value)}
                      >
                        <option value="">Assign Doctor...</option>
                        {doctors.map(d => (
                          <option key={d.id} value={d.id}>
                            Dr. {d.first_name} {d.last_name} ({d.specialty || d.department})
                          </option>
                        ))}
                      </select>
                    )}
                    {p.assigned_doctor_id && (
                      <span style={{ fontSize: '12px', color: '#34d399' }}>✔ Assigned</span>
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
    </section>
  );
}
