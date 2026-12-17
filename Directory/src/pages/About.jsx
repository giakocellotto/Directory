import { Link } from 'react-router-dom';
import { PageHead } from '../components/Chrome.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useQuery, fetchCatalogueCount } from '../lib/data.js';

export default function About() {
  const { isAdmin } = useAuth();
  const total = useQuery(fetchCatalogueCount, []);
  return (
    <>
      <PageHead crumbs={[{ label: 'Directory', to: '/' }, { label: 'About' }]}
        desc="An independent, continuously updated archive of type foundries from around the world. Explore the catalogue, save the studios you love and collect them into your own folders." />
      <div className="settings about">
        <div className="set-row"><div className="set-label">Archive</div><div>Archivio Unauthorized<br />Giacomo Cellotto, Head of Archive</div></div>
        <div className="set-row"><div className="set-label">Catalogue</div><div><Link to="/foundries">All Foundries{total.data != null ? ` · ${total.data}` : ''} →</Link><br /><Link to="/hot">Hot Foundries →</Link></div></div>
        <div className="set-row"><div className="set-label">Contact</div><div>
          <a href="mailto:info@archivioun.xyz">info@archivioun.xyz</a><br />
          <a href="https://www.instagram.com/archiviounauthorized/" target="_blank" rel="noopener noreferrer">@archiviounauthorized</a>
        </div></div>
        <div className="set-row"><div className="set-label">Typeface</div><div>ABC Areal, Dinamo</div></div>
        <div className="set-row"><div className="set-label">Account</div><div><Link to="/saved">Saved →</Link><br /><Link to="/settings">Settings →</Link>{isAdmin && <><br /><Link to="/admin">Admin →</Link></>}</div></div>
      </div>
    </>
  );
}
