# Climbing Routes app

Expo app (iOS, Android, web) for browsing and searching OpenBeta climbing data, with 3D wall models. Covers the USA. Setup for the whole project is in [docs/setup.md](../docs/setup.md).

## Run

Needs Node 22.13+, 24.3+ or 26+ (Expo SDK 58). Works the same on Mac and Windows.

```
cd mobile
npm install
npx expo start
```

- **Web:** press `w`, or open http://localhost:8081
- **iPhone:** install Expo Go, then scan the QR code with the Camera app. Expo Go must be the version for SDK 58. Phone and computer must be on the same Wi-Fi. If the school network blocks it, run `npx expo login` once, then `npx expo start --tunnel`

Before pushing, run the same checks as CI:

```
npx tsc --noEmit
npx expo lint
npx expo export --platform web
```

There are no automated tests yet, so also try your change on the web and in Expo Go.

There are no standalone builds yet either: the project has no EAS setup (`eas.json`), and everything runs in Expo Go and the browser.

## Configuration

Settings are constants in `src/core/config.ts`. The keys there are public by design: openbeta.io's read-only search key and Supabase's publishable key.

| Constant | What it's for |
| --- | --- |
| `OPENBETA_GRAPHQL_URL` | OpenBeta's GraphQL API, for areas, routes and the map |
| `TYPESENSE_URL`, `TYPESENSE_KEY` | openbeta.io's search server and its read-only key (see Data below) |
| `ROOT_AREA` | The root of the guide, national map and search |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | The team's Supabase project, for accounts, wall models and route lines. Row-level security protects the data, so both can be public. Never put the secret key in the app |
| `LOCAL_DATA_URL` | Where `/author` reads models and saves route lines: the local `data/` folder, through `scripts/viewer/serve.mjs` on port 8765 |

- **Port:** `serve.mjs` takes a port (`node scripts/viewer/serve.mjs 9000`), but the app always looks on 8765, so change `LOCAL_DATA_URL` to match
- **Walls with a model** are the walls with a published model in Supabase. To publish one, see [docs/setup.md](../docs/setup.md#draw-route-lines)

## Drawing routes

The author tool at `/author` draws route lines on a wall's model and saves them to `data/routes/`. It isn't working right now: it loads models from `data/models/`, which was removed when the models moved to Supabase storage. Route lines are drawn in the moderator's review page (`/moderate/<id>`) instead, which saves them to Supabase with the model.

It only exists in development, in a desktop browser. It reads and saves through a small server for the repo's `data/` folder, so run that too, from the repo root:

```
node scripts/viewer/serve.mjs
```

Then open http://localhost:8081/author. Pick a route, click **Draw**, and click holds from the start upward. **Save routes** writes `data/routes/<model>.json`; commit that file to share the lines. To publish a wall with its lines, see [docs/setup.md](../docs/setup.md#draw-route-lines).

## Layout

- `src/app/` screens and navigation (Expo Router). Home, Explore, Navigate, Search and Profile share a bottom bar on phones. At 920 units wide, navigation moves to the top. Focusing the search field opens the full Search tab. The field and the phone input share one query. Explore, Navigate and Search share the area and route pages through the `(explore,map,search)` group, so each opens inside the tab it came from. Each tab's own page is in its own folder, `(explore)`, `(map)` or `(search)`, so a link to `/map` opens Navigate. Every wall opens `walls/`, its wall page (`src/ui/wall/wall-view.tsx`), over the tabs: its 3D model if it has one, or the offer to scan it. `useHrefs()` in `src/ui/nav.ts` picks where a link goes. `scan/` is the full-screen scan flow for a wall without a model, `settings/` the pages behind the gear on Profile, and `moderate/` the moderator's review page for one model, for a laptop browser (`/moderate` itself redirects to Profile, where the lists are). `filters.tsx` is the one Filters sheet every tab shares, and `photo-tips.tsx` the photo advice page
- `src/core/` types, OpenBeta client, search, grades, filters. No React imports, so Node scripts can reuse it (enforced by lint). `database.ts` holds the Supabase table types, written by hand: update it with every migration
- `src/data/` React Query hooks and caching, the Supabase client (`supabase.ts`) and sign-in (`auth.ts`), and what's kept on the device: scans, the upload queue, preferences and filters
- `src/ui/` shared components, with a folder for each screen's parts (`home/`, `wall/`, `scan/`, `profile/`, `settings/`, `review/`, `tips/`). The moderator's Profile is `profile/moderator-dashboard.tsx`, a band of three tabs (Published, Waiting, Walls edited) over their lists, and `review/edit-on-laptop.tsx` is the sheet that opens `/moderate/<id>` on a wide web screen and otherwise says to edit on a laptop (#84). The [style guide](../docs/style-guide.md) covers type, layout and interaction. `kit.tsx` has the display type and card arrows. `MotionPressable` in `motion.tsx` gives buttons, choices, cards, rows, icons and links their hover and press feedback. `HoverShift` moves an arrow or action with its parent. The app reads the device motion setting once through `MotionProvider` and listens for changes. `components.tsx` has the pieces every screen is built from (titles, pill buttons, the round Back and Close, rows, grade pills, placeholders). Pages draw their own top with `top-bar.tsx` instead of the navigation library's header, and `page.tsx` is a whole plain page. A wide browser window gets the tabs as a bar across the top (`top-nav.tsx`)
- `src/constants/` and `src/hooks/` the theme and the light or dark helpers
- `src/viewer/` the 3D wall viewer, on three.js. It needs a browser, so screens show it through the `wall-viewer.tsx` DOM component, which runs in a webview on iOS and Android. `clean-up.ts` there is the moderator's clean-up mode (floating pieces, crop box), loaded only while the mode is on (#84). The trimming itself is `src/core/glb-trim.ts`: it keeps images byte for byte, never moves a vertex and drops the unused ones. The panel is `src/ui/review/clean-up-panel.tsx`
- `src/author/` the route author tool behind `/author`, built on the viewer

## Data

- **Area and route pages:** OpenBeta GraphQL at `api.openbeta.io`, looked up by uuid
- **Wall details:** the team's own description for a wall, from the `wall_details` table in Supabase (`src/data/wall-details.ts`). `useArea` in `src/data/queries.ts` merges it over OpenBeta's text with `src/core/walls.ts`, so the override shows wherever a wall is looked up by itself. The app doesn't read or write the table's `name` column, so every name is OpenBeta's. A moderator edits them on `/moderate/<model id>` (#84)
- **Wall models and route lines:** from Supabase (`src/data/models.ts`). The Wall page shows a wall's newest published version with that version's route lines. New versions and redrawn lines show within 5 minutes. Model files download through `modelUrl()` in `src/core/models.ts`, the one place their location is set. The `/author` tool still uses the local `data/` folder
- **Map:** Navigate starts near Date Wall. Tap the place name to see the surrounding state. The label follows the nearest climbing area as you pan. Zooming in splits an area into its children once they have room on screen, down to single walls (`src/core/map.ts`). On wide screens the map has a list of visible places on the left. Phones show a card for the picked wall. Choose Routes for the full panel (`src/ui/map-panels.tsx`). The phone bar hides until the sheet closes. Area dots zoom in. Pull the route sheet down to keep the wall selected and tap its pin again to clear it. Directions sends the pin to Apple or Google Maps on phones and Google Maps on desktop. Each area loads by uuid the first time the view reaches it. MapLibre draws roads and labels over shaded [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) with elevation contours. See [terrain attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). The base map uses OpenFreeMap. The map is a DOM component (`src/ui/wall-map.tsx`), so it runs in a WebView on phones and works in Expo Go
- **Search** starts with saved areas, walls and climbs. It lists three popular areas separately. Type two or more characters to search the guide or pick Saved only. The saved category and guide category are separate. National results use openbeta.io's Typesense server, using the read-only key from their public website code. It isn't a documented API and the key could change. If it fails, unfiltered name searches still find areas and walls through GraphQL. Route, grade and filtered searches offer a retry
- **Scans:** the camera saves each photo straight into a folder on the phone with a `scan.json` manifest (`src/data/scans.ts`), so nothing is lost offline. A wall's scan card resumes, uploads or deletes it. The upload queue (`src/data/uploads.ts`) runs while the app is open: it waits for sign-in and Wi-Fi (cellular can be allowed in Settings), uploads one photo at a time with retries, picks up after a restart, then marks the capture uploaded for the team PC and deletes the phone's copy. Profile lists each scan's status. The queue doesn't run on the web yet, where a scan only lasts as long as the page (`src/data/scans.web.ts`)
- **Guest Profile** keeps saved and climbed routes in separate, memory-only query entries. Reloading clears them. Signing in shows the account’s own lists. Guest entries never sync.
- **Accounts:** email and password through Supabase, on the Profile tab: sign in, or create an account with a username. Whether Create account works is a setting on the Supabase project (**Allow new users to sign up**). Signed in, Profile lists climbed routes, saved routes and scans (the moderator account gets a dashboard instead, #84), and its gear opens Settings. The project URL and publishable key are in `src/core/config.ts`; see [supabase/README.md](../supabase/README.md)
- **Preferences:** units, light or dark and haptics are kept on the device (`src/data/preferences.ts`), like the cellular switch and the filters, so they apply signed in or out
- **Caching:** OpenBeta responses are cached in memory for a day. Each model version is saved on the device the first time it opens (IndexedDB, in the viewer's webview on phones), along with the wall's model lookup and route lines, so a wall that has opened once opens without signal. A version that downloads but won't open isn't fetched again until someone taps Try again
- **License:** OpenBeta data is CC0. The route page credits OpenBeta

Known data gaps: many routes have no length, bolt count or description. A wall's routes are numbered left to right only when OpenBeta has `leftRightIndex`.

## Experimental guide artwork

The [design study](../docs/experiments/ui/guidebook.md) uses [illustrative covers](../docs/experiments/ui/assets/README.md) and a [USGS relief image](../docs/experiments/ui/navigation.md). Choose a favorite area in Explore or in Settings under Preferences. Each area starts without a photo. Its banner and the personal profile banner are independent. Area and wall bookmarks, the favorite area and custom banners stay on this device, separately for each account and guest. Home always uses the generated Exposure cover.

For a bundled replacement, update `assets/images/canyon.webp` and `assets/images/exposure.webp`. Fraunces and Manrope ship with their licenses in `assets/fonts/`.

Home and desktop Search use the [Date Wall preview](../data/README.md#date-wall-preview). On Home, scrolling turns the model and moves the three numbers along their routes. They stay put between scrolls. The preview also responds to dragging, arrow keys and route selection. Reduced motion skips the scroll effects, camera transitions and line drawing. The stills and traces in `src/ui/home/featured-wall.ts` provide thumbnails and a fallback if WebGL is unavailable. Opening the wall loads the current published model.
