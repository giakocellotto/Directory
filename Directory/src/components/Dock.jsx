import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useQuery, fetchCatalogueCount, fetchMyFolderCount, fetchRandomNames } from '../lib/data.js';

/* The floating bar of the phone layout: two rows of glass and one pill.
   Tap an entry, or drag the pill across the bar (Search included) and let go. */

const PATHS = ['/', '/folders', '/about', '/search'];
const SEARCH = 3;
const MOBILE = '(max-width: 760px)';

/** Which entry the current page belongs to (-1 = none, the pill fades out). */
function entryFor(path) {
  if (path === '/' || path.startsWith('/foundries') || path === '/hot') return 0;
  if (/^\/(folders|blocks|saved|login|signup|forgot|u\/|me)/.test(path)) return 1;
  if (path === '/about') return 2;
  if (path === '/search') return SEARCH;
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
const mixRect = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
const clamp = (v) => Math.min(1, Math.max(0, v));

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

  const bar = useRef(null);
  const pill = useRef(null);
  const links = useRef([]);
  const m = useRef({ cur: null, to: null, raf: 0, drag: null, dragged: false });

  const rectOf = (i) => {
    const b = bar.current.getBoundingClientRect(), r = links.current[i].getBoundingClientRect();
    return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height };
  };
  const paint = ({ x, y, w, h }) => {
    const s = pill.current.style;
    s.transform = `translate3d(${x}px, ${y}px, 0)`; s.width = `${w}px`; s.height = `${h}px`;
  };
  /** Move the pill towards a rectangle: quick, no bounce. */
  const go = (to) => {
    const s = m.current;
    s.to = to;
    if (!s.cur || still) { s.cur = to; paint(to); return; }
    if (s.raf) return;
    let last = performance.now();
    const step = (now) => {
      const t = 1 - Math.exp(-Math.min(now - last, 40) / (s.drag ? 34 : 62)); last = now;
      s.cur = mixRect(s.cur, s.to, t);
      const far = Math.max(...['x', 'y', 'w', 'h'].map((k) => Math.abs(s.to[k] - s.cur[k])));
      if (far < 0.3) { s.cur = s.to; paint(s.cur); s.raf = 0; return; }
      paint(s.cur); s.raf = requestAnimationFrame(step);
    };
    s.raf = requestAnimationFrame(step);
  };

  useLayoutEffect(() => {
    if (active < 0) { m.current.cur = null; return; }
    if (!m.current.drag) go(rectOf(active));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, total.data, mine.data]);
  useEffect(() => {
    const place = () => { if (active >= 0 && !m.current.drag) { m.current.cur = null; go(rectOf(active)); } };
    const ro = new ResizeObserver(place); ro.observe(bar.current);
    document.fonts?.ready.then(place);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  useEffect(() => () => cancelAnimationFrame(m.current.raf), []);

  /** Finger position → shape of the pill: slides along the first row, widens into Search on the way down. */
  const follow = (px, py) => {
    const b = bar.current.getBoundingClientRect();
    const x = px - b.left, y = py - b.top;
    const r = [0, 1, 2, 3].map(rectOf), c = r.map((q) => q.x + q.w / 2);
    const i = x < c[1] ? 0 : 1;
    const top = mixRect(r[i], r[i + 1], clamp((x - c[i]) / (c[i + 1] - c[i])));
    const y0 = r[0].y + r[0].h / 2, y1 = r[SEARCH].y + r[SEARCH].h / 2;
    const down = clamp((y - y0) / (y1 - y0));
    const s = clamp((down - 0.22) / 0.56), ease = s * s * (3 - 2 * s); // stays on a row, crosses quickly
    const entry = down > 0.5 ? SEARCH : x < r[1].x ? 0 : x < r[2].x ? 1 : 2;
    return { rect: mixRect(top, r[SEARCH], ease), entry };
  };

  const onPointerDown = (e) => {
    if (e.button) return;
    m.current.dragged = false;
    m.current.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false };
  };
  const onPointerMove = (e) => {
    const d = m.current.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.on) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      d.on = true; m.current.dragged = true;
      bar.current.setPointerCapture(e.pointerId);
      if (!m.current.cur) m.current.cur = follow(d.x, d.y).rect;
    }
    const f = follow(e.clientX, e.clientY);
    setOver(f.entry); go(f.rect); d.entry = f.entry;
  };
  const end = (e, cancel) => {
    const d = m.current.drag;
    if (!d || d.id !== e.pointerId) return;
    m.current.drag = null;
    if (!d.on) return;
    setOver(null);
    if (!cancel && d.entry !== active) { go(rectOf(d.entry)); navigate(PATHS[d.entry]); }
    else if (active >= 0) go(rectOf(active));
  };
  // the click that follows a drag must not open the entry where the drag began
  const onClickCapture = (e) => { if (m.current.dragged) { e.preventDefault(); e.stopPropagation(); m.current.dragged = false; } };

  const entry = (i, className, children, label) => (
    <Link to={PATHS[i]} ref={(el) => { links.current[i] = el; }} draggable={false} aria-label={label}
      className={`${className}${shown === i ? ' on' : ''}`} aria-current={active === i ? 'page' : undefined}>{children}</Link>
  );
  const count = (n) => n != null && <span className="dock-n">{n.toLocaleString('en-US')}</span>;

  return (
    <>
      <div className="dock-veil" aria-hidden="true" />
      <nav className={`dock${over != null ? ' dragging' : ''}`} aria-label="Main" ref={bar} onClickCapture={onClickCapture}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={(e) => end(e)} onPointerCancel={(e) => end(e, true)}>
        <i className="dock-glass g-main" /><i className="dock-glass g-about" /><i className="dock-glass g-search" />
        <i className="dock-pill" ref={pill} style={{ opacity: shown < 0 ? 0 : 1 }} />
        <div className="dock-main">
          {entry(0, 'dock-a', <><span>Explore</span>{count(total.data)}</>)}
          {entry(1, 'dock-a', <><span>Folders</span>{count(mine.data)}</>)}
        </div>
        {entry(2, 'dock-a dock-about', <span>About</span>)}
        {entry(SEARCH, 'dock-a dock-search', <>
          <span>Search</span>
          <Suggestion still={still} />
          <Lens />
        </>, 'Search')}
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
