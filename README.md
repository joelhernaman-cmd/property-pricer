# Property Price Game

Private, mobile-first property price prediction game built with Next.js, Firebase, Cloud Functions, and Firestore.

This repo is set up so you can:

- sign in with invited Firebase Auth accounts
- auto-bootstrap `users/{uid}` on first approved sign-in
- access player and admin routes with role protection
- seed the 8-week season schedule
- create and publish properties from the admin flow
- see published properties appear on the player home screen

## What this app expects

- Firebase Authentication with Email/Password enabled
- Firestore enabled
- a Firebase service account available in `.env.local`
- invited users approved through either:
  - Firestore `userAllowlist`, or
  - env fallback with `AUTH_ADMIN_EMAILS` / `AUTH_PLAYER_EMAILS`

If the Firestore `userAllowlist` collection has any documents, it becomes the source of truth for approval. If it is empty, the app falls back to the env allowlists.

Approved users do not need manual Firestore user documents anymore. On first successful sign-in, the app creates `users/{uid}` automatically.

## 1. Install dependencies

```powershell
npm install
npm --prefix functions install
```

## 2. Create `.env.local`

Copy `.env.example` to `.env.local`, then fill in your Firebase values.

Minimum required values:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=

FIREBASE_ADMIN_PROJECT_ID=
FIREBASE_ADMIN_CLIENT_EMAIL=
FIREBASE_ADMIN_PRIVATE_KEY=
FIREBASE_STORAGE_BUCKET=
FIREBASE_FUNCTIONS_REGION=australia-southeast1

AUTH_SESSION_COOKIE_NAME=property-price-game-session
AUTH_SESSION_MAX_AGE_DAYS=5
AUTH_ADMIN_EMAILS=
AUTH_PLAYER_EMAILS=
```

Notes:

- Put your own email in `AUTH_ADMIN_EMAILS` if you want env-based admin approval.
- Put invited player emails in `AUTH_PLAYER_EMAILS` if you want env-based player approval.
- If you seed `userAllowlist`, that Firestore allowlist takes priority over the env values.
- `FIREBASE_ADMIN_PRIVATE_KEY` can stay quoted in `.env.local`; the app normalizes it safely.

## 3. Run the setup check

```powershell
npm run setup:check
```

This confirms:

- Firebase web config is present
- Firebase Admin can reach Firestore and Auth
- an invite source exists
- weeks are seeded, if already present

## 4. Seed the season weeks

Default behavior uses the current Perth Monday:

```powershell
npm run seed:weeks
```

To force a specific season start:

```powershell
npm run seed:weeks -- --start-date=2026-04-06
```

This creates 8 `weeks` documents with Perth-based open, lock, and reveal times.

## 5. Seed invited users

### Easiest founder workflow

This seeds the Firestore allowlist and also creates Firebase Auth accounts with one temporary password:

```powershell
$env:SEED_ADMIN_EMAILS="you@example.com"
$env:SEED_PLAYER_EMAILS="player1@example.com,player2@example.com"
$env:SEED_CREATE_AUTH_USERS="true"
$env:SEED_DEFAULT_PASSWORD="ChangeMe123!"
npm run seed:users
```

What this does:

- creates or updates `userAllowlist` entries
- makes your email `admin`
- makes invited users `player`
- creates or updates Firebase Auth email/password accounts
- leaves Firestore `users/{uid}` creation to first sign-in automatically

If `SEED_ADMIN_EMAILS` or `SEED_PLAYER_EMAILS` are blank, the seed script also falls back to `AUTH_ADMIN_EMAILS` and `AUTH_PLAYER_EMAILS`.

### Richer seed input

You can seed exact users with JSON:

```powershell
$env:SEED_USERS_JSON='[
  {"email":"you@example.com","displayName":"Founder","role":"admin","isActive":true},
  {"email":"player1@example.com","displayName":"Player One","role":"player","isActive":true}
]'
npm run seed:users
```

Optional per-user passwords are supported when creating Auth users:

```json
[
  {
    "email": "player1@example.com",
    "displayName": "Player One",
    "role": "player",
    "isActive": true,
    "password": "ChangeMe123!"
  }
]
```

## 6. Start the app locally

```powershell
npm run dev
```

Then open:

- player login: `http://localhost:3000/login`
- admin area after login: `http://localhost:3000/admin`

## Allowlist management

Approval happens in this order:

1. Firestore `userAllowlist` collection, if it contains any documents
2. otherwise env allowlists from `AUTH_ADMIN_EMAILS` and `AUTH_PLAYER_EMAILS`

### Easiest way to add new invited users

Re-run the seed command:

```powershell
$env:SEED_PLAYER_EMAILS="newplayer@example.com"
$env:SEED_CREATE_AUTH_USERS="true"
$env:SEED_DEFAULT_PASSWORD="ChangeMe123!"
npm run seed:users
```

### Easiest way to add a new admin

```powershell
$env:SEED_ADMIN_EMAILS="newadmin@example.com"
$env:SEED_CREATE_AUTH_USERS="true"
$env:SEED_DEFAULT_PASSWORD="ChangeMe123!"
npm run seed:users
```

### Deactivate a user cleanly

Seed a JSON record with `isActive: false` for that email. The allowlist entry stays in place but access is denied.

## First sign-in bootstrap

When an invited user signs in successfully:

1. Firebase Auth validates the email/password
2. the app checks approval from Firestore allowlist or env allowlist
3. if approved and `users/{uid}` does not exist, the app creates it automatically
4. the created user document includes:
   - `email`
   - `displayName`
   - `role`
   - `isActive`
   - `createdAt`

No manual Firestore user document creation is required.

## Local verification path

After setup, this is the expected flow:

1. Sign in as your admin account.
2. Open `/admin/properties/new`.
3. Paste a listing URL or use the manual draft fallback.
4. Assign the property to the current week and publish it.
5. Sign out and sign in as a player account.
6. Open `/` and confirm the published property appears in the current week feed.

## Useful commands

```powershell
npm run dev
npm run setup:check
npm run seed:weeks
npm run seed:users
npm run seed:all
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run build
npm run functions:lint
npm run functions:build
npm run check
```

## Firebase deploy prep

This repo includes:

- `firebase.json` for Firestore rules, indexes, Functions, and emulator config
- `.firebaserc` pointing at the current Firebase project
- `apphosting.yaml` for Firebase App Hosting runtime and env mapping
- a root local Firebase CLI dependency and deploy scripts in `package.json`
- a deployment validator at `scripts/check-deployment.ts`

Important:

- This full-stack Next.js app is prepared for Firebase App Hosting, not classic static Firebase Hosting.
- That means there is intentionally no `hosting` block in `firebase.json`.
- Firestore and Functions still deploy through the normal Firebase CLI flow.
- The web app itself is prepared for App Hosting through `apphosting.yaml` and the App Hosting rollout script.

## Deployment steps

### 1. Verify deployment config

```powershell
npm run deploy:check
```

### 2. Deploy Firestore rules and indexes

```powershell
npm run deploy:firestore
```

### 3. Deploy Cloud Functions

```powershell
npm run deploy:functions
```

### 4. Create the App Hosting backend once

```powershell
npm run deploy:hosting:create
```

This is the one-time setup that connects Firebase App Hosting to your GitHub repo and branch.

### 5. Store your App Hosting backend id

Add this to `.env.local` after the backend is created:

```env
FIREBASE_APPHOSTING_BACKEND_ID=your-backend-id
FIREBASE_APPHOSTING_GIT_BRANCH=main
```

### 6. Trigger an App Hosting rollout

```powershell
npm run deploy:hosting
```

You can also override the target branch or backend inline:

```powershell
npm run deploy:hosting -- --backend=your-backend-id --branch=main
```

### 7. Deploy Firestore and Functions together

```powershell
npm run deploy:firebase
```

`apphosting.yaml` now treats the public `NEXT_PUBLIC_*` Firebase web config as plain environment values, not secrets. Only the server-side admin/auth values still need secrets.

## Manual deployment tasks you still need to do

These steps cannot be fully automated from this repo:

1. Log into Firebase CLI with a Google account that has access to the Firebase project.
2. In Firebase App Hosting, create the backend and connect the correct GitHub repository.
3. In Firebase App Hosting or Google Cloud Secret Manager, create only the server-side secrets still referenced in `apphosting.yaml`:
   - `FIREBASE_ADMIN_PROJECT_ID`
   - `FIREBASE_ADMIN_CLIENT_EMAIL`
   - `FIREBASE_ADMIN_PRIVATE_KEY`
   - `FIREBASE_STORAGE_BUCKET`
   - `AUTH_SESSION_COOKIE_NAME`
   - `AUTH_SESSION_MAX_AGE_DAYS`
   - `AUTH_ADMIN_EMAILS`
   - `AUTH_PLAYER_EMAILS`
4. If billing is required for your chosen App Hosting setup, enable billing on the Firebase project.
5. If you want a custom domain, add and verify it in Firebase App Hosting after the backend exists.
