# Directory

**An independent, collaborative archive of type foundries.**
Browse a curated catalogue of studios from around the world, save the ones you love and collect them into your own folders. A minimal, editorial interface inspired by Are.na, built mobile-first and installable on iPhone as an app.

A project by **Archivio Unauthorized**.

---

## Features

- **Explore** — a living front page: latest additions, Hot Foundries, public folders from the community.
- **All Foundries** — the full catalogue as a grid or list, filterable by style, category, country and date added, sortable A–Z, by newest or by most saved.
- **Foundry pages** — description, location, styles, categories, notable typefaces, a direct link to the official website, and the public folders it appears in.
- **Search** — instant results across names, cities, countries, descriptions, tags, typefaces and categories, plus matching public folders.
- **Hot Foundries** — an editor's selection, refreshed every 24 hours. Selections are scheduled in advance and go live on their own; if nothing new is scheduled, the previous one stays online.
- **Folders** — unlimited personal collections, private or public. A folder can hold foundries, links, text, personal notes, images and other folders. Reorder, edit and delete freely.
- **Saved Foundries** — a private shortlist, one tap away.
- **Accounts** — sign up with email, password and a unique username; email verification, password recovery, profile photo, name, bio and website.
- **Settings** — light, dark or system theme; import any font file (.ttf, .otf, .woff, .woff2) to use it as the interface font; grid size. Preferences follow your account across devices.
- **Admin dashboard** — add, edit and remove foundries, upload logos, manage categories and styles, schedule Hot Foundries, see registered users, download a JSON backup of the catalogue.
- **iPhone app (PWA)** — add it to the Home Screen from Safari: full screen, custom icon, splash screens, safe-area aware layout and a frosted-glass tab bar.

## Design

White, black and greys only. One typeface, **ABC Areal Medium** (Dinamo), with tabular figures. Square tiles with soft corners, thin rules, generous white space, breadcrumb titles (`Directory / Hot Foundries`). Folders are drawn as outlined folders with the proportions of the macOS folder. Labels are optically centred on the cap height.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 18, React Router, Vite |
| PWA | vite-plugin-pwa (Workbox) |
| Backend | Supabase: PostgreSQL, Auth, Storage, Realtime |
| Security | Row Level Security on every table |
| Hosting | Any static host (Vercel and Netlify configs included) |

One shared catalogue is managed by the admin; every change reaches all users immediately. Each user's folders and saves are private by default, enforced in the database, not only in the interface.

## Getting started

### Requirements
- Node.js 18 or newer
- A Supabase project (the free plan is enough to start)

### 1. Database
In the Supabase **SQL Editor**, run these files in order:

```
supabase/migrations/0001_schema.sql     tables, security rules, functions, storage buckets
supabase/migrations/0002_seed.sql       initial catalogue (207 foundries) and first Hot selection
supabase/migrations/0003_settings.sql   profile photos, preferences, imported fonts
```

Then, in **Authentication → URL Configuration**, set the Site URL and Redirect URLs to your domain.

### 2. Environment
```bash
cp .env.example .env.local
```
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

### 3. Run
```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # production build in dist/
```

### 4. Admin account
The admin password is never stored in the code. Create the account at deploy time with the service-role key (keep it secret, never ship it to the browser):

```bash
SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… ADMIN_PASSWORD='a-long-password' npm run create-admin
```

The admin email and username are set in the `app_settings` table created by `0001_schema.sql`.

### 5. Deploy
Import the repository on Vercel (or Netlify), add the two `VITE_` environment variables and deploy. SPA routing is already configured in `vercel.json` and `public/_redirects`.

A step-by-step guide in Italian is in [`docs/SETUP.it.md`](docs/SETUP.it.md).

## Demo mode

```bash
npm run build:demo   # output in dist-demo/
```

Builds a self-contained version that runs entirely in the browser, with no backend: same interface, same rules, the real catalogue, data stored on the device. Useful for previews and testing on a phone. The regular build does not include it.

## Project structure

```
src/
  pages/          Explore, Catalog (All / Search / Hot), FoundryDetail,
                  Blocks (My Folders, Saved), BlockDetail (a folder),
                  Auth, Profile, Settings
  pages/admin/    Admin dashboard, foundry editor, Hot scheduler
  components/     header and tab bar, tiles, folder shape, catalogue browser,
                  "Connect →" dialog, settings panels
  lib/            Supabase client, auth, data hooks, preferences,
                  font metadata reader, demo client, UI primitives
  assets/fonts/   ABC Areal Medium (see Licensing)
supabase/         SQL migrations
scripts/          catalogue seed generator, admin creation, icon and splash generator
public/           app icons and iOS splash screens
docs/             setup guide (Italian)
```

In the code, folders are still called `blocks` (tables, components, routes), from the project's original naming; the interface and URLs say *folders*.

## Catalogue data

The initial catalogue lists 207 foundries, designers and resources. About 60 entries have full profiles, written only from verified information; the others carry their name and official website and are flagged **To review** in the admin, ready to be completed. Corrections and additions are welcome: get in touch.

## Licensing

- **Fonts**: ABC Areal is a commercial typeface by [Dinamo](https://abcdinamo.com). It is **not** covered by this repository and may not be reused or redistributed. Serving it on a website requires a web licence from Dinamo. If you fork this project, replace it with a font you are licensed to use.
- **Foundry names and trademarks** belong to their respective owners. Descriptions are original.
- **Code**: all rights reserved by Archivio Unauthorized unless a licence file is added.

## Contact

**Archivio Unauthorized**
Giacomo Cellotto, Head of Archive
[info@archivioun.xyz](mailto:info@archivioun.xyz) · Instagram [@archiviounauthorized](https://www.instagram.com/archiviounauthorized/)
