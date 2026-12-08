# Nasirabad Water — Member App

Native Android app (React Native + Expo) for registered members of the Nasirabad
village water scheme. Members sign in with their **Member Code**, see what they owe
each month, send JazzCash / Easypaisa / bank transfer payment proof, and get
notifications when the committee approves or rejects it.

It talks to the **same Supabase project as the Admin Dashboard** and uses the
dashboard's existing payment verification (`payment_submissions`,
`submit_payment_proof`, `review_payment_submission`). Committee staff approve or
reject proofs on the dashboard's **Payment Verification** page.

## Screens

| Screen | What it does |
| --- | --- |
| Member login | Member Code + password (`NWP-M-0001`, `M-1` or just `1` all work) |
| Create password | Forced on first sign-in with the committee's temporary password |
| Home | Current month fee and status, outstanding total, total paid, unpaid months, connection details |
| Fees | Every month with fee, paid, balance, status, payment date and receipt number |
| Month details | Breakdown, rejection reason, receipts, proofs sent from the app (private screenshot viewer) |
| Pay monthly fee | Pick a billed month, method, transaction ID, camera/gallery screenshot, submit (full amount due) |
| Receipt | Committee receipt with share button |
| Alerts | Payment updates, fee reminders and announcements, with unread badge |
| Profile | Member and connection details, push status, change password, sign out |

Statuses: **Paid**, **Unpaid**, **Pending Verification**, **Partially Paid**, **Rejected**.

## Run it locally

```bash
npm install
cp .env.example .env.local   # fill in the live project, or leave empty for demo mode
npm start                    # Expo dev server on port 8741 (press "a" for Android)
npm run web                  # quick look in a browser
```

**Demo mode:** with no Supabase settings the app runs on built-in sample data.
Sign in with `NWP-M-0001` / `demo1234`. Nothing leaves the phone in demo mode.

Push notifications, the camera and secure storage need a real Android device
(an APK or a development build). Expo Go on SDK 53+ cannot receive push
notifications.

```bash
npm run lint
npm run doctor
```

## Connect to the live Supabase project

The app only ever uses the **publishable / anon key**. Never put the service-role
key in this repo, `.env.local` or EAS variables.

1. The backend pieces live in the Admin Dashboard repo (branch
   `cursor/member-app-v2-64ce`): migration `20251208_member_app_support.sql`, Edge
   Functions `member-sign-in`, `enable-member-login`, `send-push`, the
   `PUSH_WEBHOOK_SECRET` function secret and the Vault secrets `project_url` and
   `push_webhook_secret`. They are already applied to the live project.
2. Put the project URL and anon key in `.env.local`:

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   ```

3. In the Admin Dashboard open a member and press **Enable app login**. Give the
   member their Member Code and the temporary password shown once.

## Build the Android APK (EAS)

```bash
npx eas-cli@latest login
npx eas-cli@latest init                      # creates the Expo project and writes extra.eas.projectId
npm run build:apk                            # preview profile → installable .apk
```

The live project URL and anon key are set in `eas.json` for the preview and
production profiles. EAS prints a link and QR code; open it on the phone to download and install the APK
(allow "install unknown apps" for your browser).

### Push notifications on Android

Expo push on Android goes through Firebase Cloud Messaging:

1. Create a Firebase project, add an Android app with package `com.nasirabad.water`,
   and download `google-services.json`.
2. In Firebase → Project settings → Service accounts, generate a private key (JSON).
3. Upload it with `npx eas-cli@latest credentials` → Android → Push Notifications
   (FCM V1). The key stays on Expo's servers, never in the app.
4. Add `"googleServicesFile": "./google-services.json"` under `expo.android` in
   `app.json` and rebuild the APK.

The Supabase `send-push` Edge Function sends through Expo's push service. An
optional `EXPO_ACCESS_TOKEN` secret on the function enables Expo's enhanced push
security.

## How it stays secure

- Sign-in goes through the `member-sign-in` Edge Function: it looks up the member's
  login on the server and rate-limits failed attempts. The app never sees emails.
- Sessions live in Android encrypted storage (`expo-secure-store`); sign-out also
  removes the device's push token.
- Row Level Security limits every read to the signed-in member's own rows.
- Members cannot insert or update payment submissions directly.
  `submit_payment_proof` only accepts a billed, unpaid month, records the amount due
  and always creates a *Pending Verification* record. Only staff can call `review_payment_submission`.
- Screenshots go to the private `payment-proofs` bucket under the member's own
  folder and are only shown through two-minute signed URLs.

## Project layout

```
src/app/            Expo Router screens (login, change-password, (tabs), pay, month/[key], receipt/[id], security)
src/api/            Supabase queries + demo-mode implementations
src/context/        AuthProvider (Member Code sign-in, password change, sign-out)
src/lib/            Supabase client, secure storage, fee/status logic, push, image compression, offline cache
src/components/     Shared UI (buttons, fields, cards, status pills, empty/error/loading states)
src/theme/          Colours, fonts and spacing
assets/             App icon, adaptive icon layers, splash and notification icon
```
