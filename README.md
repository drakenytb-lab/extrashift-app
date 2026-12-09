# Extra Shift

Extra Shift matches people in the Netherlands with extra shift work. Companies hire and pay workers directly. Extra Shift charges companies a platform fee and is not the employer and not an uitzendbureau.

This is a local Expo prototype. There is no backend. Accounts, shifts, applications and payouts live in AsyncStorage on the device.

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

## Sign in (prototype)

No email is sent and no password is stored. The on-screen code is `000000`.

Workers can sign up with any email. These demo addresses are built in:

- `ana@demo.extrashift.app` — new worker. Name, phone, ID/BSN, IBAN and skills are asked on the first application.
- `marc@demo.extrashift.app` — returning worker with a completed profile.

Company access uses the sample emails shown on the client login screen (for example `planning@postnl.demo`).

Support phone, WhatsApp and email in `src/config/brand.ts` are placeholders. Replace them before any real launch.

## Languages

English, Dutch, Romanian, Hungarian and Polish.

## iOS sideload

Pushing `main` runs `.github/workflows/build-ios-ipa.yml` and uploads `Extra Shift-unsigned.ipa`. See `SIDELOADLY_GUIDE.md`.
