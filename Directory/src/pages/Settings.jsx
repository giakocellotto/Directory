import { PageHead } from '../components/Chrome.jsx';
import { AppearanceSettings, ProfileSettings, AccountSettings } from '../components/SettingsPanels.jsx';
import { useAuth } from '../lib/auth.jsx';

export default function Settings() {
  const { user } = useAuth();
  return (
    <>
      <PageHead crumbs={[{ label: 'Directory', to: '/' }, { label: 'Settings' }]} />
      <section>
        <div className="section-head"><h2>Appearance</h2><span className="muted small">{user ? 'synced to your account' : 'saved in this browser'}</span></div>
        <AppearanceSettings showReset={!user} />
      </section>
      <section className="section">
        <div className="section-head"><h2>Profile</h2></div>
        <ProfileSettings />
      </section>
      {user && (
        <section className="section">
          <div className="section-head"><h2>Account</h2></div>
          <AccountSettings />
        </section>
      )}
    </>
  );
}
