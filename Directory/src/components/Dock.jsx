import { startTransition, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useQuery, fetchCatalogueCount, fetchMyFolderCount, fetchRandomNames } from '../lib/data.js';

/* The floating bar of the phone layout: two rows. The pill slides between Explore and Folders, by tap or by
   dragging it; About and Search have their own box and simply light up. */

const PATHS = ['/', '/folders', '/about', '/search'];
const SLIDES = 2; // the first two entries share the pill
const MOBILE = '(max-width: 760px)';

/** Which entry the current page belongs to (-1 = none, the pill fades out). */
function entryFor(path) {
  if (path === '/' || path.startsWith('/foundries') || path === '/hot') return 0;
  if (/^\/(folders|blocks|saved|login|signup|forgot|u\/|me)/.test(path)) return 1;
  if (path === '/about') return 2;
  if (path === '/search') return 3;
  return -1;
}

function useMedia(query) {
  const [on, setOn] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const f = () => setOn(m.matches);
    f(); m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [query]);
  return on;
}

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.min(1, Math.max(0, v));
/** One step of a spring without bounce: soft start, soft landing, and it can be redirected halfway. */
const spring = (pos, vel, to, speed, dt) => {
  const d = pos - to, c = vel + speed * d, e = Math.exp(-speed * dt);
  return [to + (d + c * dt) * e, (vel - speed * c * dt) * e];
};

/** The magnifier of every search bar: here and in the desktop header. */
export const Lens = () => <svg className="lens" viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><circle cx="5.8" cy="5.8" r="4.1" /><path d="M8.9 8.9 12.6 12.6" /></svg>;

export default function Dock() {
  return useMedia(MOBILE) ? <Bar /> : null;
}

function Bar() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const still = useMedia('(prefers-reduced-motion: reduce)');
  const total = useQuery(fetchCatalogueCount, []);
  const mine = useQuery(() => fetchMyFolderCount(user?.id), [user?.id, pathname]);

  const active = entryFor(pathname);
  const [over, setOver] = useState(null); // entry under the finger while dragging
  const shown = over ?? active;

  const main = useRef(null);
  const pill = useRef(null);
  const links = useRef([]);
  const m = useRef({ cur: null, vel: null, to: null, raf: 0, drag: null, dragged: false, next: null });
  const at = useRef(active); at.current = shown;

  /** Left and right edge of an entry, inside its box. */
  const edgesOf = (i) => {
    const a = links.current[i].getBoundingClientRect(), x = main.current.getBoundingClientRect().left;
    return { l: a.left - x, r: a.right - x };
  };
  const paint = ({ l, r }) => { const s = pill.current.style; s.transform = `translate3d(${l}px, 0, 0)`; s.width = `${r - l}px`; };
  const snap = (to) => {
    const s = m.current;
    cancelAnimationFrame(s.raf); s.raf = 0;
    s.cur = { ...to }; s.to = to; s.vel = { l: 0, r: 0 }; paint(to);
  };
  /** Slide the pill. Its front edge leads and the back one follows, so the white flows across the bar. */
  const go = (to) => {
    const s = m.current;
    if (!s.cur || still) { snap(to); return; }
    s.to = to;
    if (s.raf) return;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(now - last, 34) / 1000; last = now;
      let far = 0;
      for (const k of ['l', 'r']) {
        const front = (s.to[k] > s.cur[k]) === (k === 'r');
        [s.cur[k], s.vel[k]] = spring(s.cur[k], s.vel[k], s.to[k], s.drag ? 42 : front ? 19.5 : 15, dt);
        far = Math.max(far, Math.abs(s.to[k] - s.cur[k]), Math.abs(s.vel[k]) / 60);
      }
      if (far < 0.2) { snap(s.to); return; }
      paint(s.cur); s.raf = requestAnimationFrame(step);
    };
    s.raf = requestAnimationFrame(step);
  };

  useLayoutEffect(() => {
    const s = m.current;
    if (s.next == null || s.next === active) { s.next = null; setOver(null); } // two quick taps: wait for the last page
  }, [pathname, active]);
  const onPill = shown >= 0 && shown < SLIDES;
  useLayoutEffect(() => {
    if (!onPill) { cancelAnimationFrame(m.current.raf); m.current.raf = 0; m.current.cur = null; return; } // the pill fades where it is, and will reappear in the right place
    if (!m.current.drag) go(edgesOf(shown));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);
  // place it again, without moving, only when the bar itself changes size (rotation, font just loaded)
  useEffect(() => {
    let width = 0;
    const place = () => { if (at.current >= 0 && at.current < SLIDES && !m.current.drag) snap(edgesOf(at.current)); };
    const ro = new ResizeObserver(([e]) => { if (e.contentRect.width !== width) { width = e.contentRect.width; place(); } });
    ro.observe(main.current);
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(place);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => cancelAnimationFrame(m.current.raf), []);

  /** Finger → pill, only sideways and never beyond Explore and Folders. */
  const follow = (px) => {
    const x = px - main.current.getBoundingClientRect().left;
    const a = edgesOf(0), b = edgesOf(1), ca = (a.l + a.r) / 2, cb = (b.l + b.r) / 2, t = clamp((x - ca) / (cb - ca));
    return { to: { l: mix(a.l, b.l, t), r: mix(a.r, b.r, t) }, entry: x < b.l ? 0 : 1 };
  };

  const onPointerDown = (e) => {
    if (e.button) return;
    m.current.dragged = false;
    m.current.drag = { id: e.pointerId, x: e.clientX, on: false };
  };
  const onPointerMove = (e) => {
    const d = m.current.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!e.buttons) { m.current.drag = null; return; } // released outside the bar
    if (!d.on) {
      if (Math.abs(e.clientX - d.x) < 6) return;
      d.on = true; m.current.dragged = true;
      main.current.setPointerCapture(e.pointerId);
      if (!m.current.cur) snap(follow(d.x).to);
    }
    const f = follow(e.clientX);
    setOver(f.entry); go(f.to); d.entry = f.entry;
  };
  const end = (e, cancel) => {
    const d = m.current.drag;
    if (!d || d.id !== e.pointerId) return;
    m.current.drag = null;
    if (!d.on) return;
    if (!cancel && d.entry !== active) visit(d.entry);
    else { setOver(null); if (active === 0 || active === 1) go(edgesOf(active)); }
  };
  /** The pill leaves at once; the page is prepared in the background so that it never stops the movement. */
  const visit = (i) => {
    if (pathname === PATHS[i]) { setOver(null); window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); return; }
    m.current.next = i; setOver(i);
    if (i < SLIDES) go(edgesOf(i));
    startTransition(() => navigate(PATHS[i]));
  };
  const onClick = (e, i) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); visit(i);
  };
  // the click that follows a drag must not open the entry where the drag began
  const onClickCapture = (e) => { if (m.current.dragged) { e.preventDefault(); e.stopPropagation(); m.current.dragged = false; } };

  const entry = (i, className, children, label) => (
    <Link to={PATHS[i]} ref={(el) => { links.current[i] = el; }} draggable={false} aria-label={label} onClick={(e) => onClick(e, i)}
      className={`${className}${shown === i ? ' on' : ''}`} aria-current={active === i ? 'page' : undefined}>{children}</Link>
  );
  const count = (n) => n != null && <span className="dock-n">{n.toLocaleString('en-US')}</span>;

  return (
    <>
      <div className="dock-veil" aria-hidden="true" />
      <nav className="dock" aria-label="Main">
        <div className="dock-box dock-main" ref={main} onClickCapture={onClickCapture}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={(e) => end(e)} onPointerCancel={(e) => end(e, true)}>
          <i className="dock-pill" ref={pill} style={{ opacity: onPill ? 1 : 0 }} />
          {entry(0, 'dock-a', <><span>Explore</span>{count(total.data)}</>)}
          {entry(1, 'dock-a', <><span>Folders</span>{count(mine.data)}</>)}
        </div>
        <div className="dock-box dock-about">{entry(2, 'dock-a', <span>About</span>)}</div>
        <div className="dock-box dock-search">{entry(3, 'dock-a', <><span>Search</span><Suggestion still={still} /><Lens /></>, 'Search')}</div>
      </nav>
    </>
  );
}

/** A random foundry name beside "Search": the old one leaves upwards, the next one rises into place. */
function Suggestion({ still }) {
  const names = useQuery(fetchRandomNames, []);
  const [i, setI] = useState(0);
  const list = names.data || [];
  useEffect(() => {
    if (still || list.length < 2) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible') setI((n) => n + 1); }, 2400);
    return () => clearInterval(t);
  }, [still, list.length]);
  if (!list.length) return <span className="dock-words" />;
  return (
    <span className="dock-words" aria-hidden="true">
      {i > 0 && <span key={i - 1} className="dock-word out">{list[(i - 1) % list.length]}</span>}
      <span key={i} className={`dock-word${i > 0 ? ' in' : ''}`}>{list[i % list.length]}</span>
    </span>
  );
}
