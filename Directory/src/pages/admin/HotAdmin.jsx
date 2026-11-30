import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { useUi, Loading, ErrorNote, Empty } from '../../lib/ui.jsx';
import { useQuery, must, searchFoundries } from '../../lib/data.js';
import { fmtDate, toLocalInput, nextMidnight, ago } from '../../lib/format.js';

async function loadSelections() {
  const rows = must(await supabase.from('hot_selections')
    .select('*, hot_foundries(id, position, foundry_id, foundries(id, name, slug))').order('publish_at', { ascending: false }).limit(30));
  const now = Date.now();
  const live = rows.find((r) => new Date(r.publish_at).getTime() <= now) || null;
  return {
    live,
    upcoming: rows.filter((r) => new Date(r.publish_at).getTime() > now).reverse(),
    past: rows.filter((r) => new Date(r.publish_at).getTime() <= now && r.id !== live?.id)
  };
}

export default function HotAdmin() {
  const q = useQuery(loadSelections, []);
  const [editing, setEditing] = useState(null); // selection object or {new:true, ...}

  if (editing) return <SelectionEditor sel={editing} onClose={() => { setEditing(null); q.refetch(); }} />;
  if (q.loading && !q.data) return <Loading />;
  const { live, upcoming, past } = q.data || {};
  const fromLive = (when) => ({
    isNew: true, publish_at: when, title: '', note: '',
    items: (live?.hot_foundries || []).sort((a, b) => a.position - b.position).map((h) => h.foundries).filter(Boolean)
  });

  return (
    <div style={{ maxWidth: 860 }}>
      <ErrorNote error={q.error} />
      <p className="muted-dark small" style={{ marginBottom: 20, maxWidth: 620 }}>
        The live selection is the most recent one whose publication time has passed. Schedule the next one (by default tomorrow at 00:00): it goes live automatically for every user. If you don’t schedule anything, the current selection stays online.
      </p>
      <div className="row" style={{ marginBottom: 24 }}>
        <button className="btn primary" onClick={() => setEditing(fromLive(nextMidnight()))}>+ Schedule next selection</button>
        <button className="btn" onClick={() => setEditing(fromLive(new Date()))}>+ New selection, publish now</button>
      </div>

      <div className="panel">
        <div className="row"><h3>Live now</h3><span className="spacer" />{live && <button className="btn sm" onClick={() => setEditing(live)}>Edit live selection</button>}</div>
        {live ? <SelSummary s={live} /> : <p className="muted small">Nothing published yet.</p>}
      </div>

      <div className="panel">
        <h3>Scheduled</h3>
        {upcoming?.length ? upcoming.map((s) => (
          <div key={s.id} className="sel-row">
            <SelSummary s={s} compact /><span className="spacer" />
            <button className="btn" onClick={() => setEditing(s)}>Edit</button>
          </div>
        )) : <p className="muted small">No selection scheduled. The live one will stay online.</p>}
      </div>

      {past?.length > 0 && (
        <div className="panel">
          <h3>Archive</h3>
          {past.map((s) => <div key={s.id} className="sel-row"><SelSummary s={s} compact /><span className="spacer" /><button className="btn ghost" onClick={() => setEditing({ ...fromLive(nextMidnight()), items: s.hot_foundries.sort((a, b) => a.position - b.position).map((h) => h.foundries).filter(Boolean) })}>Reuse</button></div>)}
        </div>
      )}
    </div>
  );
}

function SelSummary({ s, compact }) {
  const names = (s.hot_foundries || []).sort((a, b) => a.position - b.position).map((h) => h.foundries?.name).filter(Boolean);
  return (
    <div style={{ minWidth: 0 }}>
      <div className="small">{s.title || 'Selection'} · <span className="muted">{new Date(s.publish_at) > new Date() ? `goes live ${fmtDate(s.publish_at, true)} (${ago(s.publish_at)})` : `live since ${fmtDate(s.publish_at, true)}`}</span></div>
      <div className="muted xsmall" style={{ marginTop: 4, whiteSpace: compact ? 'nowrap' : 'normal', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: compact ? 520 : 'none' }}>
        {names.length ? names.join(' · ') : 'Empty'}
      </div>
    </div>
  );
}

function SelectionEditor({ sel, onClose }) {
  const { toast, confirm } = useUi();
  const isNew = Boolean(sel.isNew);
  const [title, setTitle] = useState(sel.title || '');
  const [note, setNote] = useState(sel.note || '');
  const [publishAt, setPublishAt] = useState(toLocalInput(sel.publish_at));
  const [items, setItems] = useState(isNew ? sel.items : (sel.hot_foundries || []).sort((a, b) => a.position - b.position).map((h) => h.foundries).filter(Boolean));
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!q.trim()) { setResults([]); return; }
    const t = setTimeout(() => searchFoundries({ q, limit: 12 }).then(setResults), 160);
    return () => clearTimeout(t);
  }, [q]);

  const move = (i, d) => setItems((l) => { const n = [...l]; const j = i + d; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const add = (f) => { if (!items.find((x) => x.id === f.id)) setItems((l) => [...l, f]); setQ(''); };

  const save = async () => {
    setError(null);
    if (!items.length) return setError('Add at least one foundry.');
    let when = new Date(publishAt);
    if (isNaN(when)) return setError('Choose a publication date.');
    // the picker has minute precision: "now or earlier" means publish at this exact moment
    if (when <= new Date()) when = new Date();
    setBusy(true);
    try {
      const row = { title: title.trim() || null, note: note.trim() || null, publish_at: when.toISOString(), expires_at: new Date(when.getTime() + 864e5).toISOString() };
      const s = isNew ? must(await supabase.from('hot_selections').insert(row).select().single())
        : must(await supabase.from('hot_selections').update(row).eq('id', sel.id).select().single());
      must(await supabase.from('hot_foundries').delete().eq('selection_id', s.id));
      must(await supabase.from('hot_foundries').insert(items.map((f, i) => ({ selection_id: s.id, foundry_id: f.id, position: i + 1 }))));
      toast(when <= new Date() ? 'Published — every user now sees this selection' : `Scheduled for ${fmtDate(when, true)}`);
      onClose();
    } catch (e) { setError(e); } finally { setBusy(false); }
  };

  const del = async () => {
    if (!(await confirm({ title: 'Delete this selection?', body: 'If it is live, the previous selection will be shown again.' }))) return;
    const { error: err } = await supabase.from('hot_selections').delete().eq('id', sel.id);
    if (err) return setError(err);
    toast('Selection deleted'); onClose();
  };

  return (
    <div style={{ maxWidth: 720 }}>
      <button className="linkbtn" onClick={onClose}>← Back to Hot Foundries</button>
      <h2 style={{ fontSize: 22, color: 'var(--black)', margin: '14px 0 20px' }}>{isNew ? 'New selection' : 'Edit selection'}</h2>
      <ErrorNote error={error} />
      <div className="form-grid">
        <label className="field"><span>Goes live at</span><input className="input" type="datetime-local" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} />
          <div className="hint">Your local time. Stays live until a newer selection is published (normally 24 h).</div></label>
        <label className="field"><span>Title (optional)</span><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Monday picks" /></label>
        <label className="field full"><span>Editor’s note (optional)</span><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Shown at the top of Hot Foundries" /></label>
      </div>

      <div className="field"><span>Foundries ({items.length})</span>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the catalogue to add…" />
        {results.length > 0 && (
          <div className="pick-list" style={{ maxHeight: 220 }}>
            {results.map((f) => (
              <button key={f.id} className={`pick-row${items.find((x) => x.id === f.id) ? ' done' : ''}`} onClick={() => add(f)}>
                <span>{f.name}</span><span className="pr-meta">{items.find((x) => x.id === f.id) ? 'Added' : 'Add'}</span>
              </button>
            ))}
          </div>
        )}
        <div className="sel-list">
          {items.length === 0 && <Empty>No foundries yet — search above.</Empty>}
          {items.map((f, i) => (
            <div key={f.id} className="sel-row">
              <span className="num">{String(i + 1).padStart(4, '0')}</span><span>{f.name}</span><span className="spacer" />
              <button className="btn ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Up">↑</button>
              <button className="btn ghost" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Down">↓</button>
              <button className="btn ghost" onClick={() => setItems((l) => l.filter((x) => x.id !== f.id))} aria-label="Remove">×</button>
            </div>
          ))}
        </div>
      </div>

      <div className="row">
        <button className="btn primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : new Date(publishAt) <= new Date() ? 'Publish now' : 'Schedule'}</button>
        <button className="btn" onClick={onClose}>Cancel</button>
        <span className="spacer" />
        {!isNew && <button className="btn ghost danger" onClick={del}>Delete selection</button>}
      </div>
    </div>
  );
}
