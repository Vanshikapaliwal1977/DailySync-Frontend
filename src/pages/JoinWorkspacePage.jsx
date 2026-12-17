import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import BrandLogo from '../components/BrandLogo';

export default function JoinWorkspacePage() {
  const { inviteCode } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState('joining');
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading || !user || !inviteCode) {
      return;
    }

    let cancelled = false;

    const join = async () => {
      try {
        const { data } = await api.post('/workspaces/join', { inviteCode });
        if (!cancelled) {
          localStorage.setItem('dailysync_active_workspace', data.workspace._id);
          navigate('/', { replace: true });
        }
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setError(err.response?.data?.message || 'Could not join workspace.');
        }
      }
    };

    join();

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, inviteCode, navigate]);

  if (!authLoading && !user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(`/join/${inviteCode}`)}`} replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF6F2] px-4">
      <div className="w-full max-w-sm rounded-[28px] border border-[#EAE2DC] bg-white p-7 text-center shadow-[0_8px_30px_rgba(45,35,30,0.05)]">
        <div className="mb-5 flex justify-center">
          <BrandLogo size="sm" />
        </div>

        {status === 'joining' ? (
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[#7A6E68]">
              <Loader2 className="h-4 w-4 animate-spin text-[#C86A4A]" />
              <span>Joining workspace...</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <AlertCircle className="h-8 w-8 text-[#B53D3D]" />
            <h1 className="text-base font-bold text-[#2D231E]">Invite failed</h1>
            <p className="text-sm text-[#7A6E68]">{error}</p>
            <Link
              to="/"
              className="mt-2 inline-flex rounded-full bg-[#2D231E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3A2D27]"
            >
              Go to Dashboard
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
