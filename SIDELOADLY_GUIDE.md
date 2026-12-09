# ExtraShift — unsigned iOS build for Sideloadly

GitHub Actions builds an unsigned `ExtraShift-unsigned.ipa` on a macOS runner. You install that file on an iPhone with Sideloadly. The app id is `nl.extrashift.app`.

## 1. Push the project

The workflow file is `.github/workflows/build-ios-ipa.yml`. It runs on every push to `main`, and you can also start it with **Run workflow**.

A private GitHub repo includes a monthly Actions allowance. macOS minutes are billed at a higher rate than Linux minutes.

## 2. Download the IPA

1. Open the **Actions** tab.
2. Open **Build ExtraShift iOS IPA (Sideloadly)**.
3. When the run is green, download the artifact **`ExtraShift-unsigned-ipa`**.
4. Unzip it. The file inside is **`ExtraShift-unsigned.ipa`**.

## 3. Install with Sideloadly

1. Install [Sideloadly](https://sideloadly.io/) on a computer that can see the iPhone.
2. Plug in the iPhone and trust the computer.
3. Drag `ExtraShift-unsigned.ipa` into Sideloadly.
4. Sign in with an Apple ID. A free Apple ID is enough because this build has no paid entitlements.
5. Start the install and, if iOS asks, trust the developer certificate in Settings.

The home-screen name is **ExtraShift**.

## 4. What to try

- Welcome screen in all 5 languages.
- Worker sign-up with email only, then the prototype code `000000`.
- First application, which asks for name, phone, ID/BSN, IBAN and skills.
- Shift filters, checkout and star ratings both ways.
- Company login with a sample email from the client screen, then post a shift and approve hours.

Support links in the app are placeholders in `src/config/brand.ts`.
