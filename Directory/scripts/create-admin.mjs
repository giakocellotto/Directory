// Creates (or resets) the admin account @giakocellotto with a password you choose at deploy time.
// The password is read from the environment and is never stored in the code.
//
//   SUPABASE_URL=https://xxxx.supabase.co \
//   SUPABASE_SERVICE_ROLE_KEY=eyJ... \
//   ADMIN_PASSWORD='a-long-secret-password' \
//   npm run create-admin
import { createClient } from '@supabase/supabase-js';

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_PASSWORD } = process.env;
const EMAIL = process.env.ADMIN_EMAIL || 'giakocellotto@gmail.com';

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !ADMIN_PASSWORD) {
  console.error('Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or ADMIN_PASSWORD.');
  process.exit(1);
}
if (ADMIN_PASSWORD.length < 12) { console.error('Use an admin password of at least 12 characters.'); process.exit(1); }

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const { data: list, error: listErr } = await sb.auth.admin.listUsers({ perPage: 1000 });
if (listErr) throw listErr;
const existing = list.users.find((u) => u.email?.toLowerCase() === EMAIL.toLowerCase());

if (existing) {
  const { error } = await sb.auth.admin.updateUserById(existing.id, { password: ADMIN_PASSWORD, email_confirm: true });
  if (error) throw error;
  await sb.from('profiles').update({ role: 'admin' }).eq('id', existing.id);
  console.log(`Admin ${EMAIL} already existed: password updated, role confirmed.`);
} else {
  const { data, error } = await sb.auth.admin.createUser({
    email: EMAIL, password: ADMIN_PASSWORD, email_confirm: true, user_metadata: { username: 'giakocellotto' }
  });
  if (error) throw error;
  console.log(`Admin created: ${data.user.email} → @giakocellotto`);
}
