import { Link, useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useQuery, useRealtime, must, attachOwners } from '../lib/data.js';
import { useSaved } from '../lib/saved.jsx';
import { useAuth } from '../lib/auth.jsx';
import { Loading, Empty } from '../lib/ui.jsx';
import { PageHead } from '../components/Chrome.jsx';
import { ago, domain, fmtDate, place } from '../lib/format.js';
import { Avatar } from '../components/SettingsPanels.jsx';

export default function FoundryDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { isSaved, toggle, connect } = useSaved();

  const q = useQuery(async () => {
    const f = must(await supabase.from('foundries')
      .select('*, foundry_categories(categories(id, name, slug, kind))').eq('slug', slug).maybeSingle());
    if (!f) return null;
    const conns = must(await supabase.from('block_items')
      .select('blocks!block_items_block_id_fkey(id, title, visibility, user_id, updated_at)').eq('foundry_id', f.id).limit(40));
    const blocks = [...new Map(conns.map((c) => c.blocks).filter(Boolean).map((b) => [b.id, b])).values()];
    return { f, blocks: await attachOwners(blocks) };
  }, [slug]);
  useRealtime(['foundries'], q.refetch);

  if (q.loading && !q.data) return <Loading />;
  if (!q.data) {
    return <Empty title="Foundry not found" action={<Link className="btn" to="/foundries">Back to All Foundries</Link>}>
      It may have been removed from the catalogue.
    </Empty>;
  }
  const { f, blocks } = q.data;
  const cats = (f.foundry_categories || []).map((x) => x.categories).filter(Boolean);
  const styles = cats.filter((c) => c.kind === 'style');
  const categories = cats.filter((c) => c.kind === 'category');
  const saved = isSaved(f.id);

  return (
    <>
      <PageHead crumbs={[{ label: 'All Foundries', to: '/foundries' }, { label: f.name }]} />
      <div className="detail">
        <div className={`detail-stage${f.image_url ? ' has-image' : ''}`}>
          {f.image_url ? <img src={f.image_url} alt={f.name} /> : <div className="stage-name">{f.name}</div>}
        </div>

        <aside className="side">
          <h1>{f.name}</h1>
          <div className="s-added">Added {ago(f.created_at)}{f.updated_at && f.updated_at !== f.created_at ? ` · updated ${ago(f.updated_at)}` : ''}</div>

          <div>
            <a className="website" href={f.website_url} target="_blank" rel="noopener noreferrer">
              <span>{domain(f.website_url)}</span>
              <span className="arrow" aria-label="Open official website in a new tab">→</span>
            </a>
          </div>

          <div className="s-actions">
            <button className={`btn${saved ? ' on' : ''}`} onClick={() => toggle(f)} aria-pressed={saved}>{saved ? 'Saved' : 'Save'}</button>
            <button className="btn" onClick={() => connect(f)}>Connect →</button>
            {isAdmin && <button className="btn ghost" onClick={() => navigate(`/admin/foundries/${f.id}`)}>Edit</button>}
          </div>

          {(f.description || f.short_description) ? (
            <p className="s-desc">{f.description || f.short_description}</p>
          ) : (
            <p className="s-desc muted">A full profile for this foundry is being prepared. Visit the official website in the meantime.</p>
          )}
          {f.about && <p className="s-desc muted-dark">{f.about}</p>}

          <dl className="meta-table">
            {place(f) && <div><dt>Location</dt><dd>{place(f)}</dd></div>}
            {styles.length > 0 && <div><dt>Styles</dt><dd className="chips">{styles.map((c) => <Link key={c.id} className="chip" to={`/foundries?style=${c.slug}`}>{c.name}</Link>)}</dd></div>}
            {categories.length > 0 && <div><dt>Categories</dt><dd className="chips">{categories.map((c) => <Link key={c.id} className="chip" to={`/foundries?category=${c.slug}`}>{c.name}</Link>)}</dd></div>}
            {f.typefaces?.length > 0 && <div><dt>Typefaces</dt><dd>{f.typefaces.join(', ')}</dd></div>}
            {f.tags?.length > 0 && <div><dt>Tags</dt><dd className="chips">{f.tags.map((t) => <Link key={t} className="chip" to={`/search?q=${encodeURIComponent(t)}`}>{t}</Link>)}</dd></div>}
            <div><dt>Added</dt><dd>{fmtDate(f.created_at)}</dd></div>
            {f.save_count > 0 && <div><dt>Saved by</dt><dd>{f.save_count} {f.save_count === 1 ? 'person' : 'people'}</dd></div>}
          </dl>

          {blocks.length > 0 && (
            <div className="connections">
              <h3>Connected to</h3>
              {blocks.map((b) => (
                <Link key={b.id} to={`/folders/${b.id}`} className="conn-row">{b.owner && <Avatar profile={b.owner} size="sm" />}<span>{b.title}</span></Link>
              ))}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
