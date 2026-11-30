import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useUi, Modal, Empty, ErrorNote } from '../lib/ui.jsx';
import { useQuery, fetchMyBlocks, createBlock, must, FOUNDRY_FIELDS } from '../lib/data.js';
import { supabase } from '../lib/supabase.js';
import { PageHead } from '../components/Chrome.jsx';
import { BlockCard, FoundryGrid, SkeletonGrid } from '../components/Tiles.jsx';
import { plural } from '../lib/format.js';
import { FolderShape } from '../components/FolderIcon.jsx';

const EXAMPLES = ['Swiss Typography', 'Experimental Type', 'Independent Foundries', 'Italian Type Design', 'Serif Typefaces', 'Art Direction References'];

function MineTabs() {
  return (
    <div className="tabs">
      <NavLink to="/folders" end>Folders</NavLink>
      <NavLink to="/saved">Saved Foundries</NavLink>
    </div>
  );
}

export function MyBlocks() {
  const { user, profile } = useAuth();
  const q = useQuery(() => fetchMyBlocks(user.id), [user.id]);
  const [creating, setCreating] = useState(false);
  return (
    <>
      <PageHead crumbs={[{ label: profile?.username || 'Me', to: profile ? `/u/${profile.username}` : null }, { label: 'My Folders' }]}
        meta={q.data && <span>{plural(q.data.length, 'folder')}</span>}
        actions={<button className="btn primary" onClick={() => setCreating(true)}>+ New folder</button>} />
      <MineTabs />
      {q.loading && !q.data ? <SkeletonGrid n={4} /> : (
        <div className="grid">
          <div className="tile-wrap"><button className="card folder new" onClick={() => setCreating(true)}><FolderShape dashed /><div className="k-title" style={{ color: 'inherit' }}>+ New folder</div><div className="k-meta">a collection, a reference board</div></button></div>
          {q.data?.map((b) => <BlockCard key={b.id} b={b} showOwner={false} />)}
        </div>
      )}
      {q.data && q.data.length === 0 && (
        <p className="muted small" style={{ marginTop: 28, maxWidth: 520 }}>
          Folders are your personal archive: group foundries, links, notes and images into themes. Ideas: {EXAMPLES.join(' · ')}.
        </p>
      )}
      {creating && <BlockForm onClose={() => setCreating(false)} onSaved={(b) => { setCreating(false); q.refetch(); return b; }} />}
    </>
  );
}

/** Create or edit a block. */
export function BlockForm({ block, onClose, onSaved }) {
  const { user } = useAuth();
  const { toast } = useUi();
  const navigate = useNavigate();
  const [title, setTitle] = useState(block?.title || '');
  const [description, setDescription] = useState(block?.description || '');
  const [visibility, setVisibility] = useState(block?.visibility || 'private');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return setError('Give your folder a title.');
    setBusy(true); setError(null);
    try {
      if (block) {
        const b = must(await supabase.from('blocks').update({ title: title.trim(), description: description.trim() || null, visibility }).eq('id', block.id).select().single());
        toast('Folder updated'); onSaved?.(b);
      } else {
        const b = await createBlock({ userId: user.id, title, description, visibility });
        toast(`Created “${b.title}”`); onSaved?.(b); navigate(`/folders/${b.id}`);
      }
    } catch (err) { setError(err); } finally { setBusy(false); }
  };

  return (
    <Modal title={block ? 'Edit folder' : 'New folder'} onClose={onClose}>
      <form onSubmit={submit}>
        <ErrorNote error={error} />
        <label className="field"><span>Title</span>
          <input className="input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} placeholder="e.g. Swiss Typography" />
        </label>
        <label className="field"><span>Description</span>
          <textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this collection about?" />
        </label>
        <div className="field"><span>Visibility</span>
          <label className="check"><input type="radio" name="vis" checked={visibility === 'private'} onChange={() => setVisibility('private')} /> Private — only you can see it</label>
          <label className="check"><input type="radio" name="vis" checked={visibility === 'public'} onChange={() => setVisibility('public')} /> Public — visible on your profile and in Explore</label>
        </div>
        <div className="row">
          <button className="btn primary" disabled={busy}>{block ? 'Save changes' : 'Create folder'}</button>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Modal>
  );
}

export function Saved() {
  const { user, profile } = useAuth();
  const q = useQuery(async () => {
    const rows = must(await supabase.from('saved_foundries').select(`created_at, foundries(${FOUNDRY_FIELDS})`).eq('user_id', user.id).order('created_at', { ascending: false }));
    return rows.map((r) => r.foundries).filter(Boolean);
  }, [user.id]);
  return (
    <>
      <PageHead crumbs={[{ label: profile?.username || 'Me', to: profile ? `/u/${profile.username}` : null }, { label: 'Saved Foundries' }]}
        meta={q.data && <span>{plural(q.data.length, 'foundry', 'foundries')}</span>} />
      <MineTabs />
      <ErrorNote error={q.error} />
      {q.loading && !q.data ? <SkeletonGrid /> :
        q.data?.length ? <FoundryGrid items={q.data} /> :
        <Empty title="Nothing saved yet" action={<Link to="/foundries" className="btn">Browse All Foundries</Link>}>
          Press “Save” on any foundry to keep it here for later.
        </Empty>}
    </>
  );
}
