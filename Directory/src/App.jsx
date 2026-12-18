import { useEffect } from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { configured, DEMO } from './lib/supabase.js';

const Router = DEMO ? HashRouter : BrowserRouter;
import { AuthProvider, useAuth } from './lib/auth.jsx';
import { UiProvider, Loading, Empty } from './lib/ui.jsx';
import { SavedProvider } from './lib/saved.jsx';
import { Header, Footer } from './components/Chrome.jsx';
import Dock from './components/Dock.jsx';
import ConnectModal from './components/ConnectModal.jsx';
import Guard from './components/Guard.jsx';
import Explore from './pages/Explore.jsx';
import { AllFoundries, SearchPage, Hot } from './pages/Catalog.jsx';
import FoundryDetail from './pages/FoundryDetail.jsx';
import { MyBlocks, Saved } from './pages/Blocks.jsx';
import BlockDetail from './pages/BlockDetail.jsx';
import { Login, Signup, Forgot, ResetPassword } from './pages/Auth.jsx';
import { Profile } from './pages/Profile.jsx';
import Settings from './pages/Settings.jsx';
import About from './pages/About.jsx';
import { PrefsProvider } from './lib/prefs.jsx';
import Admin from './pages/admin/Admin.jsx';
import FoundryEdit from './pages/admin/FoundryEdit.jsx';

function RequireAuth({ children }) {
  const { ready, user } = useAuth();
  const location = useLocation();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

function RequireAdmin({ children }) {
  const { ready, user, profile, isAdmin } = useAuth();
  if (!ready || (user && !profile)) return <Loading />;
  if (!isAdmin) return <Empty title="Restricted">This area is reserved for the editor of the directory.</Empty>;
  return children;
}

function OldBlockLink() {
  const { id } = useParams();
  return <Navigate to={`/folders/${id}`} replace />;
}

function Me() {
  const { profile } = useAuth();
  if (!profile) return <Loading />;
  return <Navigate to={`/u/${profile.username}`} replace />;
}

function ScrollAndRecovery() {
  const { pathname } = useLocation();
  const { recovery } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => { if (recovery && pathname !== '/reset') navigate('/reset'); }, [recovery, pathname, navigate]);
  return null;
}

function Shell() {
  const { pathname, search } = useLocation();
  return (
    <SavedProvider>
      <ScrollAndRecovery />
      <Guard silent page={pathname}><Header /></Guard>
      <main className="main">
        <Guard page={pathname + search}><Routes>
          <Route path="/" element={<Explore />} />
          <Route path="/foundries" element={<AllFoundries />} />
          <Route path="/foundries/:slug" element={<FoundryDetail />} />
          <Route path="/hot" element={<Hot />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/folders" element={<RequireAuth><MyBlocks /></RequireAuth>} />
          <Route path="/folders/:id" element={<BlockDetail />} />
          <Route path="/blocks" element={<Navigate to="/folders" replace />} />
          <Route path="/blocks/:id" element={<OldBlockLink />} />
          <Route path="/saved" element={<RequireAuth><Saved /></RequireAuth>} />
          <Route path="/me" element={<RequireAuth><Me /></RequireAuth>} />
          <Route path="/u/:username" element={<Profile />} />
          <Route path="/about" element={<About />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot" element={<Forgot />} />
          <Route path="/reset" element={<ResetPassword />} />
          <Route path="/admin" element={<RequireAdmin><Admin /></RequireAdmin>} />
          <Route path="/admin/foundries/:id" element={<RequireAdmin><FoundryEdit /></RequireAdmin>} />
          <Route path="*" element={<Empty title="Page not found">This page doesn’t exist.</Empty>} />
        </Routes></Guard>
      </main>
      <Guard silent page={pathname}><Footer /></Guard>
      <Guard silent page={pathname}><Dock /></Guard>
      <Guard silent page={pathname}><ConnectModal /></Guard>
    </SavedProvider>
  );
}

function NotConfigured() {
  return (
    <div className="main"><div className="narrow">
      <h1 className="crumbs">Directory</h1>
      <p className="page-desc">The app is not connected to its database yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the environment (see README) and rebuild.</p>
    </div></div>
  );
}

export default function App() {
  if (!configured) return <NotConfigured />;
  return (
    <Guard>
      <Router>
        <UiProvider>
          <AuthProvider>
            <PrefsProvider>
              <Shell />
            </PrefsProvider>
          </AuthProvider>
        </UiProvider>
      </Router>
    </Guard>
  );
}
