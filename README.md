# Deal Ping (React Native + Expo)

Deal Ping is a lightweight shopping-style app that lets two users send each other a product-style push notification as a check-in.

## Features
- Shared room code pairing (2 users)
- Anonymous Firebase auth
- Expo push token registration
- One-tap "Send product notification" action

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a Firebase project and enable:
   - Authentication -> Anonymous
   - Firestore Database
3. Update `src/firebase.js` with your Firebase config.
4. Set your Expo project id in `app.json` (`expo.extra.eas.projectId`).

## Run
```bash
npm run start
```

## Build APK (local command)
1. Install EAS CLI:
   ```bash
   npm install -g eas-cli
   ```
2. Login and configure:
   ```bash
   eas login
   eas build:configure
   ```
3. Build Android APK:
   ```bash
   eas build -p android --profile preview
   ```

## Build with GitHub Actions
This repo now includes `.github/workflows/android-build.yml` to trigger EAS Android builds.

### Required GitHub secrets
- `EXPO_TOKEN` (from Expo account)
- `GOOGLE_SERVICES_JSON_BASE64` (optional; base64 of `google-services.json`)

### Trigger
- Push to `main`/`work`, or manually run workflow from **Actions** tab.

### Important release blockers before production
- Replace Firebase placeholders in `src/firebase.js`
- Replace `replace-with-eas-project-id` in `app.json`
- Ensure release app icon/splash/privacy policy are added

The EAS build output URL will provide the APK/AAB for download.
