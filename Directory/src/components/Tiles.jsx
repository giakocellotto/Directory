import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ago, fmtDate, place, plural } from '../lib/format.js';
import { Avatar } from './SettingsPanels.jsx';
import { FolderShape } from './FolderIcon.jsx';

/** Names that are web addresses may break before the dot ("fonderie / .download"), never inside a word. */
const breakable = (name) => name.split(/(?=\.[^\s.]{3,})/).map((part, i) => <Fragment key={i}>{i > 0 && <wbr />}{part}</Fragment>);

export function FoundryTile({ f, index, tools, desc }) {
  return (
    <div className="tile-wrap">
      {tools}
      <Link to={`/foundries/${f.slug}`} className={`tile${f.image_url ? ' image' : ''}`}>
        {index != null && <span className="t-index">{String(index).padStart(4, '0')}</span>}
        {f.image_url ? (
          <><img src={f.image_url} alt={f.name} loading="lazy" /><span className="t-cap" aria-hidden="true">{f.name}</span></>
        ) : (
          <>
            <div className="t-name">{breakable(f.name)}</div>
            {place(f) && <div className="t-sub">{place(f)}</div>}
            {desc && f.short_description && <div className="t-desc">{f.short_description}</div>}
          </>
        )}
      </Link>
    </div>
  );
}

export function FoundryGrid({ items, numbered, desc = false }) {
  return (
    <div className="grid">
      {items.map((f, i) => <FoundryTile key={f.id} f={f} index={numbered ? i + 1 : null} desc={desc} />)}
    </div>
  );
}

export function FoundryList({ items }) {
  return (
    <div className="list">
      {items.map((f) => (
        <Link key={f.id} to={`/foundries/${f.slug}`} className="list-row">
          <span className="l-name">{f.name}</span>
          <span className="l-dim">{place(f) || '—'}</span>
          <span className="l-dim l-desc">{f.short_description || ''}</span>
          <span className="l-dim l-date">{fmtDate(f.created_at)}</span>
        </Link>
      ))}
    </div>
  );
}

export function BlockCard({ b, showOwner = true }) {
  return (
    <div className="tile-wrap">
      <Link to={`/folders/${b.id}`} className={`card folder${b.visibility === 'private' ? ' private' : ''}`}>
        <FolderShape />
        <div className="k-title">{b.title}</div>
        {showOwner && b.owner && <div className="k-by"><Avatar profile={b.owner} size="sm" /></div>}
        <div className="k-meta">{plural(b.count ?? 0, 'item')} · {ago(b.updated_at)}</div>
      </Link>
    </div>
  );
}

export function SkeletonGrid({ n = 8 }) {
  return <div className="grid">{Array.from({ length: n }, (_, i) => <div key={i} className="skeleton" />)}</div>;
}
