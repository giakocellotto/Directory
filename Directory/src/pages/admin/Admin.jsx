import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase.js';
import { useUi, Loading, ErrorNote } from '../../lib/ui.jsx';
import { useQuery, must, fetchAll, fetchCategories } from '../../lib/data.js';
import { PageHead } from '../../components/Chrome.jsx';
import { fmtDate, slugify, place } from '../../lib/format.js';
import HotAdmin from './HotAdmin.jsx';

const TABS = [['catalogue', 'Catalogue'], ['hot', 'Hot Foundries'], ['categories', 'Categories'], ['users', 'Users'], ['backup', 'Backup']];

export default function Admin() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'catalogue';
  return (
    <>
      <PageHead crumbs={[{ label: 'Directory', to: '/' }, { label: 'Admin' }]}
        meta={<span>Changes here are published to every user immediately.</span>} />
      <div className="tabs">
        {TABS.map(([k, l]) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setParams({ tab: k })}>{l}</button>)}
      </div>
      {tab === 'catalogue' && <CatalogueAdmin />}
      {tab === 'hot' && <HotAdmin />}
      {tab === 'categories' && <CategoriesAdmin />}
      {tab === 'users' && <UsersAdmin />}
      {tab === 'backup' && <BackupAdmin />}
    </>
  );
}

function CatalogueAdmin() {
  const [filter, setFilter] = useState('');
  const [show, setShow] = useState('all');
  const q = useQuery(() => fetchAll(() => supabase.from('foundries')
    .select('id, slug, name, city, country, is_published, needs_review, save_count, created_at, updated_at').order('name').order('id')), []);
  const rows = useMemo(() => (q.data || []).filter((f) =>
    (show === 'all' || (show === 'review' && f.needs_review) || (show === 'hidden' && !f.is_published)) &&
    `${f.name} ${f.city || ''} ${f.country || ''}`.toLowerCase().includes(filter.toLowerCase())), [q.data, filter, show]);
  const counts = { review: (q.data || []).filter((f) => f.needs_review).length, hidden: (q.data || []).filter((f) => !f.is_published).length };

  return (
    <>
      <div className="filters">
        <Link to="/admin/foundries/new" className="btn primary">+ Add foundry</Link>
        <input className="input" style={{ maxWidth: 280, minHeight: 32, fontSize: 13 }} placeholder="Filter by name or place" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <select className="select" value={show} onChange={(e) => setShow(e.target.value)}>
          <option value="all">All ({q.data?.length ?? 0})</option>
          <option value="review">To review ({counts.review})</option>
          <option value="hidden">Unpublished ({counts.hidden})</option>
        </select>
        <span className="count">{rows.length} shown</span>
      </div>
      <ErrorNote error={q.error} />
      {q.loading && !q.data ? <Loading /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Location</th><th>Status</th><th className="m-hide">Saves</th><th className="m-hide">Updated</th><th className="m-hide" /></tr></thead>
            <tbody>
              {rows.map((f) => (
                <tr key={f.id}>
                  <td><Link to={`/admin/foundries/${f.id}`} style={{ color: 'var(--black)' }}>{f.name}</Link></td>
                  <td className="muted-dark">{place(f) || '—'}</td>
                  <td>
                    <span className="status-cell">
                      {!f.is_published && <span className="badge dark">Hidden</span>}
                      {f.needs_review && <span className="badge">To review</span>}
                      {f.is_published && !f.needs_review && <span className="muted xsmall">Live</span>}
                    </span>
                  </td>
                  <td className="m-hide">{f.save_count}</td>
                  <td className="muted m-hide">{fmtDate(f.updated_at)}</td>
                  <td className="m-hide" style={{ whiteSpace: 'nowrap' }}><Link className="linkbtn" to={`/admin/foundries/${f.id}`}>Edit</Link> · <Link className="linkbtn" to={`/foundries/${f.slug}`}>View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function CategoriesAdmin() {
  const { toast, confirm } = useUi();
  const q = useQuery(fetchCategories, []);
  const [name, setName] = useState('');
  const [kind, setKind] = useState('category');
  const [error, setError] = useState(null);

  const add = async (e) => {
    e.preventDefault(); setError(null);
    if (!name.trim()) return;
    const { error: err } = await supabase.from('categories').insert({ name: name.trim(), slug: slugify(name), kind, position: 99 });
    if (err) return setError(err.code === '23505' ? 'A category with this name already exists.' : err);
    setName(''); toast('Added'); q.refetch();
  };
  const rename = async (c) => {
    const n = window.prompt('Rename', c.name);
    if (!n || n === c.name) return;
    const { error: err } = await supabase.from('categories').update({ name: n.trim() }).eq('id', c.id);
    if (err) return toast(err.message);
    q.refetch();
  };
  const del = async (c) => {
    if (!(await confirm({ title: `Delete “${c.name}”?`, body: 'It will be removed from every foundry that uses it.' }))) return;
    const { error: err } = await supabase.from('categories').delete().eq('id', c.id);
    if (err) return toast(err.message);
    toast('Deleted'); q.refetch();
  };

  return (
    <div className="narrow">
      <form onSubmit={add} className="filters">
        <input className="input" style={{ maxWidth: 260, minHeight: 32, fontSize: 13 }} placeholder="New category or style" value={name} onChange={(e) => setName(e.target.value)} />
        <select className="select" value={kind} onChange={(e) => setKind(e.target.value)}><option value="category">Category</option><option value="style">Style</option></select>
        <button className="btn primary">Add</button>
      </form>
      <ErrorNote error={error} />
      {['style', 'category'].map((k) => (
        <div key={k} className="panel">
          <h3>{k === 'style' ? 'Styles' : 'Categories'}</h3>
          <p className="muted xsmall" style={{ marginBottom: 10 }}>{k === 'style' ? 'Typographic styles, used by the “Style” filter.' : 'Kinds of practice, used by the “Category” filter.'} Tags are edited directly on each foundry.</p>
          <div className="sel-list">
            {(q.data || []).filter((c) => c.kind === k).map((c) => (
              <div key={c.id} className="sel-row"><span>{c.name}</span><span className="spacer" />
                <button className="btn ghost" onClick={() => rename(c)}>Rename</button>
                <button className="btn ghost danger" onClick={() => del(c)}>Delete</button></div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function UsersAdmin() {
  const q = useQuery(async () => must(await supabase.rpc('admin_list_users')), []);
  return (
    <>
      <ErrorNote error={q.error} />
      {q.loading && !q.data ? <Loading /> : (
        <div className="table-wrap">
          <p className="muted small" style={{ marginBottom: 14 }}>{q.data?.length} registered users</p>
          <table className="table">
            <thead><tr><th>Username</th><th>Email</th><th>Role</th><th className="m-hide">Verified</th><th className="m-hide">Folders</th><th className="m-hide">Saved</th><th className="m-hide">Joined</th></tr></thead>
            <tbody>
              {q.data?.map((u) => (
                <tr key={u.id}>
                  <td><Link to={`/u/${u.username}`} style={{ color: 'var(--black)' }}>@{u.username}</Link></td>
                  <td className="muted-dark">{u.email}</td>
                  <td>{u.role === 'admin' ? <span className="badge dark">Admin</span> : 'User'}</td>
                  <td className="m-hide">{u.email_confirmed ? 'Yes' : <span className="muted">Pending</span>}</td>
                  <td className="m-hide">{u.blocks}</td><td className="m-hide">{u.saved}</td>
                  <td className="muted m-hide">{fmtDate(u.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function BackupAdmin() {
  const { toast } = useUi();
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      const [foundries, categories, links, selections, hot] = await Promise.all([
        () => supabase.from('foundries').select('*').order('name').order('id'),
        () => supabase.from('categories').select('*').order('id'),
        () => supabase.from('foundry_categories').select('*').order('foundry_id').order('category_id'),
        () => supabase.from('hot_selections').select('*').order('publish_at').order('id'),
        () => supabase.from('hot_foundries').select('*').order('id')
      ].map(fetchAll));
      const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), foundries, categories, foundry_categories: links, hot_selections: selections, hot_foundries: hot }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `type-foundry-directory-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast('Backup downloaded');
    } catch (e) { toast(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="narrow panel">
      <h3>Catalogue backup</h3>
      <p className="muted-dark small" style={{ margin: '6px 0 16px' }}>
        Download the whole official catalogue (foundries, categories and Hot selections) as JSON.
        Full database backups, including user accounts and blocks, are handled by Supabase (Project → Database → Backups).
      </p>
      <button className="btn primary" onClick={download} disabled={busy}>{busy ? 'Preparing…' : 'Download JSON'}</button>
    </div>
  );
}
