import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { useUi, ErrorNote } from '../lib/ui.jsx';

const origin = () => window.location.origin;
const USERNAME_RE = /^[a-z0-9_]{3,30}$/;

function Shell({ title, children, foot }) {
  return (
    <div className="center-narrow">
      <h1 className="crumbs" style={{ marginBottom: 24 }}>{title}</h1>
      {children}
      {foot && <div className="small muted-dark" style={{ marginTop: 22, display: 'grid', gap: 8 }}>{foot}</div>}
    </div>
  );
}

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const from = location.state?.from || '/folders';

  useEffect(() => { if (user) navigate(from, { replace: true }); }, [user, from, navigate]);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (err) setError(err.message === 'Email not confirmed' ? 'Please confirm your email first — check your inbox for the verification link.' : err.message);
  };

  return (
    <Shell title="Log in" foot={<>
      <Link to="/forgot">Forgot your password?</Link>
      <span>New here? <Link to="/signup" style={{ color: 'var(--black)' }}>Create an account</Link></span>
    </>}>
      <form onSubmit={submit}>
        <ErrorNote error={error} />
        <label className="field"><span>Email</span><input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field"><span>Password</span><input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button className="btn primary block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
    </Shell>
  );
}

export function Signup() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (user) navigate('/folders', { replace: true }); }, [user, navigate]);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avail, setAvail] = useState(null); // null | 'checking' | true | false
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const u = username.trim().toLowerCase();

  useEffect(() => {
    if (!USERNAME_RE.test(u)) { setAvail(null); return; }
    setAvail('checking');
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc('username_available', { p_username: u });
      setAvail(Boolean(data));
    }, 300);
    return () => clearTimeout(t);
  }, [u]);

  const submit = async (e) => {
    e.preventDefault(); setError(null);
    if (!USERNAME_RE.test(u)) return setError('Usernames use 3–30 lowercase letters, numbers or underscores.');
    if (avail === false) return setError('That username is taken.');
    if (password.length < 8) return setError('Use at least 8 characters for your password.');
    setBusy(true);
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(), password,
      options: { data: { username: u }, emailRedirectTo: `${origin()}/folders` }
    });
    setBusy(false);
    if (err) return setError(err.message.includes('Database error') ? 'That username is not available.' : err.message);
    if (data.session) return; // email confirmation disabled: user is logged in
    setDone(true);
  };

  if (done) {
    return (
      <Shell title="Check your inbox">
        <p>We sent a verification link to <strong style={{ fontWeight: 'normal', color: 'var(--black)' }}>{email}</strong>. Open it to activate your account, then log in.</p>
        <p className="muted small" style={{ marginTop: 16 }}>Can’t find it? Look in your spam folder.</p>
        <Link to="/login" className="btn" style={{ marginTop: 20 }}>Go to log in</Link>
      </Shell>
    );
  }

  return (
    <Shell title="Sign up" foot={<span>Already have an account? <Link to="/login" style={{ color: 'var(--black)' }}>Log in</Link></span>}>
      <form onSubmit={submit}>
        <ErrorNote error={error} />
        <label className="field"><span>Username</span>
          <input className="input" autoCapitalize="none" autoCorrect="off" spellCheck={false} required value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))} placeholder="your_name" />
          <div className="hint">
            {!u ? 'Public. Lowercase letters, numbers and underscores.' :
              !USERNAME_RE.test(u) ? '3–30 characters: a–z, 0–9, _' :
              avail === 'checking' ? 'Checking…' : avail ? `@${u} is available` : `@${u} is not available`}
          </div>
        </label>
        <label className="field"><span>Email <span className="muted">(private)</span></span><input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field"><span>Password</span><input className="input" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /><div className="hint">At least 8 characters.</div></label>
        <button className="btn primary block" disabled={busy || avail === false}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </Shell>
  );
}

export function Forgot() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(null);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${origin()}/reset` });
    setBusy(false);
    if (err) setError(err); else setSent(true);
  };
  return (
    <Shell title="Reset password" foot={<Link to="/login">Back to log in</Link>}>
      {sent ? <p>If an account exists for {email}, you’ll receive a link to choose a new password.</p> : (
        <form onSubmit={submit}>
          <ErrorNote error={error} />
          <label className="field"><span>Email</span><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <button className="btn primary block" disabled={busy}>Send reset link</button>
        </form>
      )}
    </Shell>
  );
}

export function ResetPassword() {
  const { user, clearRecovery } = useAuth();
  const { toast } = useUi();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setError('Use at least 8 characters.');
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(err);
    clearRecovery(); toast('Password updated'); navigate('/folders');
  };
  return (
    <Shell title="Choose a new password">
      {!user ? <p className="muted-dark">Open this page from the link in your reset email. <Link to="/forgot" style={{ color: 'var(--black)' }}>Request a new link</Link>.</p> : (
        <form onSubmit={submit}>
          <ErrorNote error={error} />
          <label className="field"><span>New password</span><input className="input" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <button className="btn primary block" disabled={busy}>Save password</button>
        </form>
      )}
    </Shell>
  );
}
