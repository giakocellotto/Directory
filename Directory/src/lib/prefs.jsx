import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';
import { useAuth } from './auth.jsx';

/**
 * Appearance preferences: theme, UI font, grid size.
 * Saved on the device (localStorage) and, when logged in, in profiles.preferences
 * so they follow the user on every device.
 */
const KEY = 'directory.prefs';
const DEFAULTS = { theme: 'light', grid: 'm', font: null }; // font: { name, url, family } | null
const FONT_FAMILY = 'DirectoryUserFont';
const BASE_FONT = "'ABC Areal', Arial, sans-serif";

const PrefsCtx = createContext(null);

function readLocal() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
}
function writeLocal(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); return true; } catch { return false; }
}

const media = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

export function PrefsProvider({ children }) {
  const { user, profile } = useAuth();
  const [prefs, setPrefs] = useState(readLocal);
  const [fontStatus, setFontStatus] = useState('idle'); // idle | loading | ready | error
  const syncedFor = useRef(null);
  const saveTimer = useRef(null);

  // adopt the account's preferences once per login
  useEffect(() => {
    if (!profile || syncedFor.current === profile.id) return;
    syncedFor.current = profile.id;
    const remote = profile.preferences || {};
    if (Object.keys(remote).length) {
      setPrefs((p) => {
        const n = { ...p, ...remote };
        // a font imported on this device before logging in wins over "no font" on the account
        if (!remote.font && p.font?.url?.startsWith('data:')) n.font = p.font;
        writeLocal(n); return n;
      });
    }
  }, [profile]);
  useEffect(() => { if (!user) syncedFor.current = null; }, [user]);

  // theme
  useEffect(() => {
    const apply = () => {
      const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && media?.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111111' : '#ffffff');
    };
    apply();
    if (prefs.theme === 'system' && media) { media.addEventListener('change', apply); return () => media.removeEventListener('change', apply); }
  }, [prefs.theme]);

  // grid size
  useEffect(() => { document.documentElement.dataset.grid = prefs.grid || 'm'; }, [prefs.grid]);

  // UI font
  useEffect(() => {
    const root = document.documentElement.style;
    if (!prefs.font?.url) { root.removeProperty('--font'); setFontStatus('idle'); return; }
    let cancelled = false;
    setFontStatus('loading');
    const face = new FontFace(FONT_FAMILY, `url("${prefs.font.url}")`);
    face.load().then((f) => {
      if (cancelled) return;
      [...document.fonts].filter((x) => x.family === FONT_FAMILY || x.family === `"${FONT_FAMILY}"`).forEach((x) => document.fonts.delete(x));
      document.fonts.add(f);
      root.setProperty('--font', `'${FONT_FAMILY}', ${BASE_FONT}`);
      setFontStatus('ready');
    }).catch(() => { if (!cancelled) { root.removeProperty('--font'); setFontStatus('error'); } });
    return () => { cancelled = true; };
  }, [prefs.font?.url]);

  const update = useCallback((patch) => {
    setPrefs((p) => {
      const n = { ...p, ...patch };
      writeLocal(n);
      if (user) {
        clearTimeout(saveTimer.current);
        // data: URLs (fonts imported while logged out) stay on the device only
        const remote = { ...n, font: n.font?.url?.startsWith('data:') ? null : n.font };
        saveTimer.current = setTimeout(() => {
          supabase.from('profiles').update({ preferences: remote }).eq('id', user.id).then(() => {});
        }, 400);
      }
      return n;
    });
  }, [user]);

  return <PrefsCtx.Provider value={{ prefs, update, fontStatus, FONT_FAMILY }}>{children}</PrefsCtx.Provider>;
}

export const usePrefs = () => useContext(PrefsCtx);

/** Apply stored theme before React renders, to avoid a white flash in dark mode. */
export function applyEarlyPrefs() {
  const p = readLocal();
  const dark = p.theme === 'dark' || (p.theme === 'system' && media?.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.grid = p.grid || 'm';
}
