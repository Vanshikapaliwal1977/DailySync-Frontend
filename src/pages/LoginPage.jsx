import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

export default function LoginPage() {
  const { user, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!authLoading && user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      let message = err.response?.data?.message;
      if (!message) {
        if (!err.response) {
          message = 'Cannot reach the backend server. Check that your backend is running and VITE_API_URL is configured.';
        } else if (err.response.status === 404) {
          message = 'Backend API not found (404). Make sure VITE_API_URL is set to your backend URL (ending in /api) on Vercel.';
        } else {
          message = 'Unable to sign in. Please check your credentials.';
        }
      }
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const registerHref =
    redirectTo !== '/' ? `/register?redirect=${encodeURIComponent(redirectTo)}` : '/register';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF6F2] px-4 py-10">
      <div className="w-full max-w-[400px] rounded-[28px] border border-[#EAE2DC] bg-white p-6 shadow-[0_8px_30px_rgba(45,35,30,0.05)] sm:p-8">
        <div className="mb-6 flex justify-center">
          <BrandLogo />
        </div>

        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-[#2D231E]">Welcome back</h1>
          <p className="mt-1 text-sm text-[#7A6E68]">
            Log in to see your team&apos;s tasks today.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-full bg-[#F3E6DF] p-1">
          <Link
            to={registerHref}
            className="rounded-full py-2 text-center text-xs font-semibold text-[#7A6E68] transition hover:text-[#2D231E]"
          >
            Sign up
          </Link>
          <span className="rounded-full bg-white py-2 text-center text-xs font-semibold text-[#2D231E] shadow-xs">
            Log in
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-[#F2C6C6] bg-[#FBEAEA] px-3.5 py-2.5 text-sm text-[#B53D3D]"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-semibold text-[#2D231E]"
            >
              Work email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A49892]" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-2xl border border-[#EAE2DC] bg-[#FAF6F2]/60 py-3 pr-4 pl-10 text-sm text-[#2D231E] placeholder-[#A49892] transition focus:border-[#2D231E] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold text-[#2D231E]"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A49892]" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-2xl border border-[#EAE2DC] bg-[#FAF6F2]/60 py-3 pr-10 pl-10 text-sm text-[#2D231E] placeholder-[#A49892] transition focus:border-[#2D231E] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-[#A49892] hover:text-[#2D231E]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#2D231E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3A2D27] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Logging in...</span>
              </>
            ) : (
              <>
                <span>Log in</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
