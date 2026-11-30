import { Link, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { Loading, Empty } from '../lib/ui.jsx';
import { useQuery, must } from '../lib/data.js';
import { PageHead } from '../components/Chrome.jsx';
import { BlockCard } from '../components/Tiles.jsx';
import { Avatar } from '../components/SettingsPanels.jsx';
import { domain, fmtDate, plural } from '../lib/format.js';

export function Profile() {
  const { username } = useParams();
  const { user, isAdmin } = useAuth();
  const q = useQuery(async () => {
    const p = must(await supabase.from('profiles').select('id, username, display_name, bio, website, created_at, role, avatar_url').eq('username', username.toLowerCase()).maybeSingle());
    if (!p) return null;
    const blocks = must(await supabase.from('blocks')
      .select('id, title, visibility, updated_at, user_id, block_items!block_items_block_id_fkey(count)')
      .eq('user_id', p.id).order('updated_at', { ascending: false }));
    return { p, blocks: blocks.map((b) => ({ ...b, count: b.block_items?.[0]?.count ?? 0 })) };
  }, [username]);

  if (q.loading && !q.data) return <Loading />;
  if (!q.data) return <Empty title="User not found">There is no one called @{username} here.</Empty>;
  const { p, blocks } = q.data;
  const mine = user?.id === p.id;

  return (
    <>
      <div className="profile-head" style={{ marginTop: 8 }}>
      <Avatar profile={p} size="lg" />
      <div style={{ minWidth: 0, flex: 1 }}>
      <PageHead crumbs={[{ label: p.display_name || p.username }]}
        meta={<>
          <span>@{p.username}</span>
          <span>Joined {fmtDate(p.created_at)}</span>
          <span>{plural(blocks.length, mine ? 'folder' : 'public folder')}</span>
          {p.role === 'admin' && <span>Editor</span>}
          {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--black)' }}>{domain(p.website)} ↗</a>}
        </>}
        desc={p.bio}
        actions={mine && <>
          <Link to="/folders" className="btn">My Folders</Link>
          <Link to="/saved" className="btn">Saved</Link>
          <Link to="/settings" className="btn">Edit profile</Link>
          {isAdmin && <Link to="/admin" className="btn primary">Admin</Link>}
        </>} />
      </div>
      </div>
      <div className="tabs"><span className="active" style={{ padding: '10px 0', borderBottom: '1px solid var(--black)', fontSize: 14 }}>Folders</span></div>
      {blocks.length ? <div className="grid">{blocks.map((b) => <BlockCard key={b.id} b={b} showOwner={false} />)}</div> :
        <Empty title={mine ? 'No folders yet' : 'No public folders'} action={mine && <Link to="/folders" className="btn">Create a folder</Link>}>
          {mine ? 'Your collections will appear here.' : `@${p.username} hasn’t shared any folders yet.`}
        </Empty>}
    </>
  );
}
