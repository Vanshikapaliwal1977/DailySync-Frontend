import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './ui';
import { afterAuthPath } from '../lib/pending';

export function Boot() {
  return (
    <div className="boot">
      <Spinner size={28} />
    </div>
  );
}

/** Signed-in only. Unknown visitors land on the welcome screen. */
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Boot />;
  if (!user) return <Navigate to="/welcome" replace state={{ from: location.pathname }} />;
  return children;
}

/** Signed-out only (welcome, sign up, log in). */
export function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Boot />;
  if (user) return <Navigate to={afterAuthPath()} replace />;
  return children;
}
