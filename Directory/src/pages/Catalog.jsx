import { PageHead } from '../components/Chrome.jsx';
import FoundryBrowser from '../components/FoundryBrowser.jsx';
import { useHot } from '../lib/data.js';
import { FoundryGrid, SkeletonGrid } from '../components/Tiles.jsx';
import { Empty } from '../lib/ui.jsx';
import { fmtDate } from '../lib/format.js';

export function AllFoundries() {
  return (
    <>
      <PageHead crumbs={[{ label: 'Directory', to: '/' }, { label: 'All Foundries' }]}
        desc="The full catalogue, curated by the editor. Every studio is a tile you can open, save and add to your folders." />
      <FoundryBrowser />
    </>
  );
}

export function SearchPage() {
  return (
    <div className="search-page">
      <PageHead crumbs={[{ label: 'Directory', to: '/' }, { label: 'Search' }]} />
      <FoundryBrowser withQuery />
    </div>
  );
}

export function Hot() {
  const hot = useHot();
  const sel = hot.data?.selection;
  return (
    <>
      <PageHead crumbs={[{ label: 'Directory', to: '/' }, { label: 'Hot Foundries' }]}
        meta={sel && <>
          <span>Updated {fmtDate(sel.publish_at, true)}</span>
          {hot.data.items.length > 0 && <span>{hot.data.items.length} foundries</span>}
          {hot.data.next && <span>Next selection {fmtDate(hot.data.next, true)}</span>}
        </>}
        desc={sel?.note || 'A daily selection of foundries worth your attention, chosen by the editor and refreshed every 24 hours.'} />
      {hot.loading && !hot.data ? <SkeletonGrid /> :
        hot.data?.items.length ? <FoundryGrid items={hot.data.items} numbered desc /> :
        <Empty title="No selection yet">The first Hot selection will appear here as soon as it is published.</Empty>}
    </>
  );
}
