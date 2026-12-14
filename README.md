# Extra Shift

Extra Shift matches people in the Netherlands with extra shift work. Companies hire and pay workers directly. Extra Shift is not the employer and not a staffing agency (uitzendbureau). Workers never pay.

Employers subscribe for about €49–€99 per month (first month free). Large firms pay €25 per completed placement, and only the firm pays that. A no-show is €0.

## Run

```bash
npm install
npx expo start
```

Typecheck and the static checks used by the iOS workflow:

```bash
npm run typecheck
npm run verify
```

Web (the Expo app is served under `/app` because `experiments.baseUrl` is `/app`):

```bash
npx expo start --web
```

## Demo mode and Supabase

The public project URL and anon key in `src/config/supabasePublic.ts` are used when `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are missing, so the website talks to Supabase without GitHub Actions secrets. Set the env vars to point a build at a different project. The anon key is public. Never commit the service-role key.

A separate local-only mode remains only if both Supabase values are blank. That is not the public preview.

## Pre-launch preview

`src/config/preLaunch.ts` keeps the public app in preview until a recognised payroll or agency partner is signed. The flag defaults to on, including the GitHub Actions web export, because that workflow does not set `EXPO_PUBLIC_PRE_LAUNCH`.

While it is on:

- every screen shows a preview notice (English, Dutch, Romanian, Hungarian, Polish)
- worker and company sign-up does not create a Supabase user, and shift or application writes are skipped
- sample company emails still open the local preview, so the app can be shown to employers
- the welcome pay line is an example ("paid quickly after approved hours (demo)")

Turn it off at launch by setting `EXPO_PUBLIC_PRE_LAUNCH=0` for the web export, or by changing the default in `src/config/preLaunch.ts`, then redeploying. Pushing `main` runs `.github/workflows/deploy-web.yml`, which publishes the site.

### Create the Supabase project

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/migrations/20261210120000_init.sql`, then `supabase/migrations/20261210170000_grants.sql`. The second file grants the `authenticated` role access to the tables. Without it the API returns `permission denied for table`.
3. Open **Authentication → Providers → Email** and enable Email.
4. For the first test, turn **Confirm email** off so sign-up returns a session immediately. Turn it back on before a real launch. The app tells the user to check their email when confirmation is required.
5. In **Project Settings → API**, copy the project URL and the `anon` `public` key. Never put the `service_role` key in the app or in GitHub.

### Where to put the keys

Local and EAS:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

Put those in `.env` at the repo root for `npx expo start` and `npx expo export`.

GitHub Actions (the website workflow `.github/workflows/deploy-web.yml` reads them while exporting the web build):

1. Repo **Settings → Secrets and variables → Actions**.
2. Add `EXPO_PUBLIC_SUPABASE_URL`.
3. Add `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

If the secrets are empty, the app cannot reach Supabase. The public site still stays in the pre-launch preview until `EXPO_PUBLIC_PRE_LAUNCH` is set to `0`.

Row-level security:

- A signed-in user can read shifts and company names.
- An employer can insert and update only their own company and shifts.
- A database trigger rejects a lower hourly pay. Live shifts can go up, never down.
- A worker can create their own applications. An employer can update applications on their shifts.
- Workers only manage their own profile row.

The statutory minimum hourly wage for age 21+ lives in `src/config/wage.ts` (`DUTCH_STATUTORY_MINIMUM_HOURLY_WAGE`, €14.99 as of 1 July 2026). Check it at least once a year. The net-per-hour figure is an estimate (`ESTIMATED_WITHHOLDING_RATE`) and is labelled as such.

## Website

The marketing site lives in `landing/` (root of the published site, custom domain `extrashift.nl`, `landing/CNAME` must stay). The Expo web export is copied to `/app`.

```bash
npx expo export --platform web
node scripts/assemble-site.mjs
```

Publish `site/` to the `gh-pages` branch. Pushing `main` runs `.github/workflows/deploy-web.yml`, which keeps the CNAME.

## Sign in (demo mode)

Demo mode stores a password on the device. No email is sent. Built-in sample addresses still accept the on-screen prototype code `000000` when the password field is left empty.

While the pre-launch preview is on, sign-up is closed. Log in still opens the local preview. These demo addresses are built in:

- `ana@demo.extrashift.app` — new worker. Name, phone, ID/BSN, IBAN and skills are asked on the first application.
- `marc@demo.extrashift.app` — returning worker with a completed profile.

Company access for the old sample inboxes is listed in `src/data/testAccounts.ts` (for example `planning@postnl.demo`). New companies sign up with email, password, name and city. Those sample names are test data inside the app, not partners on the website.

Support phone, WhatsApp and email in `src/config/brand.ts` are placeholders. Replace them before any real launch.

## Languages

English, Dutch, Romanian, Hungarian and Polish. The worker app starts in Dutch when the device language is `nl`, otherwise English. The choice is remembered. The employer entry (`/app/?portal=employer`) opens in Dutch unless the business page passes `lang=en`.

## iOS sideload

Pushing `main` runs `.github/workflows/build-ios-ipa.yml` and uploads `Extra Shift-unsigned.ipa`. See `SIDELOADLY_GUIDE.md`.
