import { useEffect, useMemo, useState } from 'react';
import { Modal, useUi, ErrorNote } from '../lib/ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useSaved } from '../lib/saved.jsx';
import { supabase } from '../lib/supabase.js';
import { fetchMyBlocks, createBlock, addItem, must } from '../lib/data.js';
import { ago } from '../lib/format.js';
import FolderIcon from './FolderIcon.jsx';

/** "Connect →" — add a foundry to one or more of the user's blocks. */
export default function ConnectModal() {
  const { connectFor: foundry, closeConnect } = useSaved();
  if (!foundry) return null;
  return <Inner foundry={foundry} onClose={closeConnect} />;
}

function Inner({ foundry, onClose }) {
  const { user } = useAuth();
  const { toast } = useUi();
  const [blocks, setBlocks] = useState(null);
  const [inBlocks, setInBlocks] = useState(new Set());
  const [filter, setFilter] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const b = await fetchMyBlocks(user.id);
        setBlocks(b);
        if (b.length) {
          const rows = must(await supabase.from('block_items').select('block_id')
            .eq('foundry_id', foundry.id).in('block_id', b.map((x) => x.id)));
          setInBlocks(new Set(rows.map((r) => r.block_id)));
        }
      } catch (e) { setError(e); }
    })();
  }, [user.id, foundry.id]);

  const shown = useMemo(() => (blocks || []).filter((b) => b.title.toLowerCase().includes(filter.toLowerCase())), [blocks, filter]);

  const add = async (b) => {
    if (inBlocks.has(b.id)) return;
    setBusy(true);
    try {
      await addItem({ block_id: b.id, type: 'foundry', foundry_id: foundry.id });
      setInBlocks((s) => new Set(s).add(b.id));
      toast(`Added to ${b.title}`);
    } catch (e) { setError(e); } finally { setBusy(false); }
  };

  const createAndAdd = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setBusy(true);
    try {
      const b = await createBlock({ userId: user.id, title: newTitle });
      await addItem({ block_id: b.id, type: 'foundry', foundry_id: foundry.id });
      setBlocks((list) => [{ ...b, count: 1 }, ...(list || [])]);
      setInBlocks((s) => new Set(s).add(b.id));
      setNewTitle('');
      toast(`Created “${b.title}” and added ${foundry.name}`);
    } catch (e2) { setError(e2); } finally { setBusy(false); }
  };

  return (
    <Modal title={`Connect “${foundry.name}” →`} onClose={onClose}>
      <ErrorNote error={error} />
      <form onSubmit={createAndAdd} className="row" style={{ flexWrap: 'nowrap' }}>
        <input className="input" placeholder="New folder title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
        <button className="btn primary" disabled={busy || !newTitle.trim()}>Create</button>
      </form>
      {blocks && blocks.length > 5 && (
        <input className="input" style={{ marginTop: 12 }} placeholder="Filter your folders" value={filter} onChange={(e) => setFilter(e.target.value)} />
      )}
      <div className="pick-list">
        {!blocks && <div className="loading">Loading your blocks</div>}
        {blocks && !blocks.length && <p className="muted small" style={{ padding: '14px 0' }}>You have no folders yet. Create your first one above.</p>}
        {shown.map((b) => (
          <button key={b.id} className={`pick-row${inBlocks.has(b.id) ? ' done' : ''}`} onClick={() => add(b)} disabled={busy}>
            <span className="pick-folder"><FolderIcon size={18} />{b.title}{b.visibility === 'private' && <span className="muted"> •</span>}</span>
            <span className="pr-meta">{inBlocks.has(b.id) ? 'Connected' : `${b.count} · ${ago(b.updated_at)}`}</span>
          </button>
        ))}
      </div>
      <button className="btn" onClick={onClose}>Done</button>
    </Modal>
  );
}
