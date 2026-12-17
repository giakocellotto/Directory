import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useRealtime, useHot, fetchLatest, fetchPublicBlocks } from '../lib/data.js';
import { FoundryGrid, BlockCard, SkeletonGrid } from '../components/Tiles.jsx';
import { Empty } from '../lib/ui.jsx';
import { fmtDate } from '../lib/format.js';
import { supabase } from '../lib/supabase.js';
import { AppearanceSettings, ProfileSettings } from '../components/SettingsPanels.jsx';

export default function Explore() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const latest = useQuery(() => fetchLatest(12), []);
  const total = useQuery(async () => (await supabase.from('foundries').select('id', { count: 'exact', head: true })).count, []);
  const hot = useHot();
  const blocks = useQuery(() => fetchPublicBlocks(8), []);
  useRealtime(['foundries'], () => { latest.refetch(); total.refetch(); });

  return (
    <>
      <div className="intro">
        <h1>Directory</h1>
        <p>
          An independent, continuously updated archive of type foundries from around the world.
          Explore the catalogue, save the studios you love and collect them into your own folders.
        </p>
        <form className="intro-search" onSubmit={(e) => { e.preventDefault(); navigate(`/search?q=${encodeURIComponent(q.trim())}`); }} role="search">
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the directory" aria-label="Search the directory" enterKeyHint="search" />
          <button className="btn">Search</button>
        </form>
        <div className="row small" style={{ marginTop: 8, gap: 8 }}>
          <Link to="/foundries" className="btn">All Foundries{total.data != null ? ` · ${total.data}` : ''} →</Link>
          <Link to="/hot" className="btn ghost">Hot Foundries</Link>
        </div>
      </div>

      <section className="section">
        <div className="section-head">
          <h2>Hot Foundries</h2>
          {hot.data?.selection && <span className="muted small">Updated {fmtDate(hot.data.selection.publish_at)}</span>}
          <Link to="/hot">View all →</Link>
        </div>
        {hot.loading && !hot.data ? <SkeletonGrid n={4} /> :
          hot.data?.items.length ? <FoundryGrid items={hot.data.items.slice(0, 8)} numbered /> :
          <Empty title="No selection yet">The editor hasn’t published a Hot selection yet.</Empty>}
      </section>

      <section className="section">
        <div className="section-head"><h2>Latest additions</h2><Link to="/foundries?sort=newest">See more →</Link></div>
        {latest.loading && !latest.data ? <SkeletonGrid n={6} /> : <FoundryGrid items={latest.data || []} />}
      </section>

      <section className="section">
        <div className="section-head"><h2>Folders by the community</h2><span className="muted small">public collections</span></div>
        {blocks.loading && !blocks.data ? <SkeletonGrid n={4} /> :
          blocks.data?.length ? <div className="grid">{blocks.data.map((b) => <BlockCard key={b.id} b={b} />)}</div> :
          <Empty title="No public folders yet" action={<Link className="btn" to="/folders">Start a folder</Link>}>
            Folders are collections of foundries, links and notes. Make one public and it will appear here.
          </Empty>}
      </section>

      <section className="section" id="settings">
        <div className="section-head"><h2>Settings</h2><Link to="/settings">All settings →</Link></div>
        <h3 className="small muted" style={{ margin: '4px 0 2px' }}>Appearance</h3>
        <AppearanceSettings />
        <h3 className="small muted" style={{ margin: '36px 0 2px' }}>Profile</h3>
        <ProfileSettings />
      </section>
    </>
  );
}
