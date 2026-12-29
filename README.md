# ShopTrack — Shopping Cart & Expense Management

A complete shopping trip / expense tracking application: create shopping trips, add items, get automatic bill calculations (discounts, tax, other charges), keep a full history, track prices over time, set budgets, and see spending analytics.

Built with React 19 + TypeScript + Vite, Firebase (Authentication + Firestore), MUI v7, and React Hook Form + Zod. The typeface (Anek Latin) is bundled with the app.

## 1. One-time Firebase setup

The app is already wired to the `shopping-management-6a314` Firebase project (see `src/firebase/config.ts`). Two things need to be turned on **in the Firebase console** before the app will work — this only needs to be done once:

1. **Authentication** → go to [Firebase Console](https://console.firebase.google.com/project/shopping-management-6a314/authentication/providers) → *Authentication → Sign-in method* → enable **Email/Password**.
2. **Firestore** → go to *Firestore Database* → **Create database** (production mode, pick any region close to your users).
3. Deploy the security rules in this repo so user data is actually locked down (see below). Until you deploy `firestore.rules`, Firestore defaults to **denying all access**, so nothing will save until this step is done.

### Deploying Firestore rules

```bash
npm install -g firebase-tools   # once
firebase login
firebase deploy --only firestore:rules --project shopping-management-6a314
```

`firestore.rules` enforces that a signed-in user can only ever read/write documents under `users/{their-own-uid}/...` — this is checked server-side, so it can't be bypassed from the browser. It also rejects shopping trips with impossible values (negative totals, a discount larger than the subtotal, etc.) as defense-in-depth beyond the UI validation.

### Password reset emails

"Forgot password" uses Firebase's built-in reset email + a `/reset-password` page in this app that completes the reset. No extra setup needed beyond enabling Email/Password auth above — Firebase sends the email automatically.

## 2. Running locally

```bash
npm install
npm run dev
```

Open the printed local URL. Create an account from the app itself (Register) — there's no seed data.

## 3. Building for production

```bash
npm run build      # runs the TypeScript build, then bundles with Vite
npm run preview     # serve the production build locally to sanity-check it
```

Output goes to `dist/`.

### Deploying (optional, Firebase Hosting)

```bash
firebase deploy --only hosting --project shopping-management-6a314
```

(`firebase.json` is already configured for a single-page app: all routes rewrite to `index.html`.)

## 4. Project structure

```
src/
  firebase/       Firebase app/auth/db initialization
  types/          Shared TypeScript types (User, ShoppingTrip, ShoppingItem, Category, SavedItem, Budget, ShoppingList)
  lib/            Pure logic: calculations.ts (all money math), currency.ts, dateRanges.ts, exportBill.ts, errors.ts
  services/       Firestore CRUD, one file per collection — the only layer that talks to Firestore
  contexts/       AuthContext (who's logged in), DataContext (single source of truth for a user's trips/categories/etc.), ThemeModeContext, ToastContext
  components/     Reusable UI: layout (AppLayout/nav), common (StatCard, ConfirmDialog, EmptyState, GlobalSearch, loading skeletons)
  pages/          One file per route/screen
scripts/
  test-calculations.ts   Unit checks for the money math (run with `npx tsx scripts/test-calculations.ts`)
  smoke-test.mjs         Playwright smoke test of routing/rendering (run with `node scripts/smoke-test.mjs` while `npm run dev` is running)
firestore.rules          Security rules — the real access control for this app
firestore.indexes.json   Firestore composite indexes (currently none required)
firebase.json            Hosting + Firestore deploy config
```

### Why calculations live in one place

`src/lib/calculations.ts` is the *only* place item totals, subtotal, discount, tax, and grand total are computed. Every screen that shows a total (the cart, shopping history, trip details, the dashboard, reports) imports from there, so the numbers can never drift apart from each other. Money math is done in integer cents internally to avoid floating-point rounding bugs.

### Data model (Firestore)

All of a user's data lives under `/users/{uid}/...` so ownership can be enforced with a single rule:

- `users/{uid}` — profile (name, email, currency, default tax %)
- `users/{uid}/trips/{tripId}` — a completed shopping trip, with its items embedded
- `users/{uid}/categories/{id}`
- `users/{uid}/savedItems/{id}` — "My Items", with embedded price history
- `users/{uid}/budgets/{yyyy-mm}` — one doc per month
- `users/{uid}/shoppingLists/{id}` — planning lists, convertible into a trip

## 5. What's implemented

- Email/password auth: register, login (remember me), logout, forgot/reset password, profile (name, currency, default tax %, avatar URL, change password)
- Dashboard: total/month/year spend, trip count, average, last trip, budget progress, quick actions, recent trips
- New/Edit/Duplicate shopping trip with dynamic items, saved-item autocomplete, custom categories/units, fixed or percentage discount, optional tax, other charges, live totals
- Shopping History: search, filters (store, category, date range incl. custom, amount), sorting
- Shopping Details: full bill, edit, delete (with confirmation), duplicate, print, export CSV/PDF
- My Items with automatic price history and current/previous/lowest/highest/average stats
- Categories management (defaults + custom)
- Reports: monthly spending, spend by category (pie), spend by store, date-range presets incl. custom
- Budget: set a monthly amount, progress bar, 85%-used warning, over-budget alert
- Shopping Lists: plan items, mark purchased, convert straight into a new shopping trip
- Global search across trips/items/stores/categories/notes
- Light/dark mode (persisted), responsive layout (mobile cards instead of tables), toasts, confirmation dialogs, loading skeletons, friendly error messages

## 6. Known limitations / good next steps

- Avatar is a pasted image URL rather than a file upload (no Firebase Storage rules were set up for this pass).
- Recurring shopping trips are tagged in the data model (`isRecurring`, `recurringFrequency`) but there's no reminder/"due shopping" UI yet — a natural next feature.
- PDF export uses `jspdf` client-side; for very large bills you may want a server-rendered PDF instead.
