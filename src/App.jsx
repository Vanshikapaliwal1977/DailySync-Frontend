import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { ToastProvider } from './context/ToastContext';
import { SheetProvider } from './context/SheetContext';
import ProtectedRoute, { Boot, PublicOnly } from './components/ProtectedRoute';
import OfflineBanner from './components/OfflineBanner';
import AppShell from './components/AppShell';
import { pendingInvite } from './lib/pending';
import { warmChunks } from './lib/warm';
import { normalizeInviteCode } from './lib/people';

const WelcomePage = lazy(() => import('./pages/WelcomePage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const WorkspaceSetupPage = lazy(() => import('./pages/WorkspaceSetupPage'));
const CreateWorkspacePage = lazy(() => import('./pages/CreateWorkspacePage'));
const JoinPage = lazy(() => import('./pages/JoinPage'));
// Prefetched once the app is idle (see warmChunks below): a tab switch that
// still has to fetch its chunk suspends the tree and drops the slide.
const tabChunks = [
  () => import('./pages/HomePage'),
  () => import('./pages/UpdatesPage'),
  () => import('./pages/TeamPage'),
  () => import('./pages/MemberPage'),
  () => import('./pages/MePage'),
  () => import('./pages/QuickAddPage'),
];
const HomePage = lazy(tabChunks[0]);
const UpdatesPage = lazy(tabChunks[1]);
const TeamPage = lazy(tabChunks[2]);
const MemberPage = lazy(tabChunks[3]);
const MePage = lazy(tabChunks[4]);
const QuickAddPage = lazy(tabChunks[5]);

/** /join/:code works logged out too: remember the code, then sign up. */
function JoinRoute() {
  const { user, loading } = useAuth();
  const { code } = useParams();
  useEffect(() => {
    if (!loading && !user && code) pendingInvite.set(normalizeInviteCode(code));
  }, [loading, user, code]);
  if (loading) return <Boot />;
  if (!user) return <Navigate to="/signup" replace />;
  return <JoinPage />;
}

/** Full-screen flows slide like native pushes. */
function Screen({ children }) {
  return (
    <motion.div
      className="screen-wrap"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24, transition: { duration: 0.14 } }}
      transition={{ type: 'spring', stiffness: 360, damping: 34 }}
    >
      {children}
    </motion.div>
  );
}

function AppRoutes() {
  const location = useLocation();
  const { user } = useAuth();
  useEffect(() => (user ? warmChunks(tabChunks) : undefined), [user]);
  // Pages inside the tab shell share one key so the shell itself stays put.
  const inShell = ['/', '/updates', '/team', '/me'].some((p) =>
    p === '/' ? location.pathname === '/' : location.pathname.startsWith(p)
  );
  const key = inShell ? 'shell' : location.pathname.replace(/^\/(login|signup)$/, '/auth');

  return (
    <Suspense fallback={<Boot />}>
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={key}>
          <Route path="/welcome" element={<PublicOnly><Screen><WelcomePage /></Screen></PublicOnly>} />
          <Route path="/signup" element={<PublicOnly><Screen><AuthPage /></Screen></PublicOnly>} />
          <Route path="/login" element={<PublicOnly><Screen><AuthPage /></Screen></PublicOnly>} />
          <Route path="/forgot-password" element={<PublicOnly><Screen><ForgotPasswordPage /></Screen></PublicOnly>} />
          <Route path="/register" element={<Navigate to="/signup" replace />} />
          <Route path="/join/:code" element={<Screen><JoinRoute /></Screen>} />
          <Route path="/setup" element={<ProtectedRoute><Screen><WorkspaceSetupPage /></Screen></ProtectedRoute>} />
          <Route path="/workspace/new" element={<ProtectedRoute><Screen><CreateWorkspacePage /></Screen></ProtectedRoute>} />
          <Route path="/join" element={<ProtectedRoute><Screen><JoinPage /></Screen></ProtectedRoute>} />
          <Route path="/add" element={<ProtectedRoute><QuickAddPage /></ProtectedRoute>} />
          <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
            <Route index element={<HomePage />} />
            <Route path="/updates" element={<UpdatesPage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/team/:memberId" element={<MemberPage />} />
            <Route path="/me" element={<MePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DataProvider>
          <ToastProvider>
            <SheetProvider>
              <OfflineBanner />
              <AppRoutes />
            </SheetProvider>
          </ToastProvider>
        </DataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
