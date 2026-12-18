import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';

/** Generic async loader with refetch. */
export function useQuery(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const seq = useRef(0);
  const run = useCallback(async () => {
    const id = ++seq.current;
    setState((s) => ({ ...s, loading: true }));
    try {
      const data = await fn();
      if (id === seq.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (id === seq.current) setState({ data: null, error, loading: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { run(); }, [run]);
  return { ...state, refetch: run, setData: (d) => setState((s) => ({ ...s, data: typeof d === 'function' ? d(s.data) : d })) };
}

/** Re-run `onChange` whenever any of the given tables change (Supabase Realtime). */
export function useRealtime(tables, onChange) {
  const cb = useRef(onChange);
  cb.current = onChange;
  useEffect(() => {
    let ch = null;
    try { // some browsers refuse the live connection (private tabs, strict networks): the page works without it
      ch = supabase.channel(`rt-${tables.join('-')}-${Math.random().toString(36).slice(2, 7)}`);
      tables.forEach((t) => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => cb.current()));
      ch.subscribe();
    } catch (e) { console.warn('[Directory] live updates off', e); }
    const onVis = () => document.visibilityState === 'visible' && cb.current();
    document.addEventListener('visibilitychange', onVis);
    return () => { if (ch) Promise.resolve(supabase.removeChannel(ch)).catch(() => {}); document.removeEventListener('visibilitychange', onVis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tables.join(',')]);
}

const must = ({ data, error }) => { if (error) throw error; return data; };

const PAGE = 1000;
/** Supabase returns at most 1000 rows per request: ask for one page after another until the rows end. */
export async function fetchAll(query) {
  const all = [];
  for (let from = 0; ; from += PAGE) {
    const rows = must(await query(from + PAGE).range(from, from + PAGE - 1));
    all.push(...rows);
    if (rows.length < PAGE) return all;
  }
}

export const FOUNDRY_FIELDS = 'id, slug, name, short_description, city, country, website_url, image_url, created_at, save_count, tags';

export async function fetchCategories() {
  return must(await supabase.from('categories').select('*').order('kind').order('position').order('name'));
}

export async function fetchCountries() {
  const rows = await fetchAll(() => supabase.from('foundries').select('country').not('country', 'is', null).order('id'));
  return [...new Set(rows.map((r) => r.country))].sort();
}

export async function searchFoundries({ q, country, style, category, since, sort, limit }) {
  const search = (max) => supabase.rpc('search_foundries', {
    p_query: q || null, p_country: country || null, p_style: style || null, p_category: category || null,
    p_since: since || null, p_sort: sort || 'name', p_limit: max
  });
  return limit ? must(await search(limit)) : fetchAll(search);
}

export async function fetchCatalogueCount() {
  const { count, error } = await supabase.from('foundries').select('id', { count: 'exact', head: true }).eq('is_published', true);
  if (error) throw error;
  return count;
}

export async function fetchMyFolderCount(userId) {
  if (!userId) return null;
  const { count, error } = await supabase.from('blocks').select('id', { count: 'exact', head: true }).eq('user_id', userId);
  if (error) throw error;
  return count;
}

/** A few foundry names in random order: ids are random, so any slice of the list is a random pick. */
export async function fetchRandomNames(n = 40) {
  const total = await fetchCatalogueCount();
  const from = Math.floor(Math.random() * Math.max(1, total - n));
  const rows = must(await supabase.from('foundries').select('name').eq('is_published', true).order('id').range(from, from + n - 1));
  return rows.map((r) => r.name).filter((x) => x.length <= 28)
    .map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}

export async function fetchLatest(limit = 12) {
  return must(await supabase.from('foundries').select(FOUNDRY_FIELDS)
    .eq('is_published', true).order('created_at', { ascending: false }).limit(limit));
}

/** Live Hot selection (the latest one whose publish time has passed). */
export async function fetchHot() {
  const sel = must(await supabase.from('hot_selections')
    .select(`id, title, note, publish_at, expires_at, updated_at, hot_foundries(position, foundries(${FOUNDRY_FIELDS}))`)
    .lte('publish_at', new Date().toISOString())
    .order('publish_at', { ascending: false }).limit(1).maybeSingle());
  const next = must(await supabase.rpc('next_hot_publish_at'));
  if (!sel) return { selection: null, items: [], next };
  const items = (sel.hot_foundries || [])
    .filter((h) => h.foundries)
    .sort((a, b) => a.position - b.position)
    .map((h) => h.foundries);
  return { selection: sel, items, next };
}

/** Hook: Hot selection that refreshes on admin edits and exactly when a scheduled selection goes live. */
export function useHot() {
  const q = useQuery(fetchHot, []);
  useRealtime(['hot_selections', 'hot_foundries'], q.refetch);
  useEffect(() => {
    const next = q.data?.next;
    if (!next) return;
    const ms = Math.min(new Date(next).getTime() - Date.now() + 1500, 2 ** 31 - 1);
    if (ms <= 0) return;
    const t = setTimeout(q.refetch, ms);
    return () => clearTimeout(t);
  }, [q.data?.next, q.refetch]);
  // safety net: re-check every 10 minutes while open
  useEffect(() => { const i = setInterval(q.refetch, 600000); return () => clearInterval(i); }, [q.refetch]);
  return q;
}

export async function fetchPublicBlocks(limit = 12) {
  const rows = must(await supabase.from('blocks')
    .select('id, title, description, visibility, updated_at, user_id, block_items!block_items_block_id_fkey(count)')
    .eq('visibility', 'public').order('updated_at', { ascending: false }).limit(limit));
  return attachOwners(rows);
}

export async function attachOwners(rows) {
  const ids = [...new Set(rows.map((r) => r.user_id))];
  if (!ids.length) return rows;
  const profiles = must(await supabase.from('profiles').select('id, username, display_name, avatar_url').in('id', ids));
  const map = Object.fromEntries(profiles.map((p) => [p.id, p]));
  return rows.map((r) => ({ ...r, owner: map[r.user_id], username: map[r.user_id]?.username, count: r.block_items?.[0]?.count ?? 0 }));
}

export async function fetchMyBlocks(userId) {
  const rows = must(await supabase.from('blocks')
    .select('id, title, description, visibility, updated_at, user_id, block_items!block_items_block_id_fkey(count)')
    .eq('user_id', userId).order('updated_at', { ascending: false }));
  return rows.map((r) => ({ ...r, count: r.block_items?.[0]?.count ?? 0 }));
}

export async function fetchSavedIds(userId) {
  if (!userId) return new Set();
  const rows = must(await supabase.from('saved_foundries').select('foundry_id').eq('user_id', userId));
  return new Set(rows.map((r) => r.foundry_id));
}

export async function toggleSave(userId, foundryId, saved) {
  if (saved) {
    must(await supabase.from('saved_foundries').delete().eq('user_id', userId).eq('foundry_id', foundryId));
    return false;
  }
  must(await supabase.from('saved_foundries').insert({ user_id: userId, foundry_id: foundryId }));
  return true;
}

export async function createBlock({ userId, title, description, visibility = 'private' }) {
  return must(await supabase.from('blocks')
    .insert({ user_id: userId, title: title.trim(), description: description?.trim() || null, visibility })
    .select().single());
}

export async function addItem(item) {
  return must(await supabase.from('block_items').insert({ position: 0, ...item }).select().single());
}

export { must };
