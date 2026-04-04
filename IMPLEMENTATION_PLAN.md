# Property Price Game MVP: Full Codex Implementation Plan

## 1. Product summary

Build a private, mobile-first web app for a closed group of users to guess property prices on weekly listing drops.

The app runs an 8-week game with 5 properties per week.

Users submit:

* best guess
* low guess
* high guess
* optional short note

Game mechanics:

* Guesses open Monday morning
* Guesses lock Thursday at 4:00pm Perth time
* Friday reveal shows crowd median stats and weekly leaderboard
* Weekly prize: $20 for best average % distance to the crowd median
* Per-property prize: $5 for closest % to actual sold price when sold
* End bonus: $50 for best average to crowd median across all valid guesses
* End bonus: $50 for best average to actual sold prices across all resolved properties

Properties that are withdrawn or unresolved are excluded from actual-price calculations.

Admin workflow must be extremely simple:

* paste listing URL
* system fetches data automatically where possible
* admin reviews and publishes

Primary goals of the MVP:

* test engagement
* test repeat usage
* test whether the crowd median is useful
* test whether some users are consistently skilled

---

## 2. Product principles

Use these principles for every design and engineering decision.

### 2.1 Simplicity first

* No feature should require explanation if possible
* One primary action per screen
* Remove anything that does not improve guessing, ranking, or reveal moments

### 2.2 Mobile-first

* Design for phone first
* Desktop should work well, but mobile gets priority

### 2.3 Fast dopamine loop

* Home screen should immediately show progress, urgency, and rank
* Friday reveal must feel rewarding
* Sold result updates must feel meaningful

### 2.4 Admin speed matters

* Adding a property should take under 60 seconds in normal cases
* Auto-fill should be best effort, never blocking
* Manual override always available

### 2.5 Truth over complexity

* Median beats mean
* Percentage error beats point systems
* Clear status states beat clever edge-case logic

---

## 3. Recommended stack

## Frontend

* Next.js App Router
* TypeScript
* Tailwind CSS
* shadcn/ui components
* Firebase Auth
* Firestore
* Firebase Cloud Functions
* Firebase Cloud Messaging optional later, not required for MVP

## Hosting

* Firebase Hosting or Vercel
* Since Firebase is already familiar, prefer Firebase Hosting if easier for you

## Charts / visualisations

* Recharts for simple distribution and leaderboard visuals

## Maps

* Google Maps static map or Mapbox static image
* Keep it lightweight

## Image handling

* Use listing images directly if possible for MVP
* Optionally cache hero image URL in Firestore

## Date/time

* Use Australia/Perth consistently
* Store UTC timestamps, render in Perth time

---

## 4. Information architecture

The app should have 2 roles.

### 4.1 Player

Can:

* view current week
* view property cards
* submit and edit guesses before lock
* see Friday reveal stats
* see sold results
* view leaderboards
* view own performance summary

### 4.2 Admin

Can:

* paste listing URLs
* review auto-fetched data
* publish property to a week
* edit property details
* change property status
* enter sold price
* mark withdrawn or unresolved
* manage week state if needed

---

## 5. UX direction

This should not feel like a finance dashboard or spreadsheet. It should feel like a clean prediction game.

## 5.1 Visual style

Direction:

* dark mode default
* clean cards
* rounded corners
* strong hierarchy
* minimal color palette
* restrained use of accent colors

Suggested palette:

* background: very dark slate
* cards: slightly lighter slate
* text: near white with soft secondary grays
* accent: one electric highlight color for actions and rank states
* success: green only for sold result / win states
* warning: amber only for countdown urgency

## 5.2 Typography

* strong large numbers for guesses, prizes, rank
* clean sans font
* generous spacing
* no dense tables on mobile unless necessary

## 5.3 Animation

Keep subtle.

* hover lift on cards
* smooth transitions on leaderboard position changes
* reveal state fades and slides
* no busy effects

## 5.4 Addictive hooks

The user should immediately see:

* current rank
* guesses left this week
* countdown to lock
* prize summary
* latest result or movement

That is the hook stack.

---

## 6. Core screen plan

## 6.1 Home screen

Purpose:

* orient user instantly
* show urgency
* push them toward remaining open guesses

Layout order:

1. top app bar

   * app name/logo
   * profile icon
2. weekly hero card

   * Week X of 8
   * countdown to Thursday 4:00pm
   * prize strip: $20 weekly, $5 per sold property, season bonuses
3. personal status card

   * current weekly rank
   * current overall rank
   * submitted count: 3/5 guessed
4. property feed

   * 5 property cards
   * status badge per card: Open, Locked, Sold, Withdrawn, Unresolved
5. latest results strip

   * recent sold result or weekly winner teaser

Property card content:

* hero image
* suburb + short address line
* bed bath car chips
* land size chip if available
* key tag chips like renovated, corner block, apartment, coastal
* primary CTA depending on state:

  * Open: Submit guess
  * Locked: View reveal
  * Sold: View result

Notes for Codex:

* The home screen must be the strongest screen in the app
* Each card must be tappable and scannable in under 2 seconds

## 6.2 Property detail screen

Purpose:

* let user evaluate property fast
* make guess submission frictionless

Layout order:

1. image carousel
2. status bar

   * Open / Locked / Sold / Withdrawn / Unresolved
   * countdown or sold tag
3. address + suburb
4. stat row

   * beds baths cars land size
5. map preview card
6. quick facts chips
7. link to official listing
8. guess form or locked result module

Guess form layout:

* best guess input
* low guess input
* high guess input
* optional note field, max 120 chars
* save/submit button
* small helper text: editable until Thursday 4pm Perth time

Validation:

* only numbers
* low <= best <= high
* all guesses required except note

After submit:

* show the user’s current saved values
* allow edit until lock

## 6.3 Friday reveal screen

Purpose:

* create the main weekly payoff moment

Layout order:

1. weekly headline

   * Week X reveal live
2. weekly winner banner

   * name
   * average % to median
   * $20 won
3. per-property crowd stats cards

   * crowd median
   * distribution chart
   * your guess marker
   * your % difference to median
4. weekly leaderboard snapshot

Distribution chart guidance:

* simple histogram or grouped bar buckets
* one accent color for crowd bars
* one highlighted marker for the user
* never overcomplicate this chart

## 6.4 Sold result screen

Purpose:

* reveal truth and update standing

Layout order:

1. property hero image
2. sold price highlight
3. your guess summary
4. your % error
5. winning user badge for $5
6. crowd median vs sold comparison
7. updated actual leaderboard context

This screen should feel rewarding and slightly competitive.

## 6.5 Leaderboards screen

Use tabs.

Tabs:

* Weekly
* Actual
* Season

### Weekly tab

Show current week standings by average % difference to median.
Fields:

* rank
* player name
* avg % to median
* submitted count
* qualified badge

### Actual tab

Show standings for resolved sold properties.
Fields:

* rank
* player name
* avg % to sold
* resolved count
* property wins

### Season tab

Show bonus prize races.
Sections:

* Crowd Master: best average to median
* Market Master: best average to sold

UX note:

* highlight the current user row everywhere
* show up/down movement where possible

## 6.6 Profile screen

Purpose:

* support sticky personal feedback loop

Fields:

* current weekly rank
* current actual rank
* total weekly wins
* total property wins
* avg % to median
* avg % to actual
* range hit rate
* total guesses submitted

Simple charts:

* trend of recent actual errors
* win badges or week badges

## 6.7 Admin property ingestion screen

Purpose:

* make admin flow as close to zero-friction as possible

Layout:

1. URL paste input
2. Fetch button
3. auto-filled preview form
4. publish controls

Auto-filled fields:

* source url
* source site
* address
* suburb
* beds
* baths
* cars
* land size
* latitude/longitude if available
* hero image
* image gallery
* key tags
* listing status text if available

Manual editable fields:

* title override
* address override
* suburb override
* stat overrides
* week assignment
* publish toggle
* status

Actions:

* Save draft
* Publish
* Archive

## 6.8 Admin property management table

Purpose:

* bulk visibility over all 40 properties

Columns:

* week
* address
* status
* source site
* published
* sold price
* updated at

Row actions:

* edit
* mark sold
* mark withdrawn
* mark unresolved

---

## 7. Game rules for implementation

These rules must be implemented exactly and also displayed inside the app.

## 7.1 Schedule

* Game length: 8 weeks
* Properties per week: 5
* Guess window opens Monday 8:00am Australia/Perth
* Guess window locks Thursday 4:00pm Australia/Perth
* Friday 9:00am Australia/Perth reveal goes live

## 7.2 Weekly prize

* Prize: $20
* Metric: lowest average % difference to crowd median across that week’s eligible properties
* Qualification: user must submit at least 4 of 5 properties

Formula:
`abs(best_guess - crowd_median) / crowd_median`

## 7.3 Per-property sold prize

* Prize: $5 per resolved sold property
* Metric: closest % error to actual sold price

Formula:
`abs(best_guess - sold_price) / sold_price`

Tie-breakers in order:

1. narrower submitted range where sold price falls within range
2. earlier final submission time

## 7.4 Season bonus: Crowd Master

* Prize: $50
* Metric: best average % difference to crowd median across all valid guesses
* Qualification: at least 30 total submissions across the 40 properties

## 7.5 Season bonus: Market Master

* Prize: $50
* Metric: best average % error to sold prices across all resolved properties guessed by user
* Qualification:

  * at least 30 total submissions overall
  * at least 15 resolved properties included in actual-price calculations
* Final resolution window:

  * actual sold-price results remain eligible for Market Master scoring until **4 weeks after Week 8 ends**
  * after that cutoff, all unresolved properties are frozen out of Market Master calculations for this season

## 7.6 Property statuses

Allowed statuses:

* open
* locked
* sold
* withdrawn
* unresolved

Scoring rules by status:

* open: can accept guesses
* locked: no edits, eligible for weekly median calculations
* sold: eligible for weekly median and actual sold scoring
* withdrawn: eligible for weekly median only, excluded from sold scoring
* unresolved: eligible for weekly median only, excluded from sold scoring

---

## 8. Data model for Firestore

Use clear collections. Avoid over-normalising too early.

## 8.1 collections/users/{userId}

Fields:

* displayName
* email
* role: `player | admin`
* createdAt
* isActive

## 8.2 collections/weeks/{weekId}

Use week ids like `week-1` to `week-8`

Fields:

* weekNumber
* opensAt
* locksAt
* revealAt
* isActive
* createdAt

## 8.3 collections/properties/{propertyId}

Fields:

* weekId
* sourceSite: `realestate | domain | other`
* sourceUrl
* title
* addressLine
* suburb
* state
* postcode
* beds
* baths
* cars
* landSize
* propertyType
* lat
* lng
* heroImageUrl
* galleryImageUrls: []
* tags: []
* listingText
* status
* publishedAt
* lockedAt
* soldPrice
* soldDate
* removedReason
* createdBy
* createdAt
* updatedAt

Derived fields optional:

* crowdMedian
* revealComputedAt
* soldScoringComputedAt

## 8.4 collections/guesses/{guessId}

Use flat collection for easier querying.

Fields:

* userId
* propertyId
* weekId
* bestGuess
* lowGuess
* highGuess
* note
* submittedAt
* updatedAt
* finalLockedAt

Add composite indexes for:

* userId + weekId
* propertyId + userId
* weekId + userId

## 8.5 collections/resultsWeekly/{weekId}/entries/{userId}

Fields:

* userId
* avgPctToMedian
* submittedCount
* qualified
* rank
* computedAt

## 8.6 collections/resultsActual/season/entries/{userId}

Fields:

* userId
* avgPctToActual
* resolvedCount
* propertyWins
* qualified
* rank
* computedAt

## 8.7 collections/resultsSeason/crowd/entries/{userId}

Fields:

* userId
* avgPctToMedian
* totalValidSubmissions
* qualified
* rank
* computedAt

## 8.8 collections/activity/{activityId}

Optional but useful.

Fields:

* type: `weekly_reveal | property_sold | property_added | property_withdrawn`
* propertyId
* weekId
* title
* body
* createdAt

---

## 9. Core backend logic

Use Firebase Cloud Functions or server actions depending on build preference. Prefer Cloud Functions for scheduled jobs and secure score computation.

## 9.1 Scheduled jobs

### Job 1: lock weekly guesses

Schedule:

* Thursday 4:00pm Perth time

Actions:

* find current week
* mark week as locked if needed
* mark all open properties in that week as locked
* stamp finalLockedAt on guesses if needed

### Job 2: compute Friday reveal

Schedule:

* Friday 9:00am Perth time

Actions:

* for each property in current week

  * collect best guesses
  * compute median
  * store crowdMedian on property
* for each user

  * compute weekly avg % to median
  * determine qualification
  * rank users
* write resultsWeekly entries
* generate activity item for reveal

### Job 3: recompute actual leaderboard on sold result updates

Trigger:

* when property status changes to sold
* or soldPrice field updated

Actions:

* get all guesses for property
* compute % error to sold price
* determine winning user for $5
* recompute season actual standings
* create activity item for sold result

### Job 4: recompute season crowd standings

Trigger:

* after each Friday reveal
* or on demand

Actions:

* aggregate all weekly median-based results
* apply participation qualification
* rank users

## 9.2 Helper functions

Create pure functions for:

* `calculateMedian(values: number[]): number`
* `calculatePctDifferenceToMedian(guess: number, median: number): number`
* `calculatePctErrorToSold(guess: number, sold: number): number`
* `isWeeklyQualified(submittedCount: number): boolean`
* `isSeasonCrowdQualified(totalSubmissions: number): boolean`
* `isSeasonActualQualified(totalSubmissions: number, resolvedCount: number): boolean`
* `breakTieByRangeThenTime(entries)`

All scoring should be deterministic and test-covered.

---

## 10. Listing ingestion plan

This is the most brittle part of the product. Build it defensively.

## 10.1 Admin ingestion flow

1. Admin pastes URL
2. Backend fetcher attempts to parse page metadata
3. Backend returns best-effort structured draft
4. Admin edits anything missing or wrong
5. Admin publishes

## 10.2 Parsing strategy

Do not rely on one fragile parser.

Try this order:

1. Open Graph metadata
2. JSON-LD structured data
3. meta tags
4. targeted regex / HTML selectors as fallback

Target fields:

* title
* address
* suburb/postcode if possible
* beds/baths/cars
* land size
* hero image
* image gallery
* lat/lng if exposed

## 10.3 Ingestion output states

* success: enough data populated to publish quickly
* partial: some fields missing, admin must review
* failed: source URL stored but manual entry required

## 10.4 Important implementation rule

Never block property creation because fetch failed.

The admin must always be able to continue with manual edits.

## 10.5 Security / compliance note

The MVP is private and limited, but the implementation should avoid aggressive crawling. Use one-off URL fetch on admin input only.

---

## 11. API / service plan

Codex can implement these as server actions, route handlers, or callable functions.

## 11.1 Auth

* sign in with email link or password
* only whitelisted users allowed
* admin role gate for admin screens

## 11.2 Player actions

* get current week
* get property list for week
* get property detail
* upsert guess
* get weekly results
* get actual results
* get profile stats

## 11.3 Admin actions

* ingest property from URL
* create property draft
* update property
* publish property
* mark property sold with sold price
* mark property withdrawn
* mark property unresolved
* recalculate scores on demand

## 11.4 Query guidance

Optimise for these reads:

* home screen current week properties
* current user guesses for current week
* weekly leaderboard
* actual leaderboard
* recent activity feed

---

## 12. Component plan

Codex should build reusable components instead of page-specific duplicated UI.

Core components:

* `AppShell`
* `TopNav`
* `WeekHeroCard`
* `PrizeStrip`
* `StatusBadge`
* `PropertyCard`
* `PropertyStatsRow`
* `MapPreview`
* `GuessForm`
* `CountdownTimer`
* `DistributionChart`
* `LeaderboardTable`
* `ProfileStatCard`
* `ActivityFeed`
* `AdminPropertyForm`
* `AdminPropertyTable`

UI guidance:

* use large tap targets
* use skeleton states while loading
* use empty states that still look polished

---

## 13. State rules and edge cases

## 13.1 Guess editing

* allowed until lock time only
* after lock, form becomes read-only

## 13.2 No guess submitted

* user simply excluded from that property
* still may qualify weekly if 4 of 5 submitted

## 13.3 Withdrawn after lock

* stays in weekly median results
* excluded from sold scoring

## 13.4 Sold before Friday reveal

* still included in Friday reveal median stats
* sold result can also appear once entered

## 13.5 Sold after season ends

Use this rule for the MVP:

* actual sold-price results remain eligible for Market Master and per-property $5 prizes until **4 weeks after the final estimating week ends**
* after that cutoff, any still-unsold properties are marked unresolved for season scoring purposes
* weekly median-based scoring is never reopened or changed

This creates a clean post-season settlement window without making the game indefinite.

## 13.6 Ties

Weekly and season ties:

1. more qualified submissions wins
2. narrower average range wins if implemented as tie-break metric
3. earliest final submission aggregate if still tied

Keep tie-breaker chain fixed and documented.

---

## 14. Analytics to track

Track these so the experiment yields useful answers.

## 14.1 Engagement

* weekly active users
* properties viewed per user
* guess completion rate per week
* time to submit after Monday open
* % users qualifying weekly

## 14.2 Game quality

* average spread width by user
* average spread width by property
* crowd median vs sold price delta
* best user vs crowd median performance
* number of properties with tight consensus vs wide disagreement

## 14.3 Ops

* ingestion success rate
* average admin time to publish property
* sold-result update lag

Store lightweight analytics in Firestore or a simple external analytics tool.

---

## 15. Build phases for Codex

## Phase 1: project setup

Deliverables:

* Next.js app scaffold
* Firebase config
* auth flow
* Tailwind + shadcn setup
* route structure
* base dark theme

## Phase 2: core player experience

Deliverables:

* home screen
* property detail screen
* guess submission flow
* current week data loading
* protected routes

## Phase 3: admin ingestion and management

Deliverables:

* admin paste URL flow
* parsing function with fallback
* property publish flow
* property edit screen
* property management list

## Phase 4: reveal and leaderboard logic

Deliverables:

* weekly lock function
* median computation
* Friday reveal screen
* weekly leaderboard
* season crowd leaderboard

## Phase 5: sold result flow

Deliverables:

* admin sold-price entry
* sold result screen
* actual leaderboard
* $5 winner tagging
* season Market Master leaderboard

## Phase 6: polish and QA

Deliverables:

* loading states
* empty states
* subtle animation
* timezone QA
* edge case QA
* mobile UI polish

---

## 16. Route plan

Suggested app routes:

* `/login`
* `/`
* `/week/[weekId]`
* `/property/[propertyId]`
* `/leaderboard`
* `/profile`
* `/rules`
* `/admin`
* `/admin/properties`
* `/admin/properties/new`
* `/admin/properties/[propertyId]`

---

## 17. Suggested homepage wireframe in words

This is the intended visual hierarchy.

Top section:

* compact top nav

Hero:

* big weekly card with countdown and prize amount

Your status:

* two mini cards side by side

  * weekly rank
  * overall actual rank
* one progress bar below: `3 of 5 guessed`

Feed:

* stacked property cards with large images
* each card has strong status badge and CTA

Bottom:

* latest result banner or recent winner card

The user should not need to scroll much before seeing what to do next.

---

## 18. Suggested leaderboard wireframe in words

Header:

* title + subtitle showing total prizes in play

Tabs:

* Weekly
* Actual
* Season

Within each tab:

* top 3 on podium cards
* then ranked list below
* current user row pinned or highlighted

For mobile:

* avoid wide tables
* use stacked rows with right-aligned score values

---

## 19. Copy style

Use short copy, not corporate copy.

Examples:

* `Week 4 is live`
* `Guesses lock in 1d 6h`
* `2 of 5 submitted`
* `Reveal goes live Friday`
* `You were 3.8% above the crowd`
* `Closest to sold price`
* `Withdrawn, no sale result`

Do not use long explanations on the main screens.
Put detail in rules/help only.

---

## 20. Security and permissions

Rules:

* only authenticated users can access app
* only admin can create/edit properties and update statuses
* users can only create/update their own guesses before lock
* users cannot edit locked guesses
* scoring results should be server-generated, never client-trusted

Firestore security rules should enforce:

* ownership of guess documents
* read/write restrictions by role
* no direct client writes to computed result collections

---

## 21. Testing plan

Codex should include:

### Unit tests

* median calculation
* percentage calculations
* qualification rules
* tie-break rules

### Integration tests

* user submits and edits guess before lock
* guess locks after Thursday cutoff
* Friday reveal computes properly
* sold price update recalculates actual leaderboard

### Manual QA checklist

* Perth timezone correctness
* mobile card layout on iPhone and Android sizes
* image loading failures
* partial ingestion fallback
* withdrawn and unresolved exclusion rules

---

## 22. MVP acceptance criteria

The MVP is ready when all of these are true:

### Player side

* user can log in
* user can see current week’s 5 properties
* user can submit and edit guesses before lock
* user can see Friday reveal stats after reveal time
* user can see weekly leaderboard
* user can see sold results and actual leaderboard

### Admin side

* admin can paste URL and get best-effort auto-filled draft
* admin can edit and publish property
* admin can mark sold, withdrawn, unresolved
* app recalculates the right standings automatically

### Game logic

* weekly median prize computed correctly
* per-property $5 winners computed correctly
* season Crowd Master computed correctly
* season Market Master computed correctly
* withdrawn and unresolved properties excluded from actual-price calculations

### UX quality

* app feels clean and quick on mobile
* user always knows what to do next
* reveal and sold result moments feel distinct and rewarding

---

## 23. Recommended implementation order for Codex

Tell Codex to build in this order:

1. project scaffold and auth
2. Firestore schema and seed script
3. home screen and property list
4. property detail and guess form
5. admin URL ingestion and property publish flow
6. weekly lock/reveal jobs
7. weekly leaderboard
8. sold result update flow
9. actual and season leaderboards
10. polish, analytics, and QA

That order keeps the most important loop working early.

---

## 24. Technical build brief for Codex

This section is the execution brief. Codex should use it as the implementation checklist and delivery plan.

### 24.1 Build objective

Ship a private, mobile-first Firebase web app that supports:

* 8 weekly drops of 5 properties each
* player guessing workflow
* weekly reveal workflow
* sold result workflow
* season standings
* admin URL ingestion with manual fallback

### 24.2 Non-negotiable constraints

* Firebase must be the backend
* mobile-first UX
* dark theme default
* private auth-gated access only
* all score calculations must run server-side
* listing ingestion must support failure gracefully
* Market Master must remain open for 4 weeks after Week 8 ends

### 24.3 Deliverables

#### Phase A: foundation

* Next.js app scaffold with TypeScript
* Tailwind + shadcn setup
* Firebase project wiring
* auth flow with whitelisted users
* role model for admin/player
* global theme, layout shell, route protection

#### Phase B: player gameplay loop

* home screen
* week screen
* property detail screen
* guess submission/edit flow
* countdown handling in Perth time
* rules page

#### Phase C: admin operations

* admin dashboard
* paste URL ingestion flow
* editable property draft form
* property publish flow
* property management table
* sold/withdrawn/unresolved status actions

#### Phase D: scoring and automation

* weekly lock scheduled job
* Friday reveal scheduled job
* median calculations
* weekly leaderboard computations
* sold result trigger
* per-property winner computation
* season crowd leaderboard
* season actual leaderboard
* post-season Market Master settlement cutoff logic

#### Phase E: polish

* loading states
* empty states
* subtle transitions
* responsive tuning
* analytics events
* QA pass

### 24.4 Milestones

#### Milestone 1

Users can authenticate, see week properties, and submit/edit guesses.

#### Milestone 2

Admin can paste a listing URL, review parsed data, and publish a property.

#### Milestone 3

Weekly lock and Friday reveal compute automatically and render correctly.

#### Milestone 4

Admin can enter sold prices and actual standings update correctly.

#### Milestone 5

Season standings, cutoff logic, and polish are complete.

### 24.5 Engineering rules

* use strict TypeScript
* centralise Firestore converters/types
* use server actions or Cloud Functions for writes that affect scoring
* no client-trusted score calculation
* no duplicated business logic between client and server
* use reusable UI primitives
* keep components small and composable
* use feature folders where sensible

### 24.6 Performance targets

* home screen interactive quickly on mobile
* property cards must lazy-load images
* avoid over-fetching Firestore collections
* leaderboard queries should use precomputed result collections
* ingestion failures should return quickly with partial data rather than hang

### 24.7 QA checklist

* Thursday lock occurs at correct Perth time
* Friday reveal occurs at correct Perth time
* guesses cannot be edited after lock
* weekly qualification rule 4/5 works correctly
* withdrawn/unresolved excluded from actual scoring
* sold results continue counting for 4-week post-season Market Master window
* after cutoff, unresolved properties are frozen out
* tie-break rules behave deterministically

---

## 25. Codebase structure

Use a clean Next.js App Router structure with domain-based folders.

```text
/property-price-game
  /app
    /(auth)
      /login
        page.tsx
    /(player)
      layout.tsx
      page.tsx
      /week/[weekId]
        page.tsx
      /property/[propertyId]
        page.tsx
      /leaderboard
        page.tsx
      /profile
        page.tsx
      /rules
        page.tsx
    /(admin)
      /admin
        page.tsx
      /admin/properties
        page.tsx
      /admin/properties/new
        page.tsx
      /admin/properties/[propertyId]
        page.tsx
    /api
      /admin/ingest-listing
        route.ts
      /admin/properties/publish
        route.ts
      /admin/properties/status
        route.ts
      /guesses/upsert
        route.ts
      /jobs/weekly-lock
        route.ts
      /jobs/weekly-reveal
        route.ts
      /jobs/recompute-actual
        route.ts
  /components
    /layout
      app-shell.tsx
      top-nav.tsx
    /home
      week-hero-card.tsx
      prize-strip.tsx
      progress-card.tsx
      latest-activity-card.tsx
    /property
      property-card.tsx
      property-gallery.tsx
      property-stats-row.tsx
      map-preview.tsx
      guess-form.tsx
      result-summary.tsx
      status-badge.tsx
    /leaderboard
      leaderboard-tabs.tsx
      leaderboard-list.tsx
      podium-cards.tsx
    /charts
      distribution-chart.tsx
      error-trend-chart.tsx
    /admin
      ingest-url-form.tsx
      property-draft-form.tsx
      property-management-table.tsx
      status-action-menu.tsx
    /shared
      countdown-timer.tsx
      empty-state.tsx
      loading-skeleton.tsx
      stat-chip.tsx
      section-header.tsx
  /features
    /auth
      auth-service.ts
      auth-guards.ts
    /weeks
      week-service.ts
      week-selectors.ts
    /properties
      property-service.ts
      property-parser.ts
      property-selectors.ts
      property-tags.ts
    /guesses
      guess-service.ts
      guess-validation.ts
      guess-selectors.ts
    /results
      results-service.ts
      scoring.ts
      tie-breakers.ts
      qualification.ts
    /leaderboards
      leaderboard-service.ts
    /activity
      activity-service.ts
    /analytics
      analytics-service.ts
  /lib
    /firebase
      client.ts
      admin.ts
      config.ts
    /db
      converters.ts
      indexes.md
    /time
      perth-time.ts
      formatters.ts
    /utils
      numbers.ts
      arrays.ts
      strings.ts
  /types
    user.ts
    week.ts
    property.ts
    guess.ts
    results.ts
    activity.ts
  /functions
    /src
      index.ts
      weekly-lock.ts
      weekly-reveal.ts
      recompute-actual.ts
      property-sold-trigger.ts
      season-settlement.ts
      ingest-listing.ts
      shared/scoring.ts
      shared/firestore.ts
      shared/perth-time.ts
  /scripts
    seed-weeks.ts
    seed-users.ts
    backfill-results.ts
  /tests
    /unit
      scoring.test.ts
      qualification.test.ts
      tie-breakers.test.ts
      perth-time.test.ts
    /integration
      guess-flow.test.ts
      weekly-reveal.test.ts
      sold-results.test.ts
  firestore.rules
  firestore.indexes.json
  package.json
  README.md
```

### 25.1 Structure rules for Codex

* `app/` handles routes and composition only
* `components/` holds reusable UI building blocks
* `features/` holds business logic and data access by domain
* `lib/` holds shared infrastructure utilities
* `types/` holds canonical domain types
* `functions/` holds Cloud Functions and scheduled jobs
* `tests/` covers deterministic business logic first

### 25.2 Initial file priorities

Create these first:

* `app/(player)/page.tsx`
* `app/(player)/property/[propertyId]/page.tsx`
* `app/(admin)/admin/properties/new/page.tsx`
* `features/results/scoring.ts`
* `features/guesses/guess-validation.ts`
* `functions/src/weekly-reveal.ts`
* `functions/src/recompute-actual.ts`
* `lib/time/perth-time.ts`
* `types/property.ts`
* `types/results.ts`

---

## 24. Final instruction to Codex

Build this as a private, polished, mobile-first prediction game, not as a generic real estate platform.

Optimise for:

* clarity
* speed
* repeat engagement
* strong Friday reveal moments
* simple admin operations

Avoid:

* overengineering
* unnecessary abstractions
* feature creep
* fragile ingestion assumptions

The simplest version that feels premium is the correct version.

---

## 26. Codex-ready task list with prompts per build phase

Use these prompts one by one with Codex. Do not dump all phases into a single prompt. Keep Codex focused on one phase at a time, review output, then move to the next phase.

General instruction to prepend to every phase prompt:

> You are building a private, mobile-first property price prediction game. Use the existing implementation plan in this repo as the source of truth. Do not add extra features. Keep the UI dark, clean, simple, and premium. Use Firebase as the backend. All scoring and leaderboard logic must be server-owned. When in doubt, choose the simplest robust implementation.

### Phase 0: repo and project guardrails

#### Goal

Set up the repo, conventions, dependencies, and environment so later phases stay clean.

#### Prompt for Codex

> Set up the project foundation for this app using Next.js App Router, TypeScript, Tailwind, shadcn/ui, Firebase, and Firebase Cloud Functions. Create the base folder structure exactly as defined in the implementation plan. Add linting, formatting, strict TypeScript, environment variable scaffolding, and a README with local setup instructions. Add placeholder route files and placeholder feature/service/type files where needed so the project structure is in place before feature work starts. Do not build business logic yet. Do not add any features outside the plan.

#### Expected output

* repo scaffold complete
* dependencies installed
* folder structure created
* env template added
* README added
* placeholder routes/components/features created

#### Review checklist

* structure matches plan
* strict TypeScript enabled
* Firebase config separated cleanly
* no random extra libraries

---

### Phase 1: auth, roles, and route protection

#### Goal

Get private access working for players and admins.

#### Prompt for Codex

> Implement authentication and route protection using Firebase Auth for this private app. Support a simple sign-in flow suitable for a small invite-only group. Add role handling for `player` and `admin` using Firestore user documents. Protect player routes so only authenticated users can access them. Protect admin routes so only admin users can access them. Build a minimal but polished login page in the app’s dark visual style. Add auth guards in a reusable way. Keep this phase focused only on auth, roles, and route access.

#### Expected output

* login page
* authenticated app shell access
* player/admin role model
* protected player/admin routes
* user document bootstrap or lookup flow

#### Review checklist

* unauthenticated users cannot access app routes
* non-admin users cannot access admin routes
* auth logic is not duplicated across pages

---

### Phase 2: Firestore schema, converters, and seed scripts

#### Goal

Define the data model cleanly before UI logic grows around it.

#### Prompt for Codex

> Implement the Firestore data model from the implementation plan. Add canonical domain types, Firestore converters, collection helpers, and seed scripts for weeks and initial users. Create the collections and document shapes for users, weeks, properties, guesses, weekly results, actual results, season crowd results, and activity. Add any required composite index definitions. Keep the schema clean and explicit. Include seed scripts for 8 weeks with Perth-based open, lock, and reveal times.

#### Expected output

* typed models
* Firestore converters
* collection helpers
* index definitions
* seed scripts for weeks/users

#### Review checklist

* types match product rules
* week timestamps are Perth-aware in setup logic
* no ambiguous field names

---

### Phase 3: app shell, theme, and shared UI primitives

#### Goal

Create the visual foundation so every later screen feels consistent.

#### Prompt for Codex

> Build the shared UI foundation for the app. Implement the dark theme, app shell, top navigation, section headers, badges, stat chips, loading skeletons, empty states, and countdown timer component. The visual direction should be simple, premium, mobile-first, and slightly addictive without being flashy. Use strong spacing, clear hierarchy, rounded cards, and subtle hover/transition effects. Do not build the full feature screens yet, only the shared layout and reusable UI primitives.

#### Expected output

* app shell
* nav
* shared reusable components
* dark theme tokens/styles
* countdown component

#### Review checklist

* mobile-first layout feels good
* cards look premium, not generic dashboard
* components are reusable and not tied to one screen

---

### Phase 4: player home screen and current week property feed

#### Goal

Deliver the first meaningful user experience.

#### Prompt for Codex

> Build the player home screen for the current week experience. Show the weekly hero card with countdown, prize strip, current progress, and a feed of the 5 properties for the active week. Build property cards with hero image, address/suburb, bed/bath/car chips, land size when available, tags, status badge, and context-aware CTA. Fetch current week data and the current user’s submission progress from Firestore. The screen should be highly scannable on mobile and make it obvious what the user should do next.

#### Expected output

* current week query logic
* home screen UI
* property feed UI
* progress card
* latest activity placeholder or basic module

#### Review checklist

* user can see 5 properties clearly
* current week and countdown are correct
* card CTA changes by status

---

### Phase 5: property detail screen and guess submission flow

#### Goal

Make the core action loop work.

#### Prompt for Codex

> Build the property detail screen and guess submission flow. Show image gallery, status, address, stats row, map preview, quick tags, and official listing link. Implement the guess form with best guess, low guess, high guess, and optional short note. Add validation so low <= best <= high and numeric input is enforced. Users must be able to save and edit guesses until lock time, then the form becomes read-only. Persist guesses in Firestore using server-safe write logic. Keep the UX frictionless and mobile-optimised.

#### Expected output

* property detail page
* guess form
* validation logic
* guess upsert flow
* read-only locked state

#### Review checklist

* edit works before lock
* form locks after cutoff
* values persist correctly
* validation catches bad ranges

---

### Phase 6: admin URL ingestion and property publishing

#### Goal

Make it easy for admin to create each week’s properties.

#### Prompt for Codex

> Build the admin property ingestion flow. Create an admin screen where a listing URL can be pasted, fetched, parsed, reviewed, and published. Implement a best-effort parser that tries Open Graph metadata, JSON-LD structured data, meta tags, and fallbacks. Extract as much as possible from realestate.com.au and domain.com.au listing pages, but never block creation if parsing is partial or fails. Build an editable draft form with manual overrides for all key fields and a publish action that assigns the property to a week. Keep the admin flow fast and practical.

#### Expected output

* admin ingest screen
* ingestion route/function
* parser utility
* editable draft form
* publish flow

#### Review checklist

* paste URL flow is fast
* partial fetch still usable
* admin can publish manually even if parsing fails
* no crawler behaviour, only one-off fetch

---

### Phase 7: admin property management and status updates

#### Goal

Give admin control over the property lifecycle.

#### Prompt for Codex

> Build the admin property management view. Show all properties in a clean management table or card list with week, address, source, status, published state, and sold price. Add actions to edit a property, mark it sold and enter sold price, mark it withdrawn, or mark it unresolved. Keep the UI simple and fast for manual updates. Make sure status changes are written safely and can trigger downstream recomputation later.

#### Expected output

* admin property list/management screen
* edit screen
* status action menu
* sold price entry flow
* withdrawn/unresolved actions

#### Review checklist

* admin can manage all 40 properties easily
* status changes are obvious and safe
* sold price entry is clean and simple

---

### Phase 8: scoring engine and shared business logic

#### Goal

Centralise all deterministic calculations before automation.

#### Prompt for Codex

> Implement the shared scoring engine and business rules as pure TypeScript functions with tests. Include median calculation, percentage difference to crowd median, percentage error to sold price, weekly qualification checks, season qualification checks, and tie-break logic. Make these functions reusable from Cloud Functions and server logic. Add unit tests for all scoring rules and edge cases. Do not build UI in this phase.

#### Expected output

* scoring module
* qualification module
* tie-break module
* unit tests

#### Review checklist

* deterministic outputs
* tie-break chain matches plan exactly
* tests cover withdrawn/unresolved exclusions indirectly where relevant

---

### Phase 9: weekly lock automation

#### Goal

Enforce the weekly schedule server-side.

#### Prompt for Codex

> Implement the scheduled weekly lock job using Firebase Cloud Functions. At Thursday 4:00pm Perth time, the function should identify the active week, lock open properties for that week, and ensure guesses can no longer be edited. Store any needed lock metadata cleanly. Keep timezone handling explicit and tested. Do not compute reveal standings in this job yet.

#### Expected output

* Cloud Function for weekly lock
* supporting helpers
* tests or verification logic for Perth timing

#### Review checklist

* correct week is locked
* only open properties are affected
* no client dependency for lock behaviour

---

### Phase 10: Friday reveal automation and weekly leaderboard

#### Goal

Create the first real payoff moment.

#### Prompt for Codex

> Implement the Friday reveal automation and weekly leaderboard generation. At Friday 9:00am Perth time, compute the crowd median for each property in the week using best guesses only, store reveal data on the properties as needed, compute each user’s average percentage distance to the crowd median, apply the 4-of-5 qualification rule, rank users, and write the weekly results collection. Then build the player-facing Friday reveal screen and weekly leaderboard tab using the precomputed results. The UI should clearly show the weekly winner, each property’s crowd median, and the user’s relative performance.

#### Expected output

* reveal Cloud Function
* weekly results write logic
* reveal screen
* weekly leaderboard tab

#### Review checklist

* medians are correct
* qualification works
* leaderboard reads from precomputed results
* Friday reveal feels distinct from normal screens

---

### Phase 11: sold result processing and actual leaderboard

#### Goal

Turn sold outcomes into truth-based scoring.

#### Prompt for Codex

> Implement sold result processing and the actual-price leaderboard. When an admin marks a property as sold and enters a sold price, compute each user’s percentage error to actual sold price, determine the $5 winner using the documented tie-breakers, and update the season actual results collection. Build the sold result UI on the property detail screen and build the Actual leaderboard tab showing average % to sold, resolved count, and property wins. Withdrawn and unresolved properties must be excluded from actual-price scoring.

#### Expected output

* sold result trigger or recompute function
* actual standings write logic
* sold result UI
* actual leaderboard tab

#### Review checklist

* $5 winner is correct
* withdrawn/unresolved excluded
* actual leaderboard updates after sold price entry

---

### Phase 12: season leaderboards and post-season Market Master cutoff

#### Goal

Finish the full competition logic.

#### Prompt for Codex

> Implement the season leaderboard logic for both Crowd Master and Market Master. Crowd Master should aggregate average % distance to crowd median across all valid guesses and apply the season participation rule. Market Master should aggregate average % error to actual sold prices across resolved properties, enforce the minimum total submissions and minimum resolved property rules, and remain open for 4 weeks after Week 8 ends. After that cutoff, unresolved properties must be frozen out of Market Master calculations for the season. Build the Season leaderboard tab to show both bonus prize races clearly.

#### Expected output

* season crowd standings logic
* season market standings logic
* post-season settlement/cutoff logic
* season leaderboard tab

#### Review checklist

* Crowd Master and Market Master are separate and correct
* 4-week post-season window works
* unresolved properties freeze out after cutoff

---

### Phase 13: profile screen, activity feed, and sticky feedback loops

#### Goal

Increase retention without adding unnecessary features.

#### Prompt for Codex

> Build the profile screen and lightweight activity feed. The profile should show current weekly rank, current actual rank, total weekly wins, total property wins, average % to median, average % to actual, range hit rate, and total guesses submitted. Add simple recent trend or badge components if useful. Build a lightweight activity feed for recent weekly reveals, sold outcomes, and notable updates. Keep this phase focused on feedback loops that improve retention without introducing chat, comments, or social complexity.

#### Expected output

* profile screen
* profile stat cards
* optional simple trend chart
* activity feed module

#### Review checklist

* profile is useful, not cluttered
* activity feed adds energy without noise

---

### Phase 14: analytics, QA, and production hardening

#### Goal

Make the MVP reliable enough to run the 8-week experiment.

#### Prompt for Codex

> Add lightweight analytics instrumentation, complete the remaining test coverage, and harden the app for production use. Track engagement events such as property views, guess submissions, and weekly qualification. Add integration tests for guess flow, weekly reveal, and sold result updates. Review Firestore security rules so users can only edit their own guesses before lock and cannot write computed results. Finalise loading states, empty states, error handling, and mobile polish. Keep the scope limited to reliability and launch readiness.

#### Expected output

* analytics hooks/events
* integration tests
* Firestore rules
* polished loading/error states
* final QA pass

#### Review checklist

* security rules are tight
* core flows survive partial failures
* mobile experience is smooth
* no extra features were added late

---

### Phase 15: optional post-build cleanup prompt

#### Prompt for Codex

> Review the current codebase and refactor only where it materially improves maintainability, consistency, or correctness without changing product scope. Remove duplication, tighten types, improve naming, and ensure feature boundaries are clean. Do not redesign the product, do not add features, and do not introduce abstractions that are not justified by current complexity.

---

## 27. How to use these prompts

Recommended process:

1. Run one phase prompt at a time
2. Review output against the checklist before moving on
3. Commit after each accepted phase
4. Do not let Codex combine phases unless the previous phase is already stable
5. If Codex starts adding features, stop it and restate the phase boundary

Use this correction prompt whenever Codex drifts:

> Stop. You are drifting beyond the agreed phase scope. Revert to the implementation plan and complete only the current phase. Do not add extra features, redesign unrelated parts, or broaden the product surface area.
