import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Shell() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  async function onLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <h2>Hospital HMS</h2>
        <p className="role">Role: {user?.role}</p>
        <nav>
          <Link to="/dashboard">Dashboard Home</Link>
          {user?.role === 'admin' && <Link to="/dashboard/admin">Admin</Link>}
          {user?.role === 'doctor' && <Link to="/dashboard/doctor">Doctor</Link>}
          {user?.role === 'receptionist' && <Link to="/dashboard/receptionist">Reception</Link>}
          {user?.role === 'patient' && <Link to="/dashboard/patient">Patient</Link>}
        </nav>
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button onClick={toggleTheme} className="theme-toggle-btn" type="button" title="Toggle Theme">
            {theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode'}
          </button>
          <button onClick={onLogout} className="logout-btn" type="button">
            Log Out
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
