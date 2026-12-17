import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery, useRealtime, fetchCategories, fetchCountries, searchFoundries } from '../lib/data.js';
import { supabase } from '../lib/supabase.js';
import { FoundryGrid, FoundryList, SkeletonGrid, BlockCard } from './Tiles.jsx';
import { Empty, ErrorNote } from '../lib/ui.jsx';
import { plural } from '../lib/format.js';
import { attachOwners } from '../lib/data.js';

const SINCE = { '': null, '7': 7, '30': 30, '365': 365 };

/** Catalogue browser with filters. `withQuery` adds the live search field (Search page). */
export default function FoundryBrowser({ withQuery = false }) {
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) || '';
  const [q, setQ] = useState(get('q'));
  const [debounced, setDebounced] = useState(get('q'));
  const [view, setView] = useState(() => localStorageGet('tfd.view') || 'grid');

  useEffect(() => { const t = setTimeout(() => setDebounced(q), 180); return () => clearTimeout(t); }, [q]);
  useEffect(() => { if (withQuery) set('q', debounced); /* keep URL in sync */ // eslint-disable-next-line
  }, [debounced]);
  useEffect(() => { const urlQ = get('q'); if (urlQ !== q && urlQ !== debounced) { setQ(urlQ); setDebounced(urlQ); } // eslint-disable-next-line
  }, [params]);

  function set(k, v) {
    const n = new URLSearchParams(params);
    v ? n.set(k, v) : n.delete(k);
    setParams(n, { replace: true });
  }

  const cats = useQuery(fetchCategories, []);
  const countries = useQuery(fetchCountries, []);
  const styles = (cats.data || []).filter((c) => c.kind === 'style');
  const categories = (cats.data || []).filter((c) => c.kind === 'category');

  const since = SINCE[get('added')] ? new Date(Date.now() - SINCE[get('added')] * 864e5).toISOString() : null;
  const filters = { q: withQuery ? debounced : '', country: get('country'), style: get('style'), category: get('category'), since, sort: get('sort') || 'name' };
  const key = JSON.stringify({ ...filters, since: get('added') });
  const res = useQuery(() => searchFoundries(filters), [key]);
  useRealtime(['foundries'], res.refetch);

  // also match public blocks by title on the Search page
  const blocks = useQuery(async () => {
    if (!withQuery || !debounced.trim()) return [];
    const { data, error } = await supabase.from('blocks')
      .select('id, title, visibility, updated_at, user_id, block_items!block_items_block_id_fkey(count)')
      .eq('visibility', 'public').ilike('title', `%${debounced.trim()}%`).limit(8);
    if (error) throw error;
    return attachOwners(data);
  }, [withQuery, debounced]);

  const setViewPersist = (v) => { setView(v); localStorageSet('tfd.view', v); };
  const anyFilter = useMemo(() => ['country', 'style', 'category', 'added'].some((k) => params.get(k)), [params]);

  return (
    <>
      {withQuery && (
        <input className="search-big" autoFocus={!window.matchMedia('(max-width: 760px)').matches} value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Name, city, style, typeface…" aria-label="Search the directory" enterKeyHint="search" />
      )}
      <div className="filters">
        <select className="select" value={get('style')} onChange={(e) => set('style', e.target.value)} aria-label="Style">
          <option value="">All styles</option>
          {styles.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <select className="select" value={get('category')} onChange={(e) => set('category', e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <select className="select" value={get('country')} onChange={(e) => set('country', e.target.value)} aria-label="Country">
          <option value="">All countries</option>
          {(countries.data || []).map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="select" value={get('added')} onChange={(e) => set('added', e.target.value)} aria-label="Date added">
          <option value="">Any time</option>
          <option value="7">Added this week</option>
          <option value="30">Added this month</option>
          <option value="365">Added this year</option>
        </select>
        <select className="select" value={get('sort') || 'name'} onChange={(e) => set('sort', e.target.value === 'name' ? '' : e.target.value)} aria-label="Sort">
          <option value="name">A–Z</option>
          <option value="newest">Newest</option>
          <option value="popular">Most saved</option>
        </select>
        {anyFilter && <button className="linkbtn" onClick={() => setParams(withQuery && q ? { q } : {}, { replace: true })}>Clear</button>}
        <span className="count">
          {res.data ? plural(res.data.length, 'foundry', 'foundries') : ' '}
          <span style={{ marginLeft: 12 }}>
            <button className={`linkbtn${view === 'grid' ? ' muted-dark' : ''}`} style={{ color: view === 'grid' ? 'var(--black)' : undefined }} onClick={() => setViewPersist('grid')}>Grid</button>
            <span className="muted"> · </span>
            <button className="linkbtn" style={{ color: view === 'list' ? 'var(--black)' : undefined }} onClick={() => setViewPersist('list')}>List</button>
          </span>
        </span>
      </div>

      <ErrorNote error={res.error} />
      {res.loading && !res.data && <SkeletonGrid />}
      {res.data && res.data.length === 0 && (
        <Empty title="Nothing here yet">
          No foundry matches {withQuery && debounced ? <>“{debounced}”</> : 'these filters'}. Try a broader term, or clear the filters.
        </Empty>
      )}
      {res.data && res.data.length > 0 && (view === 'grid' ? <FoundryGrid items={res.data} /> : <FoundryList items={res.data} />)}

      {withQuery && blocks.data?.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Folders</h2><span className="muted small">public collections matching “{debounced}”</span></div>
          <div className="grid">{blocks.data.map((b) => <BlockCard key={b.id} b={b} />)}</div>
        </section>
      )}
      {withQuery && !debounced && (
        <p className="muted small" style={{ marginTop: 40 }}>
          Tip: try a city (“Zurich”), a style (“serif”), a typeface (“Söhne”) or browse the <Link to="/foundries" style={{ textDecoration: 'underline' }}>full catalogue</Link>.
        </p>
      )}
    </>
  );
}

function localStorageGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function localStorageSet(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } }
