import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { supabase, uploadImage } from '../../lib/supabase.js';
import { useUi, Loading, ErrorNote } from '../../lib/ui.jsx';
import { must, fetchCategories } from '../../lib/data.js';
import { PageHead } from '../../components/Chrome.jsx';
import { normalizeUrl, slugify, fmtDate } from '../../lib/format.js';

const EMPTY = { name: '', slug: '', short_description: '', description: '', about: '', city: '', country: '', website_url: '', image_url: '', typefaces: '', tags: '', is_published: true, needs_review: false };

export default function FoundryEdit() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const { toast, confirm } = useUi();
  const [form, setForm] = useState(isNew ? EMPTY : null);
  const [meta, setMeta] = useState(null);
  const [cats, setCats] = useState([]);
  const [picked, setPicked] = useState(new Set());
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCategories().then(setCats);
    if (isNew) return;
    (async () => {
      try {
        const f = must(await supabase.from('foundries').select('*, foundry_categories(category_id)').eq('id', id).single());
        setForm({ ...EMPTY, ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v ?? ''])), typefaces: (f.typefaces || []).join(', '), tags: (f.tags || []).join(', ') });
        setPicked(new Set(f.foundry_categories.map((x) => x.category_id)));
        setMeta(f);
      } catch (e) { setError(e); }
    })();
  }, [id, isNew]);

  if (!form) return error ? <ErrorNote error={error} /> : <Loading />;

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: v, ...(k === 'name' && !slugTouched ? { slug: slugify(v) } : {}) }));
  };
  const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

  const onImage = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setBusy(true);
    try {
      const path = await uploadImage('foundry-images', 'logos', file);
      const url = supabase.storage.from('foundry-images').getPublicUrl(path).data.publicUrl;
      setForm((f) => ({ ...f, image_url: url }));
      toast('Image uploaded — save to publish it');
    } catch (err) { setError(err); } finally { setBusy(false); }
  };

  const save = async (e) => {
    e.preventDefault(); setError(null);
    if (!form.name.trim()) return setError('Name is required.');
    const website = normalizeUrl(form.website_url);
    try { new URL(website); } catch { return setError('Enter a valid website URL.'); }
    const slug = slugify(form.slug || form.name);
    if (!slug) return setError('Slug is required.');
    const row = {
      name: form.name.trim(), slug, short_description: form.short_description.trim() || null,
      description: form.description.trim() || null, about: form.about.trim() || null,
      city: form.city.trim() || null, country: form.country.trim() || null, website_url: website,
      image_url: form.image_url || null, typefaces: list(form.typefaces), tags: list(form.tags),
      is_published: form.is_published, needs_review: form.needs_review
    };
    setBusy(true);
    try {
      const saved = isNew
        ? must(await supabase.from('foundries').insert(row).select().single())
        : must(await supabase.from('foundries').update(row).eq('id', id).select().single());
      // sync categories
      must(await supabase.from('foundry_categories').delete().eq('foundry_id', saved.id));
      if (picked.size) must(await supabase.from('foundry_categories').insert([...picked].map((c) => ({ foundry_id: saved.id, category_id: c }))));
      toast(isNew ? `${saved.name} added to the catalogue` : 'Saved — live for everyone');
      navigate(isNew ? `/admin/foundries/${saved.id}` : '/admin', { replace: isNew });
    } catch (err) {
      setError(err.code === '23505' ? 'Another foundry already uses this slug.' : err);
    } finally { setBusy(false); }
  };

  const del = async () => {
    if (!(await confirm({ title: `Delete ${form.name}?`, body: 'It will disappear from the catalogue, from Hot selections and from every user folder that contains it. This cannot be undone.', confirmLabel: 'Delete foundry' }))) return;
    const { error: err } = await supabase.from('foundries').delete().eq('id', id);
    if (err) return setError(err);
    toast('Foundry deleted'); navigate('/admin');
  };

  const toggleCat = (cid) => setPicked((s) => { const n = new Set(s); n.has(cid) ? n.delete(cid) : n.add(cid); return n; });

  return (
    <div style={{ maxWidth: 860 }}>
      <PageHead crumbs={[{ label: 'Admin', to: '/admin' }, { label: isNew ? 'New foundry' : form.name || 'Edit' }]}
        meta={meta && <><span>Added {fmtDate(meta.created_at)}</span><span>Updated {fmtDate(meta.updated_at, true)}</span><Link to={`/foundries/${meta.slug}`} style={{ color: 'var(--black)' }}>View page →</Link></>} />
      <form onSubmit={save}>
        <ErrorNote error={error} />
        <div className="form-grid">
          <label className="field"><span>Name *</span><input className="input" value={form.name} onChange={set('name')} required /></label>
          <label className="field"><span>Slug (URL)</span><input className="input" value={form.slug} onChange={(e) => { setSlugTouched(true); set('slug')(e); }} /><div className="hint">/foundries/{slugify(form.slug || form.name) || '…'}</div></label>
          <label className="field full"><span>Official website *</span><input className="input" inputMode="url" value={form.website_url} onChange={set('website_url')} placeholder="https://" required /></label>
          <label className="field full"><span>Short description</span><input className="input" value={form.short_description} onChange={set('short_description')} maxLength={200} /><div className="hint">One line, shown in Hot Foundries and previews.</div></label>
          <label className="field full"><span>Full description</span><textarea className="textarea" value={form.description} onChange={set('description')} /></label>
          <label className="field full"><span>About the studio</span><textarea className="textarea" style={{ minHeight: 80 }} value={form.about} onChange={set('about')} placeholder="Founders, history, notable work…" /></label>
          <label className="field"><span>City</span><input className="input" value={form.city} onChange={set('city')} /></label>
          <label className="field"><span>Country</span><input className="input" value={form.country} onChange={set('country')} /></label>
          <label className="field full"><span>Typefaces</span><input className="input" value={form.typefaces} onChange={set('typefaces')} placeholder="Comma separated" /></label>
          <label className="field full"><span>Tags</span><input className="input" value={form.tags} onChange={set('tags')} placeholder="Comma separated, e.g. swiss, variable, editorial" /></label>
          <div className="field full"><span>Image or logo</span>
            {form.image_url && <img className="preview-img" src={form.image_url} alt="" />}
            <div className="row">
              <input type="file" accept="image/*" onChange={onImage} disabled={busy} />
              {form.image_url && <button type="button" className="linkbtn" onClick={() => setForm((f) => ({ ...f, image_url: '' }))}>Remove image</button>}
            </div>
          </div>
          {['style', 'category'].map((k) => (
            <div key={k} className="field full"><span>{k === 'style' ? 'Styles' : 'Categories'}</span>
              <div className="chips">
                {cats.filter((c) => c.kind === k).map((c) => (
                  <button type="button" key={c.id} className={`chip${picked.has(c.id) ? ' on' : ''}`} onClick={() => toggleCat(c.id)}>{c.name}</button>
                ))}
              </div>
            </div>
          ))}
          <div className="field full">
            <label className="check"><input type="checkbox" checked={form.is_published} onChange={set('is_published')} /> Published (visible to everyone)</label>
            <label className="check"><input type="checkbox" checked={form.needs_review} onChange={set('needs_review')} /> Needs review (profile incomplete)</label>
          </div>
        </div>
        <div className="row">
          <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : isNew ? 'Add to catalogue' : 'Save changes'}</button>
          <Link to="/admin" className="btn">Cancel</Link>
          <span className="spacer" />
          {!isNew && <button type="button" className="btn ghost danger" onClick={del}>Delete foundry</button>}
        </div>
      </form>
    </div>
  );
}
