// =====================================================================
// DEMO MODE — an in-browser stand-in for Supabase, used only when the
// app is built with VITE_DEMO=1. Same API surface the app uses
// (from/select/eq/…, rpc, auth, storage, channel), same rules as the
// real database (RLS-like visibility, admin-only catalogue, triggers),
// data kept in localStorage on this device. Not used in production.
// =====================================================================
import seed from '../demo/seed.json';

const KEY = 'directory.demo.v1';
const ADMIN_EMAIL = 'giakocellotto@gmail.com';
const ADMIN_USERNAME = 'giakocellotto';
const uuid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const clone = (x) => JSON.parse(JSON.stringify(x));

// ---------------------------------------------------------------- storage
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.v === 1) return s; } catch { /* fresh */ }
  const db = {
    v: 1, session: null, users: [], files: {},
    t: {
      profiles: [], categories: seed.categories, foundries: seed.foundries, foundry_categories: seed.foundry_categories,
      saved_foundries: [], blocks: [], block_items: [], hot_selections: seed.hot_selections, hot_foundries: seed.hot_foundries
    }
  };
  // make dates relative to the first visit
  const base = Date.now();
  db.t.foundries.forEach((f, i, a) => { f.created_at = f.updated_at = new Date(base - (a.length - i) * 60000).toISOString(); });
  db.t.hot_selections.forEach((s) => { s.publish_at = s.created_at = s.updated_at = new Date(base - 3600000).toISOString(); s.expires_at = new Date(base + 20 * 3600000).toISOString(); });
  return db;
}
let db; // created on first use, only in demo builds
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* quota: keep in memory */ } };

const me = () => db.session?.user?.id || null;
const isAdmin = () => db.t.profiles.some((p) => p.id === me() && p.role === 'admin');
const err = (message, code) => ({ message, code });

// ------------------------------------------------------- visibility (RLS)
function visible(table, row) {
  switch (table) {
    case 'foundries': return row.is_published || isAdmin();
    case 'blocks': return row.visibility === 'public' || row.user_id === me();
    case 'block_items': { const b = db.t.blocks.find((x) => x.id === row.block_id); return !!b && (b.visibility === 'public' || b.user_id === me()); }
    case 'saved_foundries': return row.user_id === me();
    case 'hot_selections': return new Date(row.publish_at) <= new Date() || isAdmin();
    case 'hot_foundries': { const s = db.t.hot_selections.find((x) => x.id === row.selection_id); return !!s && visible('hot_selections', s); }
    default: return true;
  }
}
function canWrite(table, row) {
  const owns = (blockId) => db.t.blocks.some((b) => b.id === blockId && b.user_id === me());
  switch (table) {
    case 'foundries': case 'categories': case 'foundry_categories': case 'hot_selections': case 'hot_foundries': return isAdmin();
    case 'blocks': case 'saved_foundries': return !!me() && row.user_id === me();
    case 'block_items': return !!me() && owns(row.block_id) && (!row.linked_block_id || owns(row.linked_block_id));
    case 'profiles': return row.id === me() || isAdmin();
    default: return false;
  }
}

// ------------------------------------------------------------ relations
const REL = {
  'foundries>foundry_categories': { many: true, table: 'foundry_categories', fk: 'foundry_id' },
  'foundry_categories>categories': { table: 'categories', local: 'category_id' },
  'blocks>block_items!block_items_block_id_fkey': { many: true, table: 'block_items', fk: 'block_id' },
  'block_items>blocks!block_items_block_id_fkey': { table: 'blocks', local: 'block_id' },
  'block_items>blocks!block_items_linked_block_id_fkey': { table: 'blocks', local: 'linked_block_id' },
  'block_items>foundries': { table: 'foundries', local: 'foundry_id' },
  'saved_foundries>foundries': { table: 'foundries', local: 'foundry_id' },
  'hot_selections>hot_foundries': { many: true, table: 'hot_foundries', fk: 'selection_id' },
  'hot_foundries>foundries': { table: 'foundries', local: 'foundry_id' }
};

/** Parse a PostgREST select string into [{name, alias, rel, children}] */
function parseSelect(str) {
  const out = []; let i = 0; str = str || '*';
  const read = () => {
    let tok = '';
    while (i < str.length && !',()'.includes(str[i])) tok += str[i++];
    tok = tok.trim();
    let children = null;
    if (str[i] === '(') {
      i++; const start = i; let depth = 1;
      while (i < str.length && depth) { if (str[i] === '(') depth++; if (str[i] === ')') depth--; i++; }
      children = parseSelect(str.slice(start, i - 1));
    }
    const [alias, name] = tok.includes(':') ? tok.split(':').map((s) => s.trim()) : [null, tok];
    return { name, alias, children };
  };
  while (i < str.length) { const t = read(); if (t.name) out.push(t); if (str[i] === ',') i++; }
  return out;
}

function shape(table, row, fields) {
  const o = {};
  for (const f of fields) {
    if (!f.children) {
      if (f.name === '*') Object.assign(o, clone(row)); else o[f.alias || f.name] = clone(row[f.name] ?? null);
      continue;
    }
    const rel = REL[`${table}>${f.name}`];
    const key = f.alias || f.name.split('!')[0];
    if (!rel) { o[key] = null; continue; }
    if (rel.many) {
      const rows = db.t[rel.table].filter((r) => r[rel.fk] === row.id && visible(rel.table, r));
      o[key] = f.children.length === 1 && f.children[0].name === 'count' ? [{ count: rows.length }] : rows.map((r) => shape(rel.table, r, f.children));
    } else {
      const target = db.t[rel.table].find((r) => r.id === row[rel.local]);
      o[key] = target && visible(rel.table, target) ? shape(rel.table, target, f.children) : null;
    }
  }
  return o;
}

// --------------------------------------------------------------- triggers
function beforeInsert(table, row) {
  row.id ??= uuid();
  if ('created_at' in row || ['blocks', 'block_items', 'saved_foundries', 'hot_selections', 'foundries', 'categories'].includes(table)) row.created_at ??= now();
  if (['blocks', 'foundries', 'hot_selections'].includes(table)) row.updated_at = now();
  if (table === 'blocks') { row.visibility ??= 'private'; row.description ??= null; }
  if (table === 'block_items' && !row.position) row.position = Math.max(0, ...db.t.block_items.filter((x) => x.block_id === row.block_id).map((x) => x.position)) + 1;
  if (table === 'foundries') { row.save_count ??= 0; row.typefaces ??= []; row.tags ??= []; row.is_published ??= true; row.needs_review ??= false; }
}
function afterChange(table, row, op) {
  if (table === 'saved_foundries') {
    const f = db.t.foundries.find((x) => x.id === row.foundry_id);
    if (f) f.save_count = Math.max(0, f.save_count + (op === 'insert' ? 1 : -1));
  }
  if (table === 'block_items') { const b = db.t.blocks.find((x) => x.id === row.block_id); if (b) b.updated_at = now(); }
  if (table === 'hot_foundries') { const s = db.t.hot_selections.find((x) => x.id === row.selection_id); if (s) s.updated_at = now(); }
}
function cascadeDelete(table, row) {
  const del = (t, pred) => { db.t[t].filter(pred).forEach((r) => cascadeDelete(t, r)); db.t[t] = db.t[t].filter((r) => !pred(r)); };
  if (table === 'blocks') { del('block_items', (r) => r.block_id === row.id || r.linked_block_id === row.id); }
  if (table === 'foundries') { del('foundry_categories', (r) => r.foundry_id === row.id); del('block_items', (r) => r.foundry_id === row.id); del('hot_foundries', (r) => r.foundry_id === row.id); del('saved_foundries', (r) => r.foundry_id === row.id); }
  if (table === 'categories') del('foundry_categories', (r) => r.category_id === row.id);
  if (table === 'hot_selections') del('hot_foundries', (r) => r.selection_id === row.id);
}

// ---------------------------------------------------------- query builder
class Query {
  constructor(table) { this.table = table; this.filters = []; this.op = 'select'; this.fields = parseSelect('*'); this.orders = []; this.max = null; this.one = null; this.wantRows = false; }
  select(cols = '*', opts = {}) { this.fields = parseSelect(cols); this.opts = opts; if (this.op !== 'select') this.wantRows = true; return this; }
  eq(c, v) { this.filters.push((r) => r[c] === v); return this; }
  neq(c, v) { this.filters.push((r) => r[c] !== v); return this; }
  in(c, vs) { this.filters.push((r) => vs.includes(r[c])); return this; }
  lte(c, v) { this.filters.push((r) => r[c] <= v); return this; }
  gte(c, v) { this.filters.push((r) => r[c] >= v); return this; }
  ilike(c, pat) { const re = new RegExp('^' + pat.split('%').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$', 'i'); this.filters.push((r) => re.test(r[c] || '')); return this; }
  not(c, op, v) { if (op === 'is' && v === null) this.filters.push((r) => r[c] != null); return this; }
  order(c, { ascending = true } = {}) { this.orders.push([c, ascending]); return this; }
  limit(n) { this.max = n; return this; }
  range(from, to) { this.from = from; this.max = to - from + 1; return this; }
  maybeSingle() { this.one = 'maybe'; return this; }
  single() { this.one = 'single'; return this; }
  insert(v) { this.op = 'insert'; this.values = Array.isArray(v) ? v : [v]; return this; }
  update(p) { this.op = 'update'; this.patch = p; return this; }
  delete() { this.op = 'delete'; return this; }
  then(res, rej) { try { res(this.run()); } catch (e) { rej ? rej(e) : res({ data: null, error: err(e.message) }); } }

  rows() { return db.t[this.table].filter((r) => visible(this.table, r) && this.filters.every((f) => f(r))); }
  finish(rows) {
    for (const [c, asc] of [...this.orders].reverse()) rows = [...rows].sort((a, b) => (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0) * (asc ? 1 : -1));
    if (this.max != null) rows = rows.slice(this.from || 0, (this.from || 0) + this.max);
    const count = rows.length;
    if (this.opts?.head) return { data: null, count: this.rows().length, error: null };
    let data = rows.map((r) => shape(this.table, r, this.fields));
    if (this.one) {
      if (data.length > 1 || (this.one === 'single' && !data.length)) return { data: null, error: err(data.length ? 'Multiple rows' : 'Row not found', 'PGRST116') };
      data = data[0] ?? null;
    }
    return { data, count, error: null };
  }
  run() {
    const T = db.t[this.table];
    if (this.op === 'select') return this.finish(this.rows());
    if (this.op === 'insert') {
      const added = [];
      for (const v of this.values) {
        const row = { ...clone(v) };
        if (this.table === 'blocks' || this.table === 'saved_foundries') row.user_id ??= me();
        if (!canWrite(this.table, row)) return { data: null, error: err(`new row violates row-level security policy for table "${this.table}"`, '42501') };
        if (this.table === 'saved_foundries' && T.some((x) => x.user_id === row.user_id && x.foundry_id === row.foundry_id)) return { data: null, error: err('duplicate key', '23505') };
        if (['foundries', 'categories'].includes(this.table) && T.some((x) => x.slug === row.slug)) return { data: null, error: err('duplicate key value violates unique constraint', '23505') };
        beforeInsert(this.table, row); T.push(row); afterChange(this.table, row, 'insert'); added.push(row);
      }
      save(); return this.wantRows ? this.finish(added) : { data: null, error: null };
    }
    if (this.op === 'update') {
      const targets = this.rows().filter((r) => canWrite(this.table, r));
      for (const r of targets) {
        if (this.table === 'profiles') {
          if ('role' in this.patch && this.patch.role !== r.role && !isAdmin()) return { data: null, error: err('Not allowed to change role') };
          if (this.patch.username) {
            const u = this.patch.username.toLowerCase();
            if (u !== r.username && (u === ADMIN_USERNAME || r.username === ADMIN_USERNAME)) return { data: null, error: err('Username reserved') };
            if (u !== r.username && db.t.profiles.some((p) => p.username === u)) return { data: null, error: err('duplicate key', '23505') };
            this.patch.username = u;
          }
        }
        if (['foundries', 'categories'].includes(this.table) && this.patch.slug && T.some((x) => x.slug === this.patch.slug && x.id !== r.id)) return { data: null, error: err('duplicate key', '23505') };
        Object.assign(r, clone(this.patch));
        if (['blocks', 'foundries', 'hot_selections', 'profiles'].includes(this.table)) r.updated_at = now();
      }
      save(); return this.wantRows ? this.finish(targets) : { data: null, error: null };
    }
    if (this.op === 'delete') {
      const targets = this.rows().filter((r) => canWrite(this.table, r));
      targets.forEach((r) => { cascadeDelete(this.table, r); afterChange(this.table, r, 'delete'); });
      db.t[this.table] = T.filter((r) => !targets.includes(r));
      save(); return { data: null, error: null };
    }
  }
}

// ------------------------------------------------------------------- rpc
const RPC = {
  username_available: ({ p_username }) => {
    const u = (p_username || '').toLowerCase();
    return /^[a-z0-9_]{3,30}$/.test(u) && u !== ADMIN_USERNAME && !db.t.profiles.some((p) => p.username === u);
  },
  next_hot_publish_at: () => db.t.hot_selections.map((s) => s.publish_at).filter((d) => new Date(d) > new Date()).sort()[0] || null,
  reorder_block_items: ({ p_block, p_ids }) => {
    if (!db.t.blocks.some((b) => b.id === p_block && b.user_id === me())) throw new Error('Not allowed');
    p_ids.forEach((id, i) => { const it = db.t.block_items.find((x) => x.id === id && x.block_id === p_block); if (it) it.position = i + 1; });
    save(); return null;
  },
  admin_list_users: () => {
    if (!isAdmin()) throw new Error('Not allowed');
    return db.t.profiles.map((p) => ({
      id: p.id, username: p.username, role: p.role, created_at: p.created_at, email_confirmed: true,
      email: db.users.find((u) => u.id === p.id)?.email,
      blocks: db.t.blocks.filter((b) => b.user_id === p.id).length, saved: db.t.saved_foundries.filter((s) => s.user_id === p.id).length
    }));
  },
  search_foundries: ({ p_query, p_country, p_style, p_category, p_since, p_sort = 'name', p_limit = 500 }) => {
    const catsOf = (f) => db.t.foundry_categories.filter((fc) => fc.foundry_id === f.id).map((fc) => db.t.categories.find((c) => c.id === fc.category_id)).filter(Boolean);
    const q = (p_query || '').trim().toLowerCase();
    let rows = db.t.foundries.filter((f) => visible('foundries', f)
      && (!p_country || f.country === p_country) && (!p_since || f.created_at >= p_since)
      && (!p_style || catsOf(f).some((c) => c.slug === p_style)) && (!p_category || catsOf(f).some((c) => c.slug === p_category))
      && (!q || [f.name, f.short_description, f.description, f.about, f.city, f.country, f.website_url, ...(f.tags || []), ...(f.typefaces || []), ...catsOf(f).map((c) => c.name)]
        .filter(Boolean).join(' ').toLowerCase().includes(q)));
    rows.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    if (p_sort === 'popular') rows.sort((a, b) => b.save_count - a.save_count);
    if (p_sort === 'newest') rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    return clone(rows.slice(0, p_limit));
  }
};

// ------------------------------------------------------------------- auth
const listeners = new Set();
const emit = (event) => listeners.forEach((cb) => setTimeout(() => cb(event, db.session), 0));
const makeSession = (u) => ({ access_token: 'demo', user: { id: u.id, email: u.email, user_metadata: { username: u.username } } });

const auth = {
  async getSession() { return { data: { session: db.session }, error: null }; },
  onAuthStateChange(cb) { listeners.add(cb); setTimeout(() => cb('INITIAL_SESSION', db.session), 0); return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } }; },
  async signUp({ email, password, options }) {
    email = email.toLowerCase();
    if (db.users.some((u) => u.email === email)) return { data: {}, error: err('User already registered') };
    const admin = email === ADMIN_EMAIL;
    let username = admin ? ADMIN_USERNAME : (options?.data?.username || '').toLowerCase();
    if (!admin && username === ADMIN_USERNAME) return { data: {}, error: err('Database error saving new user') };
    if (!/^[a-z0-9_]{3,30}$/.test(username) || db.t.profiles.some((p) => p.username === username)) return { data: {}, error: err('Database error saving new user') };
    const u = { id: uuid(), email, password, username };
    db.users.push(u);
    db.t.profiles.push({ id: u.id, username, display_name: null, bio: null, website: null, avatar_url: null, preferences: {}, role: admin ? 'admin' : 'user', created_at: now(), updated_at: now() });
    db.session = makeSession(u); save(); emit('SIGNED_IN');
    return { data: { user: db.session.user, session: db.session }, error: null };
  },
  async signInWithPassword({ email, password }) {
    const u = db.users.find((x) => x.email === email.toLowerCase() && x.password === password);
    if (!u) return { data: {}, error: err('Invalid login credentials') };
    db.session = makeSession(u); save(); emit('SIGNED_IN');
    return { data: { session: db.session }, error: null };
  },
  async signOut() { db.session = null; save(); emit('SIGNED_OUT'); return { error: null }; },
  async resetPasswordForEmail() { return { data: {}, error: null }; },
  async updateUser(patch) {
    const u = db.users.find((x) => x.id === me()); if (!u) return { data: {}, error: err('Not logged in') };
    if (patch.email) u.email = patch.email.toLowerCase();
    if (patch.password) u.password = patch.password;
    db.session = makeSession(u); save(); emit('USER_UPDATED');
    return { data: { user: db.session.user }, error: null };
  }
};

// ---------------------------------------------------------------- storage
const storage = {
  from(bucket) {
    return {
      async upload(path, file) {
        const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
        if (url.length > 3.5e6) return { data: null, error: err('In the demo, files are kept on this device and must be under ~2.5 MB.') };
        db.files[`${bucket}/${path}`] = url; save();
        return { data: { path }, error: null };
      },
      getPublicUrl(path) { return { data: { publicUrl: db.files[`${bucket}/${path}`] || '' } }; }
    };
  }
};

// --------------------------------------------------------------- export
export function createDemoClient() {
  db = load();
  return {
    from: (t) => { if (!db.t[t]) throw new Error(`Unknown table ${t}`); return new Query(t); },
    rpc: (name, args = {}) => {
      const run = async () => { try { return { data: RPC[name](args), error: null }; } catch (e) { return { data: null, error: err(e.message) }; } };
      return {
        then: (ok, ko) => run().then(ok, ko),
        range: async (from, to) => { const r = await run(); return r.error ? r : { ...r, data: r.data.slice(from, to + 1) }; }
      };
    },
    auth, storage,
    channel: () => { const ch = { on: () => ch, subscribe: () => ch }; return ch; },
    removeChannel: () => {}
  };
}

export function resetDemo() { localStorage.removeItem(KEY); location.reload(); }
