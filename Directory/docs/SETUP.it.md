# Directory — guida all'installazione (IT)

Archivio collaborativo di type foundries: catalogo centrale gestito dall'amministratore, account personali, folder (raccolte) illimitati, foundries salvate, Hot Foundries programmate ogni 24 ore, pannello Admin e PWA installabile su iPhone.

**Stack:** React + Vite (PWA) · Supabase (Postgres, Auth, Storage, Realtime, Row Level Security) · hosting statico (Vercel o Netlify).

---

## Messa online in 5 passi (circa 20 minuti)

### 1. Crea il progetto Supabase
1. Vai su <https://supabase.com> → **New project** (il piano gratuito va bene per iniziare).
2. Apri **SQL Editor** → **New query**, incolla tutto `supabase/migrations/0001_schema.sql` → **Run**.
3. Nuova query: incolla `supabase/migrations/0002_seed.sql` → **Run**. Il catalogo ora contiene 207 foundries e una prima selezione Hot.
4. Nuova query: incolla `supabase/migrations/0003_settings.sql` → **Run** (foto profilo, preferenze, font importati).

Lo schema crea tabelle, regole di sicurezza (RLS), funzioni di ricerca, bucket immagini e abilita il Realtime su catalogo e Hot.

### 2. Configura l'autenticazione
In **Authentication → Sign In / Providers → Email**:
- **Confirm email**: attivo (verifica email obbligatoria).
- Lunghezza minima password: 8.

In **Authentication → URL Configuration** (dopo il passo 4, quando conosci il dominio):
- **Site URL**: `https://tuo-dominio.vercel.app`
- **Redirect URLs**: `https://tuo-dominio.vercel.app/**`

> Le email di Supabase (verifica, recupero password) hanno un limite orario basso sul piano gratuito. Per un uso reale collega un SMTP in **Authentication → Emails → SMTP Settings** (es. Resend, Postmark).

### 3. Crea l'account amministratore
La password **non** è nel codice: la scegli tu adesso. Da **Project Settings → API** copia `Project URL` e `service_role` key (segreta, non va mai nel frontend), poi in locale:

```bash
npm install
SUPABASE_URL=https://xxxx.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=eyJ... \
ADMIN_PASSWORD='una-password-lunga-e-segreta' \
npm run create-admin
```

Crea `giakocellotto@gmail.com` → **@giakocellotto** con ruolo admin ed email già verificata. Rilanciato, reimposta la password.
In alternativa puoi semplicemente registrarti dal sito con quell'email: il database assegna in automatico username e ruolo admin. Lo username `giakocellotto` è riservato e nessun altro può prenderlo.

### Carattere tipografico: ABC Areal Medium
Tutta l'app usa **ABC Areal Medium** (Dinamo), in un'unica variante: testi, titoli, pulsanti, campi, Admin. Il font è incluso nel sito (`public/fonts/ABCAreal-Medium.woff2`), quindi è identico su ogni dispositivo. Il browser non simula grassetti o corsivi.
Il nome dell'app è **Directory**, scritto solo come testo, senza pittogramma. Icona e 10 splash screen per iPhone mostrano la parola "Directory" in ABC Areal; la favicon del browser, troppo piccola per la parola intera, usa l'iniziale "D". Per rigenerarli dopo una modifica: `npm run icons` (usa `assets/fonts/ABCAreal-Medium.ttf` e si rifiuta di usare qualsiasi altro font).

> Pubblicare il font su un sito richiede una licenza **web** di Dinamo per ABC Areal; una licenza solo desktop non basta.

### 4. Pubblica il sito (Vercel)
1. Carica questa cartella su un repository GitHub.
2. Su <https://vercel.com> → **Add New Project** → importa il repository (Vite viene riconosciuto in automatico).
3. In **Environment Variables** aggiungi (da Supabase → Project Settings → API):
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = chiave `anon` `public`
4. **Deploy**. Poi torna al passo 2 e inserisci il dominio negli URL di Supabase.

Netlify funziona allo stesso modo (build `npm run build`, cartella `dist`; il file `public/_redirects` è già pronto).

### 5. Installa l'app su iPhone
Apri il sito in **Safari** → **Condividi** → **Aggiungi alla schermata Home**. Si apre a tutto schermo, con icona, splash screen, rispetto delle aree sicure (notch e home indicator) e sessione persistente.

---

## Sviluppo locale
```bash
cp .env.example .env.local   # inserisci URL e anon key
npm install
npm run dev                  # http://localhost:5173
```
Aggiungi `http://localhost:5173/**` ai Redirect URLs di Supabase.

## Come funziona

| Area | Dove | Note |
|---|---|---|
| Explore | `/` | intro, ricerca, Hot, ultime aggiunte, blocchi pubblici |
| All Foundries | `/foundries` | griglia o lista, filtri stile/categoria/paese/data, ordinamento A–Z/recenti/più salvate |
| Dettaglio | `/foundries/:slug` | sito ufficiale con freccia → (nuova scheda), Save, Connect → (aggiungi a blocco), blocchi pubblici collegati |
| Hot Foundries | `/hot` | selezione dell'editor, data di aggiornamento, prossima uscita |
| Search | `/search` | risultati mentre digiti su nome, città, paese, descrizione, tag, typeface, categorie + blocchi pubblici |
| My Folders | `/folders`, `/folders/:id` | folder illimitati, privati o pubblici; contengono foundry, link, testi, note, immagini e altri folder (sottocartelle); riordino, modifica, eliminazione con conferma. I vecchi link `/blocks/…` reindirizzano |
| Saved | `/saved` | foundries salvate (private) |
| Settings | in fondo a Explore e su `/settings` | tema chiaro/scuro/sistema, importa un font per l'interfaccia (.ttf/.otf/.woff/.woff2), dimensione griglia; foto profilo, nome, username, bio, sito; email, password, logout. Le preferenze si sincronizzano con l'account su tutti i dispositivi (senza account restano nel browser) |
| Profilo | `/u/:username` | foto, nome, bio, sito, blocchi pubblici |
| Admin | `/admin` | catalogo (aggiungi/modifica/elimina, immagini, categorie, pubblicato/da rivedere), Hot, categorie e stili, utenti, backup JSON |

**Sincronizzazione globale.** Esiste un solo catalogo. Le modifiche dell'admin vengono inviate in tempo reale (Supabase Realtime) a chi ha l'app aperta e sono visibili a tutti al caricamento successivo.

**Hot Foundries ogni 24 ore.** In Admin → Hot Foundries programmi la selezione successiva (di default domani alle 00:00). Diventa visibile da sola all'orario stabilito, senza cron job: è *live* la selezione più recente il cui orario è passato, e le app aperte si aggiornano esattamente in quel momento. Se non programmi nulla, resta online la precedente. Puoi modificare la selezione live, riordinarla, pubblicarla subito o riusarne una dall'archivio.

**Sicurezza.** Regole a livello di database (RLS): solo l'admin scrive nel catalogo e nelle Hot; i blocchi privati e le foundries salvate sono leggibili solo dal proprietario (nemmeno l'admin li vede); un utente non può darsi il ruolo admin; le email sono visibili solo all'admin. Le password sono gestite da Supabase Auth (hash bcrypt).

**Backup.** Admin → Backup scarica il catalogo in JSON. I backup completi del database sono in Supabase → Database → Backups (giornalieri sui piani a pagamento).

## Contenuti iniziali
Il seed contiene tutte le **207 URL uniche** della lista fornita (i duplicati sono stati uniti, l'URL malformato `pilstype.com/https://…` è stato corretto).
- **62 foundries** hanno descrizione, luogo, categorie e, dove noti, i caratteri principali. Sono stati inseriti solo dati di cui c'era certezza; dove la città non era sicura è indicato solo il paese o nulla.
- **145 foundries** hanno nome e sito ufficiale e sono marcate **"To review"** in Admin, così puoi completarle senza che compaiano informazioni inventate. Nel sito mostrano un messaggio neutro e il link al sito ufficiale.
- Alcune voci della lista non sono foundries ma risorse o distributori (MyFonts, Type Network, Future Fonts, Luc Devroye, Typecache, typefoundry.directory) e sono classificate come tali.

Per rigenerare il seed: modifica `scripts/seed_data.py` → `npm run seed:build`.

## Struttura
```
supabase/migrations/   schema + seed SQL
scripts/               seed generator, admin creation, ABC Areal icon/splash generator (make-icons.mjs)
public/                icons, iOS splash screens, favicon
src/lib/               Supabase client, auth, data hooks, UI primitives
src/components/        header, tab bar, tiles, connect modal, catalogue browser
src/pages/             Explore, Catalog (All/Search/Hot), FoundryDetail, Blocks, BlockDetail, Auth, Profile
src/pages/admin/       Admin dashboard, foundry editor, Hot scheduler
```
