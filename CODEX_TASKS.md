# Codex Task List

Use these prompts one by one with Codex. Do not dump all phases into a single prompt. Keep Codex focused on one phase at a time, review output, then move to the next phase.

General instruction to prepend to every phase prompt:

> You are building a private, mobile-first property price prediction game. Use the existing implementation plan in this repo as the source of truth. Do not add extra features. Keep the UI dark, clean, simple, and premium. Use Firebase as the backend. All scoring and leaderboard logic must be server-owned. When in doubt, choose the simplest robust implementation.

---

## Phase 0: repo and project guardrails

### Goal
Set up the repo, conventions, dependencies, and environment so later phases stay clean.

### Prompt for Codex
> Set up the project foundation for this app using Next.js App Router, TypeScript, Tailwind, shadcn/ui, Firebase, and Firebase Cloud Functions. Create the base folder structure exactly as defined in the implementation plan. Add linting, formatting, strict TypeScript, environment variable scaffolding, and a README with local setup instructions. Add placeholder route files and placeholder feature/service/type files where needed so the project structure is in place before feature work starts. Do not build business logic yet. Do not add any features outside the plan.

### Expected output
- repo scaffold complete
- dependencies installed
- folder structure created
- env template added
- README added
- placeholder routes/components/features created

### Review checklist
- structure matches plan
- strict TypeScript enabled
- Firebase config separated cleanly
- no random extra libraries

---

## Phase 1: auth, roles, and route protection

### Goal
Get private access working for players and admins.

### Prompt for Codex
> Implement authentication and route protection using Firebase Auth for this private app. Support a simple sign-in flow suitable for a small invite-only group. Add role handling for `player` and `admin` using Firestore user documents. Protect player routes so only authenticated users can access them. Protect admin routes so only admin users can access them. Build a minimal but polished login page in the app’s dark visual style. Add auth guards in a reusable way. Keep this phase focused only on auth, roles, and route access.

### Expected output
- login page
- authenticated app shell access
- player/admin role model
- protected player/admin routes
- user document bootstrap or lookup flow

### Review checklist
- unauthenticated users cannot access app routes
- non-admin users cannot access admin routes
- auth logic is not duplicated across pages

---

## Phase 2: Firestore schema, converters, and seed scripts

### Goal
Define the data model cleanly before UI logic grows around it.

### Prompt for Codex
> Implement the Firestore data model from the implementation plan. Add canonical domain types, Firestore converters, collection helpers, and seed scripts for weeks and initial users. Create the collections and document shapes for users, weeks, properties, guesses, weekly results, actual results, season crowd results, and activity. Add any required composite index definitions. Keep the schema clean and explicit. Include seed scripts for 8 weeks with Perth-based open, lock, and reveal times.

### Expected output
- typed models
- Firestore converters
- collection helpers
- index definitions
- seed scripts for weeks/users

### Review checklist
- types match product rules
- week timestamps are Perth-aware in setup logic
- no ambiguous field names

---

## Phase 3: app shell, theme, and shared UI primitives

### Goal
Create the visual foundation so every later screen feels consistent.

### Prompt for Codex
> Build the shared UI foundation for the app. Implement the dark theme, app shell, top navigation, section headers, badges, stat chips, loading skeletons, empty states, and countdown timer component. The visual direction should be simple, premium, mobile-first, and slightly addictive without being flashy. Use strong spacing, clear hierarchy, rounded cards, and subtle hover/transition effects. Do not build the full feature screens yet, only the shared layout and reusable UI primitives.

### Expected output
- app shell
- nav
- shared reusable components
- dark theme tokens/styles
- countdown component

### Review checklist
- mobile-first layout feels good
- cards look premium, not generic dashboard
- components are reusable and not tied to one screen

---

## Phase 4: player home screen and current week property feed

### Goal
Deliver the first meaningful user experience.

### Prompt for Codex
> Build the player home screen for the current week experience. Show the weekly hero card with countdown, prize strip, current progress, and a feed of the 5 properties for the active week. Build property cards with hero image, address/suburb, bed/bath/car chips, land size when available, tags, status badge, and context-aware CTA. Fetch current week data and the current user’s submission progress from Firestore. The screen should be highly scannable on mobile and make it obvious what the user should do next.

### Expected output
- current week query logic
- home screen UI
- property feed UI
- progress card
- latest activity placeholder or basic module

### Review checklist
- user can see 5 properties clearly
- current week and countdown are correct
- card CTA changes by status

---

## Phase 5: property detail screen and guess submission flow

### Goal
Make the core action loop work.

### Prompt for Codex
> Build the property detail screen and guess submission flow. Show image gallery, status, address, stats row, map preview, quick tags, and official listing link. Implement the guess form with best guess, low guess, high guess, and optional short note. Add validation so low <= best <= high and numeric input is enforced. Users must be able to save and edit guesses until lock time, then the form becomes read-only. Persist guesses in Firestore using server-safe write logic. Keep the UX frictionless and mobile-optimised.

### Expected output
- property detail page
- guess form
- validation logic
- guess upsert flow
- read-only locked state

### Review checklist
- edit works before lock
- form locks after cutoff
- values persist correctly
- validation catches bad ranges

---

## Phase 6: admin URL ingestion and property publishing

### Goal
Make it easy for admin to create each week’s properties.

### Prompt for Codex
> Build the admin property ingestion flow. Create an admin screen where a listing URL can be pasted, fetched, parsed, reviewed, and published. Implement a best-effort parser that tries Open Graph metadata, JSON-LD structured data, meta tags, and fallbacks. Extract as much as possible from realestate.com.au and domain.com.au listing pages, but never block creation if parsing is partial or fails. Build an editable draft form with manual overrides for all key fields and a publish action that assigns the property to a week. Keep the admin flow fast and practical.

### Expected output
- admin ingest screen
- ingestion route/function
- parser utility
- editable draft form
- publish flow

### Review checklist
- paste URL flow is fast
- partial fetch still usable
- admin can publish manually even if parsing fails
- no crawler behaviour, only one-off fetch

---

## Phase 7: admin property management and status updates

### Goal
Give admin control over the property lifecycle.

### Prompt for Codex
> Build the admin property management view. Show all properties in a clean management table or card list with week, address, source, status, published state, and sold price. Add actions to edit a property, mark it sold and enter sold price, mark it withdrawn, or mark it unresolved. Keep the UI simple and fast for manual updates. Make sure status changes are written safely and can trigger downstream recomputation later.

### Expected output
- admin property list/management screen
- edit screen
- status action menu
- sold price entry flow
- withdrawn/unresolved actions

### Review checklist
- admin can manage all 40 properties easily
- status changes are obvious and safe
- sold price entry is clean and simple

---

## Phase 8: scoring engine and shared business logic

### Goal
Centralise all deterministic calculations before automation.

### Prompt for Codex
> Implement the shared scoring engine and business rules as pure TypeScript functions with tests. Include median calculation, percentage difference to crowd median, percentage error to sold price, weekly qualification checks, season qualification checks, and tie-break logic. Make these functions reusable from Cloud Functions and server logic. Add unit tests for all scoring rules and edge cases. Do not build UI in this phase.

### Expected output
- scoring module
- qualification module
- tie-break module
- unit tests

### Review checklist
- deterministic outputs
- tie-break chain matches plan exactly
- tests cover withdrawn/unresolved exclusions indirectly where relevant

---

## Phase 9: weekly lock automation

### Goal
Enforce the weekly schedule server-side.

### Prompt for Codex
> Implement the scheduled weekly lock job using Firebase Cloud Functions. At Thursday 4:00pm Perth time, the function should identify the active week, lock open properties for that week, and ensure guesses can no longer be edited. Store any needed lock metadata cleanly. Keep timezone handling explicit and tested. Do not compute reveal standings in this job yet.

### Expected output
- Cloud Function for weekly lock
- supporting helpers
- tests or verification logic for Perth timing

### Review checklist
- correct week is locked
- only open properties are affected
- no client dependency for lock behaviour

---

## Phase 10: Friday reveal automation and weekly leaderboard

### Goal
Create the first real payoff moment.

### Prompt for Codex
> Implement the Friday reveal automation and weekly leaderboard generation. At Friday 9:00am Perth time, compute the crowd median for each property in the week using best guesses only, store reveal data on the properties as needed, compute each user’s average percentage distance to the crowd median, apply the 4-of-5 qualification rule, rank users, and write the weekly results collection. Then build the player-facing Friday reveal screen and weekly leaderboard tab using the precomputed results. The UI should clearly show the weekly winner, each property’s crowd median, and the user’s relative performance.

### Expected output
- reveal Cloud Function
- weekly results write logic
- reveal screen
- weekly leaderboard tab

### Review checklist
- medians are correct
- qualification works
- leaderboard reads from precomputed results
- Friday reveal feels distinct from normal screens

---

## Phase 11: sold result processing and actual leaderboard

### Goal
Turn sold outcomes into truth-based scoring.

### Prompt for Codex
> Implement sold result processing and the actual-price leaderboard. When an admin marks a property as sold and enters a sold price, compute each user’s percentage error to actual sold price, determine the $5 winner using the documented tie-breakers, and update the season actual results collection. Build the sold result UI on the property detail screen and build the Actual leaderboard tab showing average % to sold, resolved count, and property wins. Withdrawn and unresolved properties must be excluded from actual-price scoring.

### Expected output
- sold result trigger or recompute function
- actual standings write logic
- sold result UI
- actual leaderboard tab

### Review checklist
- $5 winner is correct
- withdrawn/unresolved excluded
- actual leaderboard updates after sold price entry

---

## Phase 12: season leaderboards and post-season Market Master cutoff

### Goal
Finish the full competition logic.

### Prompt for Codex
> Implement the season leaderboard logic for both Crowd Master and Market Master. Crowd Master should aggregate average % distance to crowd median across all valid guesses and apply the season participation rule. Market Master should aggregate average % error to actual sold prices across resolved properties, enforce the minimum total submissions and minimum resolved property rules, and remain open for 4 weeks after Week 8 ends. After that cutoff, unresolved properties must be frozen out of Market Master calculations for the season. Build the Season leaderboard tab to show both bonus prize races clearly.

### Expected output
- season crowd standings logic
- season market standings logic
- post-season settlement/cutoff logic
- season leaderboard tab

### Review checklist
- Crowd Master and Market Master are separate and correct
- 4-week post-season window works
- unresolved properties freeze out after cutoff

---

## Phase 13: profile screen, activity feed, and sticky feedback loops

### Goal
Increase retention without adding unnecessary features.

### Prompt for Codex
> Build the profile screen and lightweight activity feed. The profile should show current weekly rank, current actual rank, total weekly wins, total property wins, average % to median, average % to actual, range hit rate, and total guesses submitted. Add simple recent trend or badge components if useful. Build a lightweight activity feed for recent weekly reveals, sold outcomes, and notable updates. Keep this phase focused on feedback loops that improve retention without introducing chat, comments, or social complexity.

### Expected output
- profile screen
- profile stat cards
- optional simple trend chart
- activity feed module

### Review checklist
- profile is useful, not cluttered
- activity feed adds energy without noise

---

## Phase 14: analytics, QA, and production hardening

### Goal
Make the MVP reliable enough to run the 8-week experiment.

### Prompt for Codex
> Add lightweight analytics instrumentation, complete the remaining test coverage, and harden the app for production use. Track engagement events such as property views, guess submissions, and weekly qualification. Add integration tests for guess flow, weekly reveal, and sold result updates. Review Firestore security rules so users can only edit their own guesses before lock and cannot write computed results. Finalise loading states, empty states, error handling, and mobile polish. Keep the scope limited to reliability and launch readiness.

### Expected output
- analytics hooks/events
- integration tests
- Firestore rules
- polished loading/error states
- final QA pass

### Review checklist
- security rules are tight
- core flows survive partial failures
- mobile experience is smooth
- no extra features were added late

---

## Phase 15: optional post-build cleanup prompt

### Prompt for Codex
> Review the current codebase and refactor only where it materially improves maintainability, consistency, or correctness without changing product scope. Remove duplication, tighten types, improve naming, and ensure feature boundaries are clean. Do not redesign the product, do not add features, and do not introduce abstractions that are not justified by current complexity.

---

## How to use these prompts

Recommended process:
1. Run one phase prompt at a time
2. Review output against the checklist before moving on
3. Commit after each accepted phase
4. Do not let Codex combine phases unless the previous phase is already stable
5. If Codex starts adding features, stop it and restate the phase boundary

Use this correction prompt whenever Codex drifts:

> Stop. You are drifting beyond the agreed phase scope. Revert to the implementation plan and complete only the current phase. Do not add extra features, redesign unrelated parts, or broaden the product surface area.