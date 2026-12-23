# Maverick Ops

Mobile-first construction operations for Maverick Design & Construction. Crews sign in, pick a job, and work the calendar, documents, and contacts from a phone or a desk.

## Stack

- Next.js App Router, TypeScript, Tailwind
- PostgreSQL with Prisma
- HTTP-only session cookies, bcrypt password hashes
- Vercel Blob for production uploads, local filesystem fallback when `BLOB_READ_WRITE_TOKEN` is unset
- PWA manifest and home-screen icons
- Capacitor config for iOS and Android wrappers around the deployed web app

## Local development

You need Node 22+, npm, and PostgreSQL.

### 1. Start Postgres

Docker:

```bash
docker compose up -d postgres
```

Or use a local Postgres install and create the database:

```sql
CREATE USER maverick WITH PASSWORD 'maverick' CREATEDB;
CREATE DATABASE maverick OWNER maverick;
```

### 2. Configure environment

```bash
cp .env.example .env
```

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before the first boot. The seed creates that admin, the three Smith jobs, document folders, trade contacts, and sample calendar events.

### 3. Install, migrate, seed, run

```bash
npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

The app listens on [http://127.0.0.1:4631](http://127.0.0.1:4631).

If you skip the seed command, the first server boot still creates the admin and starter data when the user table is empty.

### Local uploads

When `BLOB_READ_WRITE_TOKEN` is empty, files are stored under `.data/uploads` and served through authenticated `/api/files/...` routes. That path is for development only.

## Production storage on Vercel

1. In the Vercel project, create a Blob store.
2. Connect the store and add a read-write token.
3. Set `BLOB_READ_WRITE_TOKEN` in Production and Preview.
4. Redeploy.

Uploads then go to Vercel Blob as private objects. The app still streams them through authenticated API routes, so job permissions stay on the server. Server uploads on Vercel are limited by the Function request body size (about 4.5 MB unless you raise it). Keep field photos compressed, or add client-side Blob uploads later for larger plan sets.

## Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection string |
| `SESSION_SECRET` | No | Session token hashing. If unset in production, the app generates a secret once, stores it in Postgres, and reuses it. |
| `ADMIN_EMAIL` | First boot | Seed admin email. Required; there is no built-in default account. |
| `ADMIN_PASSWORD` | First boot | Seed admin password. Required; production fails seed if it is missing. |
| `BLOB_READ_WRITE_TOKEN` | Production | Vercel Blob read-write token |
| `NEXT_PUBLIC_APP_URL` | Capacitor | Deployed app URL |

## GitHub

```bash
git clone <your-repo-url>
cd <repo>
cp .env.example .env
```

Push the default branch, then connect the repository in Vercel.

## Deploy on Vercel

1. Import the GitHub repo.
2. Add the environment variables above. Use a hosted Postgres URL, such as Vercel Postgres, Neon, or Supabase.
3. Set the build command to `prisma generate && prisma migrate deploy && next build` if you want migrations to run during deploy. The default `npm run build` generates the client and builds Next.js; run `prisma migrate deploy` against production before the first traffic.
4. After the first deploy, confirm the admin can sign in. Change `ADMIN_PASSWORD` after first login by using Admin → Reset password, then rotate the env value.

`package.json` already runs `prisma generate` on install and build.

## Add to iPhone or Android home screen

1. Open the deployed HTTPS URL in Safari or Chrome.
2. iPhone: Share → Add to Home Screen.
3. Android: menu → Install app / Add to Home screen.

The manifest, Apple touch icon, and safe-area insets are already in the app. Bottom tabs stay above the home indicator.

## Capacitor: iOS App Store and Google Play

The native apps wrap the live web app so auth cookies, uploads, and the database stay on the server.

```bash
npm install
npx cap add ios
npx cap add android
```

Set the deployed URL, then sync:

```bash
export CAPACITOR_SERVER_URL="https://your-app.vercel.app"
npx cap sync
```

`capacitor.config.ts` reads `CAPACITOR_SERVER_URL` or `NEXT_PUBLIC_APP_URL`.

### iOS

1. `npx cap open ios`
2. In Xcode, set the team, bundle id `com.maverickdesign.ops`, and signing.
3. Add camera and photo library usage strings if you keep the document camera upload.
4. Archive and upload to App Store Connect.

### Android

1. `npx cap open android`
2. Set application id `com.maverickdesign.ops`.
3. Generate a signed release bundle.
4. Upload to Google Play Console.

Keep API routes on the Next.js server. The Capacitor WebView should load the HTTPS origin, not a static export, because sessions and Prisma run on the server.

## Roles

- **Admin**: every job, user management, audit log
- **Manager**: every job, Universal View, create/edit/archive jobs
- **Field / Team**: assigned jobs only

There is no public self-registration.
