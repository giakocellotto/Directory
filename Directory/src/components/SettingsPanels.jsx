import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { usePrefs } from '../lib/prefs.jsx';
import { useUi, ErrorNote } from '../lib/ui.jsx';
import { must } from '../lib/data.js';
import { normalizeUrl } from '../lib/format.js';
import { fontMeta, DEFAULT_FONT } from '../lib/fontmeta.js';
import { DEMO } from '../lib/supabase.js';
import { resetDemo } from '../lib/demo.js';

const FONT_MAX = 5 * 1024 * 1024;
const LOCAL_FONT_MAX = 3 * 1024 * 1024; // logged-out fonts live in the browser storage

export function Avatar({ profile, size = '' }) {
  const label = profile?.display_name || profile?.username || '';
  if (profile?.avatar_url) return <img className={`avatar ${size}`} src={profile.avatar_url} alt={label} title={label} />;
  return <span className={`avatar ${size}`} role="img" aria-label={label} title={label}>{(label || '?').slice(0, 1).toUpperCase()}</span>;
}

/** Restore the default interface font. */
export function ResetFontButton({ className = 'btn ghost' }) {
  const { prefs, update } = usePrefs();
  const { toast } = useUi();
  return (
    <button type="button" className={className} disabled={!prefs.font}
      onClick={() => { update({ font: null }); toast('Back to ABC Areal'); }}>Back to ABC Areal</button>
  );
}

function Seg({ value, options, onChange, label }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

/** Theme, UI font and grid size — works for everyone, synced to the account when logged in. */
export function AppearanceSettings({ showReset = true }) {
  const { user } = useAuth();
  const { prefs, update, fontStatus, FONT_FAMILY } = usePrefs();
  const { toast } = useUi();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const importFont = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) return setError('Choose a .ttf, .otf, .woff or .woff2 file.');
    if (file.size > FONT_MAX) return setError('Font files must be under 5 MB.');
    setBusy(true);
    try {
      // make sure the browser can actually read it before switching the UI
      const buf = await file.arrayBuffer();
      await new FontFace('DirectoryFontTest', buf).load();
      const { name, foundry } = await fontMeta(buf, file.name);
      let url;
      if (user) {
        const ext = file.name.split('.').pop().toLowerCase();
        const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage.from('user-fonts').upload(path, file, { cacheControl: '31536000', contentType: file.type || `font/${ext}` });
        if (upErr) throw upErr;
        url = supabase.storage.from('user-fonts').getPublicUrl(path).data.publicUrl;
      } else {
        if (file.size > LOCAL_FONT_MAX) throw new Error('Without an account fonts are kept in this browser and must be under 3 MB. Log in to import larger files.');
        url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
      }
      update({ font: { name, foundry, url } });
      toast(`UI font: ${name}`);
    } catch (err) {
      setError(err?.name === 'SyntaxError' || err?.name === 'NetworkError' ? 'This file is not a valid font.' : err);
    } finally { setBusy(false); }
  };

  return (
    <div className="settings">
      <ErrorNote error={error} />
      {DEMO && (
        <div className="set-row">
          <div className="set-label">Demo<small>Everything is saved on this device only.</small></div>
          <div className="row"><span className="small muted-dark">Sign up with giakocellotto@gmail.com to try the Admin.</span>
            <button type="button" className="btn ghost" onClick={resetDemo}>Reset demo</button></div>
        </div>
      )}
      <div className="set-row">
        <div className="set-label">Theme</div>
        <Seg label="Theme" value={prefs.theme} onChange={(theme) => update({ theme })}
          options={[['light', 'Light'], ['dark', 'Dark'], ['system', 'System']]} />
      </div>
      <div className="set-row">
        <div className="set-label">Interface font<small>Import any font file to use it for the whole interface.</small></div>
        <div>
          <div className="font-name" style={{ fontFamily: prefs.font?.url && fontStatus === 'ready' ? `'${FONT_FAMILY}'` : undefined }}>
            {(prefs.font && fontStatus !== 'error' ? prefs.font : DEFAULT_FONT).name}
          </div>
          <div className="font-foundry">
            {prefs.font && fontStatus !== 'error' ? (prefs.font.foundry || 'Foundry not specified in the file') : DEFAULT_FONT.foundry}
          </div>
          {(fontStatus === 'loading' || fontStatus === 'error' || prefs.font?.url?.startsWith('data:')) && (
            <p className="xsmall muted" style={{ marginBottom: 12 }}>
              {fontStatus === 'loading' && 'Loading…'}
              {fontStatus === 'error' && `${prefs.font.name} could not be loaded.`}
              {fontStatus !== 'error' && prefs.font?.url?.startsWith('data:') && `Saved in this browser only${user ? '' : ' — log in to sync it'}.`}
            </p>
          )}
          <div className="row">
            <input ref={fileRef} type="file" accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2" hidden onChange={importFont} />
            <button className="btn" onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? 'Importing…' : 'Import font…'}</button>
            {showReset && prefs.font && <ResetFontButton />}
          </div>
        </div>
      </div>
      <div className="set-row">
        <div className="set-label">Grid size<small>Size of the tiles in every grid.</small></div>
        <Seg label="Grid size" value={prefs.grid || 'm'} onChange={(grid) => update({ grid })}
          options={[['s', 'Small'], ['m', 'Medium'], ['l', 'Large']]} />
      </div>
    </div>
  );
}

/** Square-crop and downscale an image to a small JPEG before upload. */
async function squareJpeg(file, size = 512) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height);
  const c = document.createElement('canvas'); c.width = c.height = size;
  c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, size, size);
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.88));
}

/** Photo, display name, username, bio, website. */
export function ProfileSettings() {
  const { user, profile, refreshProfile, isAdmin } = useAuth();
  const { toast, confirm } = useUi();
  const fileRef = useRef(null);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (profile) setForm({ username: profile.username, display_name: profile.display_name || '', bio: profile.bio || '', website: profile.website || '' });
  }, [profile]);

  if (!user) {
    return (
      <div className="settings"><div className="set-row">
        <div className="set-label">Profile</div>
        <p className="muted-dark small">
          <Link to="/login" style={{ color: 'var(--black)' }}>Log in</Link> or <Link to="/signup" style={{ color: 'var(--black)' }}>create an account</Link> to set your photo, username and bio.
        </p>
      </div></div>
    );
  }
  if (!form) return null;

  const uploadAvatar = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Choose an image.');
    if (file.size > 10 * 1024 * 1024) return setError('Images must be under 10 MB.');
    setBusy(true); setError(null);
    try {
      const blob = await squareJpeg(file);
      const path = `${user.id}/${crypto.randomUUID()}.jpg`;
      const { error: upErr } = await supabase.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (upErr) throw upErr;
      const url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
      must(await supabase.from('profiles').update({ avatar_url: url }).eq('id', user.id).select().single());
      await refreshProfile();
      toast('Photo updated');
    } catch (err) { setError(err); } finally { setBusy(false); }
  };

  const removeAvatar = async () => {
    if (!(await confirm({ title: 'Remove your photo?', confirmLabel: 'Remove' }))) return;
    const { error: err } = await supabase.from('profiles').update({ avatar_url: null }).eq('id', user.id);
    if (err) return setError(err);
    await refreshProfile(); toast('Photo removed');
  };

  const save = async (e) => {
    e.preventDefault(); setError(null);
    const username = form.username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,30}$/.test(username)) return setError('Usernames use 3–30 lowercase letters, numbers or underscores.');
    setBusy(true);
    try {
      if (username !== profile.username) {
        const { data: ok } = await supabase.rpc('username_available', { p_username: username });
        if (!ok) throw new Error(`@${username} is not available.`);
      }
      must(await supabase.from('profiles').update({
        username, display_name: form.display_name.trim() || null, bio: form.bio.trim() || null,
        website: form.website.trim() ? normalizeUrl(form.website) : null
      }).eq('id', user.id).select().single());
      await refreshProfile();
      toast('Profile saved');
    } catch (err) { setError(err.message?.includes('duplicate') ? 'That username is taken.' : err); }
    finally { setBusy(false); }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <form className="settings" onSubmit={save}>
      <ErrorNote error={error} />
      <div className="set-row">
        <div className="set-label">Photo</div>
        <div className="row" style={{ alignItems: 'center', gap: 16 }}>
          <Avatar profile={profile} size="lg" />
          <div className="row">
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={uploadAvatar} />
            <button type="button" className="btn" onClick={() => fileRef.current?.click()} disabled={busy}>{profile.avatar_url ? 'Change photo' : 'Upload photo'}</button>
            {profile.avatar_url && <button type="button" className="btn ghost" onClick={removeAvatar}>Remove</button>}
          </div>
        </div>
      </div>
      <div className="set-row">
        <div className="set-label">Username<small>Public, used in your profile address.</small></div>
        <div>
          <input className="input" autoCapitalize="none" autoCorrect="off" value={form.username} onChange={set('username')} disabled={isAdmin} />
          {isAdmin && <div className="hint">The editor account keeps its username.</div>}
        </div>
      </div>
      <div className="set-row">
        <div className="set-label">Name</div>
        <input className="input" value={form.display_name} onChange={set('display_name')} placeholder="How your name appears" />
      </div>
      <div className="set-row">
        <div className="set-label">Bio</div>
        <textarea className="textarea" value={form.bio} onChange={set('bio')} placeholder="A line about you and your work" maxLength={400} />
      </div>
      <div className="set-row">
        <div className="set-label">Website</div>
        <input className="input" inputMode="url" value={form.website} onChange={set('website')} placeholder="https://" />
      </div>
      <div className="set-row">
        <div />
        <div className="row"><button className="btn primary" disabled={busy}>Save profile</button><Link className="btn ghost" to={`/u/${profile.username}`}>View profile</Link>{isAdmin && <Link className="btn" to="/admin">Admin</Link>}</div>
      </div>
    </form>
  );
}

/** Email, password, log out. */
export function AccountSettings() {
  const { user, signOut } = useAuth();
  const { toast } = useUi();
  const navigate = useNavigate();
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const submit = async (e) => {
    e.preventDefault(); setError(null); setMsg(null);
    const patch = {};
    if (email.trim() && email.trim() !== user.email) patch.email = email.trim();
    if (password) { if (password.length < 8) return setError('Use at least 8 characters for your password.'); patch.password = password; }
    if (!Object.keys(patch).length) return;
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser(patch, { emailRedirectTo: `${window.location.origin}/settings` });
    setBusy(false);
    if (err) return setError(err);
    setPassword('');
    setMsg(patch.email ? 'Check both inboxes to confirm the email change.' : 'Password updated.');
  };

  return (
    <form className="settings" onSubmit={submit}>
      <ErrorNote error={error} />
      {msg && <div className="notice">{msg}</div>}
      <div className="set-row">
        <div className="set-label">Email<small>Private, never shown.</small></div>
        <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="set-row">
        <div className="set-label">New password</div>
        <input className="input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Leave empty to keep the current one" />
      </div>
      <div className="set-row">
        <div />
        <div className="row">
          <button className="btn primary" disabled={busy}>Update account</button>
          <ResetFontButton className="btn" />
          <button type="button" className="btn ghost" onClick={async () => { await signOut(); toast('Logged out'); navigate('/'); }}>Log out</button>
        </div>
      </div>
    </form>
  );
}
