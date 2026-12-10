# ClimbingRoutes

A climbing guide app for outdoor climbers, built as a USU Computer Science capstone by Ryan Lewalski and Ethan Hunt.

## The project

It has two parts:

1. **A guide.** Search, browse from a state down to a single wall, a map, and route pages, all on [OpenBeta](https://openbeta.io)'s open route data (CC0). It covers the USA and runs on iOS, Android and the web from one Expo codebase
2. **3D walls.** Models of real walls made from phone photos, with each route drawn on the rock. A climber photographs a wall in the app ("Scan this wall"), the photos upload to Supabase, a worker on the team's Windows PC runs RealityScan on them, and the moderator account reviews the model, draws its route lines and publishes it in `/moderate`. The wall's page then opens with the model

An account is optional. Signed in, a climber gets saved and climbed routes, their scans, and Settings.

The app is used at the crag: one hand, big tap targets, readable in direct sun, and often no signal.

Read more before a bigger change:

- [docs/requirements.md](docs/requirements.md): what's being built and why
- [docs/architecture/README.md](docs/architecture/README.md): how the pieces connect
- [docs/adr/](docs/adr/): the decisions, and the rules that came from them
- [docs/setup.md](docs/setup.md): running each part
- [supabase/README.md](supabase/README.md): tables, who can do what, and the access checks

## Repo layout

| Path | What's there |
| --- | --- |
| `mobile/` | The app: Expo SDK 58, Expo Router, TypeScript, React Query |
| `supabase/` | Migrations, the seed script and the access checks |
| `scripts/captures/` | The team PC worker that turns uploaded photos into a model |
| `scripts/realityscan/` | The RealityScan run and the GLB clean-up steps |
| `data/` | Route lines and a saved OpenBeta response, for the old `/author` tool |
| `docs/` | Requirements, architecture, decision records, setup |

`mobile/`, `supabase/` and `scripts/captures/` are separate npm packages, each with its own lockfile. Run npm inside the one you're changing. Nothing installs at the repo root.

## Checks

From `mobile/`, before calling any app change done:

```
npx tsc --noEmit
npx expo lint
npx expo export --platform web
```

CI runs the same three on Node 22. There are no automated tests, so also try the change in the browser at a phone size, and say what still needs a look on a real phone in Expo Go.

To preview, `.claude/launch.json` has `app` (the Expo dev server, port 8082). `data` (port 8765) only serves the old `/author` tool.

## App rules

Expo's own rules are in the imported file at the bottom. On top of those:

- **`src/core/` is plain TypeScript.** No React, React Native or Expo, and no `@/` imports: files there import each other by relative path. Lint enforces it, so Node scripts can share the code
- **Screens get data only through hooks in `src/data/`,** never from the network directly
- **Files in `src/app/` are routes and stay thin.** The parts of a screen go in `src/ui/<feature>/`
- **Stay inside Expo Go.** A library with native code that Expo Go doesn't include needs a decision record first
- **DOM components.** The 3D viewer, the map and the author tool are `'use dom'` files, because three.js and MapLibre need a browser. Their props must be plain data, their callbacks arrive asynchronously, and each one's `dom` prop spreads `DOM_WEBVIEW` from `src/ui/dom.ts` (the Android fix). Native screens import `viewer/wall-viewer.tsx`, never `viewer/viewer.ts`, so three.js stays out of the native bundle
- **Platform differences** go in a `.web.ts` or `.web.tsx` file beside the native one, with the same exports (see `data/scans.ts` and `data/scans.web.ts`)

## Conventions in the code

- `AppText` (`src/ui/text.tsx`) instead of `Text`, and colors from `useTheme()`, never hard-coded, so light and dark both work
- `Spacing` and `TapTarget` from `src/constants/theme.ts`. Anything tappable is at least 56 high
- Every haptic goes through `src/ui/haptics.ts`, so the Settings switch silences all of them
- Links to area and climb pages come from `useHrefs()` in `src/ui/nav.ts`, so the page opens inside the current tab
- The React Compiler is on. Don't add `useMemo`, `useCallback` or `React.memo`
- Settings are constants in `src/core/config.ts`, not a `.env`. The keys there are public by design
- A file that uses `localStorage` starts with `import 'expo-sqlite/localStorage/install'`, which provides it on phones
- A query that should still open with no signal is wrapped in `deviceCached()` from `src/data/device-cache.ts`
- Comments and docs use plain words and short sentences, and say why rather than what. Match that

## Backend

Supabase, with the access rules in SQL. A schema change is four files that move together:

1. A new file in `supabase/migrations/`. Never edit one that's already applied
2. `mobile/src/core/database.ts`, the table types, written by hand
3. `supabase/tests/rls-check.mjs`, with checks for the new rules
4. The "Who can do what" table and test plan in `supabase/README.md`

- Don't change the live project (data, auth settings, or applying a migration) unless asked in that conversation. Reading published data is fine
- `npm run check` in `supabase/` needs the accounts in a git-ignored `.env`, so it's usually run by the team
- The secret key (`sb_secret_…`) belongs only in the team PC's `.env`. Never in the app or the repo

## Traps

- **`/author` and `npm run seed` don't work.** Both read models from `data/models/`, which was removed when models moved to Supabase storage. Route lines are drawn in `/moderate` now
- **Scans on the web** are kept in memory and can't be uploaded. The upload queue only runs on phones
- **`scripts/realityscan/` and the capture worker only run on the team PC** (Windows, RealityScan, the secret key). They can't be tried on a development machine
- **Windows:** `npm install` strips the `libc` fields from `mobile/package-lock.json`. Check the lockfile diff after any install, or use `npm ci` when no dependency changes
- **Lint errors that make no sense:** delete `mobile/.expo/cache/eslint` and run it again
- **"Unable to find the 'DomWebView' view"** in development is harmless

## Docs

When a change makes a doc wrong, fix the doc in the same change. The ones that describe the current state are `README.md` (Status and Features), `mobile/README.md`, `docs/requirements.md`, `docs/architecture/README.md`, `docs/setup.md` and `supabase/README.md`.

Decision records are never edited. A change that goes against one needs a new record that supersedes it ([docs/adr/README.md](docs/adr/README.md)).

## Working in the repo

Branch from `main` with a short name for the work, keep each pull request to one change, and link its issue ([CONTRIBUTING.md](CONTRIBUTING.md)).

@mobile/AGENTS.md
