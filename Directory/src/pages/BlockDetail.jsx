import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase, publicUrl, uploadImage } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { useUi, Modal, Loading, Empty, ErrorNote } from '../lib/ui.jsx';
import { useQuery, must, addItem, searchFoundries, fetchMyBlocks, createBlock, FOUNDRY_FIELDS } from '../lib/data.js';
import { PageHead } from '../components/Chrome.jsx';
import { FoundryTile, SkeletonGrid } from '../components/Tiles.jsx';
import { BlockForm } from './Blocks.jsx';
import { FolderShape } from '../components/FolderIcon.jsx';
import { ago, domain, fmtDate, normalizeUrl, plural } from '../lib/format.js';

export default function BlockDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast, confirm } = useUi();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [reorder, setReorder] = useState(false);
  const [open, setOpen] = useState(null);

  const q = useQuery(async () => {
    const block = must(await supabase.from('blocks').select('*').eq('id', id).maybeSingle());
    if (!block) return null;
    const owner = must(await supabase.from('profiles').select('username, display_name, avatar_url').eq('id', block.user_id).maybeSingle());
    const items = must(await supabase.from('block_items')
      .select(`*, foundries(${FOUNDRY_FIELDS}), linked:blocks!block_items_linked_block_id_fkey(id, title, visibility, updated_at)`)
      .eq('block_id', id).order('position'));
    return { block, owner, items };
  }, [id]);

  if (q.loading && !q.data) return <><Loading /><SkeletonGrid n={4} /></>;
  if (q.error) return <ErrorNote error={q.error} />;
  if (!q.data) {
    return <Empty title="Folder not found" action={<Link className="btn" to="/folders">Back to My Folders</Link>}>
      It may be private or it may have been deleted.
    </Empty>;
  }
  const { block, owner, items } = q.data;
  const mine = user?.id === block.user_id;
  const setItems = (fn) => q.setData((d) => ({ ...d, items: fn(d.items) }));

  const remove = async (item) => {
    const ok = await confirm({ title: 'Remove this item?', body: 'It will be removed from this folder only.', confirmLabel: 'Remove' });
    if (!ok) return;
    const { error } = await supabase.from('block_items').delete().eq('id', item.id);
    if (error) return toast(error.message);
    setItems((list) => list.filter((x) => x.id !== item.id));
    toast('Removed');
  };

  const move = async (index, dir) => {
    const j = index + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[index], next[j]] = [next[j], next[index]];
    setItems(() => next);
    const { error } = await supabase.rpc('reorder_block_items', { p_block: block.id, p_ids: next.map((x) => x.id) });
    if (error) { toast(error.message); q.refetch(); }
  };

  const del = async () => {
    const ok = await confirm({ title: `Delete “${block.title}”?`, body: `This permanently deletes the folder and its ${plural(items.length, 'item')}. Foundries in the catalogue are not affected.`, confirmLabel: 'Delete folder' });
    if (!ok) return;
    const { error } = await supabase.from('blocks').delete().eq('id', block.id);
    if (error) return toast(error.message);
    toast('Folder deleted');
    navigate('/folders');
  };

  return (
    <>
      <PageHead
        crumbs={[{ label: owner?.username || 'user', to: owner ? `/u/${owner.username}` : null }, { label: block.title }]}
        meta={<>
          <span>{plural(items.length, 'item')}</span>
          <span>Updated {ago(block.updated_at)}</span>
          <span>{block.visibility === 'public' ? 'Public' : 'Private'}</span>
          <span>Created {fmtDate(block.created_at)}</span>
        </>}
        desc={block.description}
        actions={mine && <>
          <button className="btn primary" onClick={() => setAdding(true)}>+ Add</button>
          <button className="btn" onClick={() => setEditing(true)}>Edit</button>
          {items.length > 1 && <button className={`btn${reorder ? ' on' : ''}`} onClick={() => setReorder((r) => !r)}>{reorder ? 'Done reordering' : 'Reorder'}</button>}
          <button className="btn ghost danger" onClick={del}>Delete</button>
        </>}
      />

      {items.length === 0 ? (
        <Empty title="This folder is empty" action={mine && <button className="btn" onClick={() => setAdding(true)}>+ Add the first item</button>}>
          {mine ? 'Add foundries, links, text, notes, images or other folders.' : 'Nothing has been added yet.'}
        </Empty>
      ) : (
        <div className={`grid hover-captions${reorder ? ' reordering' : ''}`}>
          {items.map((it, i) => (
            <ItemTile key={it.id} item={it} onOpen={() => setOpen(it)}
              tools={mine && (
                <div className="item-tools">
                  {reorder ? (<>
                    <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier">←</button>
                    <button onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move later">→</button>
                  </>) : (
                    <button onClick={() => remove(it)} aria-label="Remove from folder">×</button>
                  )}
                </div>
              )} />
          ))}
        </div>
      )}

      {adding && <AddItem block={block} onClose={() => setAdding(false)} onAdded={() => q.refetch()} />}
      {editing && <BlockForm block={block} onClose={() => setEditing(false)} onSaved={(b) => { setEditing(false); q.setData((d) => ({ ...d, block: b })); }} />}
      {open && <ItemModal item={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function ItemTile({ item, tools, onOpen }) {
  const t = item.type;
  if (t === 'foundry' && item.foundries) return <FoundryTile f={item.foundries} tools={tools} />;
  let tile, caption = item.title, meta = '';
  if (t === 'foundry') { tile = <div className="tile"><div className="t-sub">Foundry removed from the catalogue</div></div>; caption = 'Unavailable'; }
  if (t === 'link') {
    tile = <a className="tile link" href={item.url} target="_blank" rel="noopener noreferrer"><span className="t-kind">Link</span><div className="t-name" style={{ fontSize: 17 }}>{item.title || domain(item.url)}</div><div className="t-domain">{domain(item.url)} ↗</div></a>;
    caption = item.title || domain(item.url); meta = domain(item.url);
  }
  if (t === 'text' || t === 'note') {
    tile = <button className={`tile text clickable ${t}`} onClick={onOpen} style={{ cursor: 'pointer' }}>
      {t === 'note' && <span className="t-kind" style={{ position: 'static', marginBottom: 8 }}>Note</span>}
      {item.title && t === 'text' && <strong style={{ fontWeight: 'normal', color: 'var(--black)', marginBottom: 8 }}>{item.title}</strong>}
      <div className="t-body">{item.content}</div>
    </button>;
    caption = item.title || (t === 'note' ? 'Note' : 'Text'); meta = ago(item.created_at);
  }
  if (t === 'image') {
    tile = <button className="tile image clickable" onClick={onOpen} style={{ cursor: 'zoom-in', background: 'none' }}><img src={publicUrl('block-images', item.image_path)} alt={item.title || ''} loading="lazy" /></button>;
    caption = item.title || 'Image'; meta = ago(item.created_at);
  }
  if (t === 'block') {
    const b = item.linked;
    tile = b ? <Link className={`card folder${b.visibility === 'private' ? ' private' : ''}`} to={`/folders/${b.id}`}><FolderShape /><div className="k-title">{b.title}</div><div className="k-meta">Folder · {ago(b.updated_at)}</div></Link>
      : <div className="card folder"><FolderShape /><div className="k-meta">Private folder</div></div>;
    caption = b?.title || 'Private folder';
  }
  return (
    <div className="tile-wrap">
      {tools}
      {tile}
      <div className="caption"><div className="c-title">{caption}</div>{meta && <div className="c-meta">{meta}</div>}</div>
    </div>
  );
}

function ItemModal({ item, onClose }) {
  return (
    <Modal title={item.title || (item.type === 'note' ? 'Note' : item.type === 'image' ? 'Image' : 'Text')} onClose={onClose} wide>
      {item.type === 'image' ? <img src={publicUrl('block-images', item.image_path)} alt={item.title || ''} style={{ margin: '0 auto', maxHeight: '70vh' }} /> :
        <p style={{ whiteSpace: 'pre-wrap' }}>{item.content}</p>}
      {item.content && item.type === 'image' && <p className="muted-dark" style={{ marginTop: 14 }}>{item.content}</p>}
      <p className="muted xsmall" style={{ marginTop: 18 }}>Added {fmtDate(item.created_at, true)}</p>
    </Modal>
  );
}

const KINDS = [['foundry', 'Foundry'], ['link', 'Link'], ['text', 'Text'], ['note', 'Note'], ['image', 'Image'], ['block', 'Folder']];

function AddItem({ block, onClose, onAdded }) {
  const { user } = useAuth();
  const { toast } = useUi();
  const [kind, setKind] = useState('foundry');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState(null);

  const save = async (payload, msg) => {
    setBusy(true); setError(null);
    try { await addItem({ block_id: block.id, ...payload }); toast(msg || 'Added'); onAdded(); return true; }
    catch (e) { setError(e); return false; } finally { setBusy(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (kind === 'link') {
      const u = normalizeUrl(url);
      try { new URL(u); } catch { return setError('Please enter a valid URL.'); }
      if (await save({ type: 'link', url: u, title: title.trim() || null }, 'Link added')) onClose();
    } else if (kind === 'text' || kind === 'note') {
      if (!content.trim()) return setError('Write something first.');
      if (await save({ type: kind, title: title.trim() || null, content: content.trim() }, kind === 'note' ? 'Note added' : 'Text added')) onClose();
    } else if (kind === 'image') {
      if (!file) return setError('Choose an image.');
      setBusy(true);
      try {
        const path = await uploadImage('block-images', user.id, file);
        if (await save({ type: 'image', image_path: path, title: title.trim() || null, content: content.trim() || null }, 'Image added')) onClose();
      } catch (err) { setError(err); setBusy(false); }
    }
  };

  return (
    <Modal title={`Add to “${block.title}”`} onClose={onClose}>
      <div className="tabs" style={{ marginBottom: 18 }}>
        {KINDS.map(([k, l]) => <button key={k} className={kind === k ? 'active' : ''} onClick={() => { setKind(k); setError(null); }}>{l}</button>)}
      </div>
      <ErrorNote error={error} />
      {kind === 'foundry' && <PickFoundry block={block} onPick={(f) => save({ type: 'foundry', foundry_id: f.id }, `Added ${f.name}`)} busy={busy} />}
      {kind === 'block' && <PickBlock block={block} onPick={(b) => save({ type: 'block', linked_block_id: b.id }, `Connected “${b.title}”`)} busy={busy} />}
      {['link', 'text', 'note', 'image'].includes(kind) && (
        <form onSubmit={submit}>
          {kind === 'link' && <label className="field"><span>URL</span><input className="input" autoFocus inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" /></label>}
          {kind === 'image' && <label className="field"><span>Image (max 5 MB)</span><input className="input" type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} /></label>}
          {kind !== 'note' && <label className="field"><span>Title <span className="muted">(optional)</span></span><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></label>}
          {(kind === 'text' || kind === 'note' || kind === 'image') && (
            <label className="field"><span>{kind === 'image' ? 'Caption (optional)' : kind === 'note' ? 'Personal note' : 'Text'}</span>
              <textarea className="textarea" autoFocus={kind !== 'image'} value={content} onChange={(e) => setContent(e.target.value)} placeholder={kind === 'note' ? 'Reminders, ideas, references…' : ''} />
            </label>
          )}
          <div className="row"><button className="btn primary" disabled={busy}>{busy ? 'Adding…' : 'Add'}</button><button type="button" className="btn" onClick={onClose}>Cancel</button></div>
        </form>
      )}
    </Modal>
  );
}

function PickFoundry({ block, onPick, busy }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [added, setAdded] = useState(new Set());
  useEffect(() => {
    const t = setTimeout(() => searchFoundries({ q, limit: 40 }).then(setResults).catch(() => setResults([])), 160);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    supabase.from('block_items').select('foundry_id').eq('block_id', block.id).eq('type', 'foundry')
      .then(({ data }) => setAdded(new Set((data || []).map((r) => r.foundry_id))));
  }, [block.id]);
  return (
    <>
      <input className="input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the catalogue" />
      <div className="pick-list">
        {!results && <div className="loading">Searching</div>}
        {results?.length === 0 && <p className="muted small" style={{ padding: '12px 0' }}>No foundry found.</p>}
        {results?.map((f) => (
          <button key={f.id} className={`pick-row${added.has(f.id) ? ' done' : ''}`} disabled={busy || added.has(f.id)}
            onClick={async () => { if (await onPick(f)) setAdded((s) => new Set(s).add(f.id)); }}>
            <span>{f.name}</span><span className="pr-meta">{added.has(f.id) ? 'Added' : [f.city, f.country].filter(Boolean).join(', ')}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function PickBlock({ block, onPick, busy }) {
  const { user } = useAuth();
  const [blocks, setBlocks] = useState(null);
  const [title, setTitle] = useState('');
  useEffect(() => { fetchMyBlocks(user.id).then((b) => setBlocks(b.filter((x) => x.id !== block.id))); }, [user.id, block.id]);
  const createSub = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const b = await createBlock({ userId: user.id, title });
    if (await onPick(b)) { setBlocks((l) => [b, ...l]); setTitle(''); }
  };
  return (
    <>
      <p className="muted small" style={{ marginBottom: 12 }}>Put one of your folders inside this one.</p>
      <form onSubmit={createSub} className="row" style={{ flexWrap: 'nowrap' }}>
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New subfolder title" />
        <button className="btn primary" disabled={busy || !title.trim()}>Create</button>
      </form>
      <div className="pick-list">
        {!blocks && <div className="loading">Loading</div>}
        {blocks?.map((b) => (
          <button key={b.id} className="pick-row" disabled={busy} onClick={() => onPick(b)}>
            <span>{b.title}</span><span className="pr-meta">{plural(b.count, 'item')}</span>
          </button>
        ))}
      </div>
    </>
  );
}
