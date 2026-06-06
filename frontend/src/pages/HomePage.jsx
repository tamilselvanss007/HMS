import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();

  return (
    <section>
      <h1>Welcome, {user?.email}</h1>
      <p>
        You are signed in as <strong>{user?.role}</strong>. Use the sidebar to access your role dashboard.
      </p>
    </section>
  );
}
