# Adoptly

Animal shelter website with a fast personality quiz that suggests the best-suited animal.
University software systems design project, team of 3.

## Project description

Adoptly lets guests browse pets and take a 2-minute personality quiz. Adopters can
register, save their quiz result, and request a meeting for a pet. Shelter admins manage
listings and answer meeting requests. Registration and request-status emails are sent
automatically.

Actors: Guest, Adopter, Shelter Admin.

## Run it from zero

These steps assume a brand-new computer and that you already have the project folder.

### 1. Install Node.js

Download the **LTS** version from https://nodejs.org and install it with the default options. npm comes with it. You need Node 22 or newer (minimum 20.19).

Close and reopen your terminal, then check:

```
node -v
npm -v
```

Both should print a version number. If you get "command not found", restart the computer and try again.

### 2. Install dependencies

Open a terminal in the project folder and run:

```
npm install
```

This downloads everything into `node_modules/` (takes a minute; never commit that folder).
An `install-scripts` warning about `protobufjs` and `@firebase/util` is expected and harmless.

### 3. Add the Firebase config

Copy the template to `.env.local` in the project root (next to `package.json`):

```
Copy-Item .env.example .env.local    # PowerShell
cp .env.example .env.local           # Git Bash / macOS / Linux
```

Fill in the values Member 1 sent you privately (no quotes). **Never commit `.env.local`** (git already ignores it).

### 4. Run it

```
npm run dev
```

Open the `Local:` address it prints (usually http://localhost:5173). Press `Ctrl+C` in the terminal to stop.
The home page should show **"Firestore: connected ✔"** (dev mode only).
If you change `.env.local`, stop and restart `npm run dev`.

### Other commands

```
npm run build     # production build into dist/
npm run preview   # serve the dist/ build locally
npm run lint      # check the code with oxlint
npm test          # unit tests (vitest)
```

### Common problems

- **`npm` or `node` not found:** reopen the terminal (or restart) after installing Node.
- **Vite says your Node version is unsupported:** install the current LTS from nodejs.org.
- **Port 5173 already in use:** another dev server is running; stop it, or use the new port Vite prints.
- **PowerShell says running scripts is disabled:** run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use another terminal (e.g. Git Bash, cmd).
- **Console says `[firebase] Missing config values`:** `.env.local` is missing, misnamed (e.g. `.env.local.txt`) or has empty values. Fix it and restart `npm run dev`.
- **"Firestore: ERROR ✖ · permission-denied":** the Firestore test-mode rules expired. In the Firebase console → Firestore → Rules, move the date in `timestamp.date(...)` forward and click Publish.

### 5. Log in (and become an admin)

Go to `/register` and create an account. Every new account is an **adopter**.
To make someone an **admin**: Firebase console → Firestore → `users` → their document (id = their uid) → change `role` from `adopter` to `admin`. The app picks it up live, no re-login needed. The **Admin** area is at `/admin`; for anyone else it shows the 404 page.

## Tech stack

React 19 + Vite, React Router 7, Firebase (Auth + Firestore), Chart.js, oxlint, Vitest.
No backend server: the browser talks to Firebase directly.

## Current state

| Area | Status |
|---|---|
| Register / login / logout | Done (real Firebase Auth) |
| Route guards (logged-in only, admin only, guests only) | Done (`src/auth/guards.jsx`) |
| Admin: add, edit, delete pets, list them | Done (`/admin/pets`, `/admin/pets/new`, `/admin/pets/:id/edit`) |
| Admin: meeting requests (view, filter, approve / reject / hold) | Done (`/admin/requests`) |
| Admin: dashboard | Placeholder |
| Catalog, pet page, species, my requests | Placeholder |
| Quiz + result, profile page | Placeholder |
| Emails | Not started |

## How things work (read before coding)

- **Firebase** is initialised once in `src/shared/firebase.js`. Always import from there: `import { auth, db } from '../shared/firebase'`.
- **Auth:** `useAuth()` from `src/shared/AuthContext` returns `{ user, profile, role, loading, login, register, logout }`. `role` is `"adopter"`, `"admin"` or `null` (guest). Wait for `loading` to be false before trusting it.
- **Firestore collections:**
  - `users/{uid}`: `fullName, address, phone, email, role, createdAt`.
  - `pets/{petId}`: `name, species, breed, gender, age, kidsFriendly, activityLevel, aggressionLevel, sociabilityLevel, curiosityLevel, affectionLevel, description, specialNeeds, imageUrls, status, createdAt`. The ids are sequential, taken from `counters/pets`.
  - `meetingRequests/{requestId}` (auto-generated id): `petId, petName, petSpecies, petBreed, petImage, adopterId, adopterName, adopterEmail, phone, preferredDate, preferredTimeSlot, notes, status, createdAt`, plus `adminReason, reviewedAt`.
    - `status` is `pending` (default), `approved`, `rejected` or `on_hold`.
    - `notes` is the adopter's message. `adminReason` is the admin's explanation and can be empty.
    - `adminReason` and `reviewedAt` appear only after an admin saves a decision.
- **Images:** Firebase Storage is not enabled (it needs the paid Blaze plan). Pet photos are shrunk to max 800px JPEG and stored as data URLs right inside the pet document (`imageUrls`, the first one is the cover). Keep them few and small: a Firestore document has a 1 MB limit.
- **Dropdown values** (species, trait levels, statuses) live in `src/shared/PetOptions.js`. Use them instead of typing strings by hand.
- **Firestore is in test mode:** there are no real security rules yet, and the rules expire (see Common problems).
- **Tests** sit next to the code as `*.test.js` (see `src/auth/`).

## Project structure

| Folder | Built by | Routes |
|---|---|---|
| `src/shared/`, `src/auth/`, `src/quiz/`, `src/App.jsx` | Member 1 | `/`, `/login`, `/register`, `/profile`, `/quiz`, `/quiz/result` |
| `src/catalog/` | Member 2 | `/pets`, `/pets/:petId`, `/species`, `/my-requests` |
| `src/admin/` | Member 3 | `/admin/*` (nested routes live inside `AdminPage.jsx`) |

Routes are in `src/App.jsx` and nav links are in `src/shared/Layout.jsx`. Anyone can change any file. When you build a real page, overwrite its placeholder.
