import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { Avatar } from './SettingsPanels.jsx';

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Directory — Explore">Directory</Link>
  );
}

export function Header() {
  const { user, profile, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const submit = (e) => { e.preventDefault(); navigate(`/search?q=${encodeURIComponent(q.trim())}`); };
  return (
    <header className="header">
      <div className="header-inner">
        <Logo />
        <form className="header-search" onSubmit={submit} role="search">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search foundries, cities, styles…" aria-label="Search" />
        </form>
        <nav className="nav" aria-label="Main">
          <NavLink to="/" end>Explore</NavLink>
          <NavLink to="/foundries">All Foundries</NavLink>
          <NavLink to="/hot">Hot</NavLink>
          <NavLink to="/folders">My Folders</NavLink>
          <NavLink to="/saved">Saved</NavLink>
          {isAdmin && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="header-user">
          {user ? (
            <Link to={profile ? `/u/${profile.username}` : '/settings'} aria-label="Your profile" className="header-avatar"><Avatar profile={profile} /></Link>
          ) : (
            <>
              <Link to="/login" className="muted">Log in</Link>
              <Link to="/signup">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function TabBar() {
  return (
    <nav className="tabbar" aria-label="Main">
      <NavLink to="/" end>Explore</NavLink>
      <NavLink to="/foundries">Foundries</NavLink>
      <NavLink to="/hot">Hot</NavLink>
      <NavLink to="/folders">Folders</NavLink>
      <NavLink to="/search">Search</NavLink>
    </nav>
  );
}

export function Footer() {
  const { isAdmin, user } = useAuth();
  return (
    <footer className="footer">
      <div className="footer-id">
        <div className="footer-col">
          <div><b>Directory</b>, Archivio Unauthorized</div>
          <div>Giacomo Cellotto, Head of Archive</div>
        </div>
        <div className="footer-col">
          <a href="mailto:info@archivioun.xyz">info@archivioun.xyz</a>
          <div>Instagram: <a href="https://www.instagram.com/archiviounauthorized/" target="_blank" rel="noopener noreferrer">@archiviounauthorized</a></div>
        </div>
      </div>
      <span className="spacer" />
      <Link to="/saved">Saved</Link>
      <Link to="/settings">Settings</Link>
      {isAdmin && <Link to="/admin">Admin</Link>}
    </footer>
  );
}

export function PageHead({ crumbs = [], meta, desc, actions }) {
  return (
    <div className="page-head">
      <h1 className="crumbs">
        {crumbs.map((c, i) => (
          <span key={i}>
            {i > 0 && <span className="sep">/</span>}
            {c.to ? <Link to={c.to}>{c.label}</Link> : c.label}
          </span>
        ))}
      </h1>
      {meta && <div className="page-meta">{meta}</div>}
      {desc && <p className="page-desc">{desc}</p>}
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}
