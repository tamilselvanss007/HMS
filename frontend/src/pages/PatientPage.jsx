import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function PatientPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [doctors, setDoctors] = useState([]);
  const [bills, setBills] = useState([]);
  const [activeTab, setActiveTab] = useState('doctors');
  const [loading, setLoading] = useState(true);
  
  // Dummy UPI Animation states
  const [upiPayment, setUpiPayment] = useState({ active: false, status: 'loading', billId: null, amount: 0 });

  useEffect(() => {
    if (activeTab === 'doctors') fetchDoctors();
    else fetchBills();
  }, [activeTab]);

  async function fetchDoctors() {
    setLoading(true);
    try {
      const res = await api.get('/users/doctors');
      setDoctors(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchBills() {
    setLoading(true);
    try {
      const res = await api.get('/billing/my-invoices');
      setBills(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function startDummyUpiPay(id, amount) {
    setUpiPayment({ active: true, status: 'loading', billId: id, amount });
    
    setTimeout(async () => {
      try {
        await api.post(`/billing/my-invoices/${id}/pay`, { payment_method: 'upi' });
        setUpiPayment(prev => ({ ...prev, status: 'success' }));
        setTimeout(() => {
          setUpiPayment({ active: false, status: 'loading', billId: null, amount: 0 });
          showToast(`₹${amount} UPI Payment successful! 🎉`, 'success');
          fetchBills();
        }, 1800);
      } catch (e) {
        setUpiPayment({ active: false, status: 'loading', billId: null, amount: 0 });
        showToast(e.response?.data?.message || 'Payment failed', 'error');
      }
    }, 2200);
  }

  return (
    <section>
      <div className="form-title">
        <h1>Patient Dashboard</h1>
        <p>Welcome back, <strong style={{color:'#60a5fa'}}>{user?.email}</strong>! Manage your health records &amp; payments.</p>
      </div>

      <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', marginTop: '20px' }}>
        <button 
          onClick={() => setActiveTab('doctors')}
          className={`btn-primary ${activeTab === 'doctors' ? '' : 'btn-outline'}`}
        >
          View Doctors
        </button>
        <button 
          onClick={() => setActiveTab('bills')}
          className={`btn-primary ${activeTab === 'bills' ? '' : 'btn-outline'}`}
        >
          My Billing & Payments
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
        {activeTab === 'doctors' && (
          <div>
            <h2 style={{ fontSize: '20px', marginBottom: '16px', color: '#f8fafc' }}>Available Doctors</h2>
            {loading ? (
              <p>Loading doctors...</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Doctor Name</th>
                      <th>Contact</th>
                      <th>Consultation Fee</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doctors.map(d => (
                      <tr key={d.id}>
                        <td style={{ fontWeight: 600, color: '#60a5fa' }}>Dr. {d.first_name} {d.last_name}</td>
                        <td>{d.email}<br/><small style={{color: '#94a3b8'}}>{d.phone}</small></td>
                        <td>₹{d.consultation_fee || 'N/A'}</td>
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
                    {doctors.length === 0 && <tr><td colSpan="4" style={{ textAlign: 'center' }}>No doctors found.</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'bills' && (
          <div>
            <h2 style={{ fontSize: '20px', marginBottom: '16px', color: '#f8fafc' }}>💳 Outstanding &amp; Paid Bills</h2>
            {loading ? (
              <p>Loading bills...</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Invoice No</th>
                      <th>Issue Date</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bills.map(b => (
                      <tr key={b.id}>
                        <td style={{ color: '#93c5fd' }}>{b.invoice_number}</td>
                        <td>{new Date(b.issued_at).toLocaleDateString()}</td>
                        <td>₹{b.total_amount} <br/><small style={{color: '#94a3b8'}}>Bal: ₹{b.balance_amount}</small></td>
                        <td>
                          <span style={{
                            padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600',
                            backgroundColor: b.status === 'paid' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                            color: b.status === 'paid' ? '#34d399' : '#f87171'
                          }}>
                            {b.status === 'paid' ? 'PAID' : 'PENDING'}
                          </span>
                        </td>
                        <td>
                          {b.status !== 'paid' && (
                            <button 
                              className="btn-primary" 
                              style={{ padding: '6px 12px', fontSize: '12px', width: 'auto', background: '#ec4899', border: 'none' }}
                              onClick={() => startDummyUpiPay(b.id, b.balance_amount)}
                            >
                              Pay Now
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {bills.length === 0 && <tr><td colSpan="5" style={{ textAlign: 'center' }}>No bills found. You're all caught up!</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Dummy UPI Payment Overlay */}
      {upiPayment.active && (
        <div className="upi-overlay">
          <div className="upi-modal">
            {upiPayment.status === 'loading' ? (
              <>
                <div className="upi-loading-ring"></div>
                <h3 style={{ color: '#f8fafc', fontSize: '18px', marginBottom: '8px' }}>Processing UPI Payment...</h3>
                <p style={{ color: '#94a3b8', fontSize: '14px' }}>Please do not close this window or press back.</p>
              </>
            ) : (
              <>
                <div className="upi-success-check">✓</div>
                <h3 style={{ color: '#10b981', fontSize: '20px', marginBottom: '8px' }}>Payment Successful</h3>
                <p style={{ color: '#94a3b8', fontSize: '14px' }}>Redirecting you back to dashboard...</p>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
