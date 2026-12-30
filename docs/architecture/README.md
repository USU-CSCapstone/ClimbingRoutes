# Architecture

How the pieces fit today, how the app's code is organised, and the pipeline that turns a climber's photos into a 3D wall. The reasons behind each choice are in the [decision records](../adr/).

## Today

```mermaid
flowchart LR
  OB["OpenBeta GraphQL<br/>api.openbeta.io"]
  TS["openbeta.io search<br/>(Typesense)"]
  OFM["OpenFreeMap<br/>map tiles"]
  SB["Supabase<br/>accounts, scans, wall models, route lines"]
  App["Expo app<br/>iOS · Android · web"]
  PC["Team PC worker<br/>scripts/captures + RealityScan"]

  OB -->|"areas, routes, map areas"| App
  TS -->|"search"| App
  OFM -->|"map tiles"| App
  SB -->|"published models, route lines, sign-in, saved and climbed routes"| App
  App -->|"scan photos, and the moderator's route lines and decisions"| SB
  SB -->|"uploaded scans"| PC
  PC -->|"models for review"| SB
```

- **Route and area data** comes live from OpenBeta, looked up by uuid. The team's own wall descriptions are read from Supabase and laid over OpenBeta's text. Search uses openbeta.io's own search server and falls back to GraphQL area search ([ADR 0003](../adr/0003-openbeta-data.md), [openbeta.md](../openbeta.md))
- **Wall models and route lines** are published in the team's Supabase project, and the app loads them from there ([ADR 0006](../adr/0006-supabase-backend.md))
- **Scans** are photos of a wall taken or picked in the app. They upload to Supabase from the phone, one photo at a time
- **Models** are made on the team PC. A worker (`scripts/captures/`) checks Supabase every minute, and for each uploaded scan runs RealityScan through `scripts/realityscan/run.reproject.ps1` and puts one GLB up for review ([ADR 0001](../adr/0001-photogrammetry.md), [ADR 0005](../adr/0005-wall-model-format.md), [the worker's README](../../scripts/captures/README.md))
- **Review and route lines** happen in the app, in the moderator's section (`/moderate`, for a laptop browser). The moderator draws each route's line on the model, and publishes or rejects it. Lines are saved in Supabase with the model version they were drawn on. Published walls are listed there too, so their lines can be edited, and a moderator can give a wall its own description (#84). A moderator can also clean up a model there (#84): the browser removes floating pieces or crops the mesh (`src/core/glb-trim.ts`), uploads the result to `review/` as the wall's next version and copies the saved route lines to it. The new version replaces the old one. If the old one was published, the new one is published at once, with the same step as Approve, and climbers get it because they always load the newest published version. The old published row and file stay as history but leave the moderator's lists. If the old one was unpublished, its row, lines and review file are deleted once the new one is in. A published model can't be cleaned up while the wall has a newer version that isn't rejected, since the clean-up would outrank it. For the same reason, a waiting model can't be approved while the wall has a newer published version. A size check on the uploaded file guards against the team PC's worker overwriting it. The team PC otherwise isn't involved
- **The guest logbook** uses separate React Query keys in memory. Guest route bookmarks and climb dates clear on reload. Area and wall bookmarks, the favorite area and cover images persist on-device under separate guest and account keys. The app reads the signed-in lists using the account ID.
- **The backend** is Supabase: accounts with one moderator, profiles, saved and climbed routes, the scan queue, the wall model list, route lines, wall descriptions, and files, with access rules in the database ([supabase/README.md](../../supabase/README.md))
- **The older drawing tool,** `/author`, saved lines to [`data/routes/`](../../data/README.md) through `scripts/viewer/serve.mjs`, and `npm run seed` published them. Neither works since the models left `data/models/` for Supabase storage

## App code

All app code is in `mobile/src/`. Arrows point from a folder to what it imports.

```mermaid
flowchart TD
  app["src/app<br/>screens and navigation (Expo Router)"]
  author["src/author<br/>route author tool, /author (development only)"]
  ui["src/ui<br/>shared components, each screen's parts, map"]
  data["src/data<br/>React Query hooks, caching, Supabase client and sign-in, scans and uploads"]
  viewer["src/viewer<br/>three.js wall viewer"]
  core["src/core<br/>types, OpenBeta client, search, grades, filters, walls"]

  app --> author
  app --> ui
  app --> data
  app --> core
  author --> viewer
  author --> core
  ui --> data
  ui --> viewer
  ui --> core
  data --> core
  viewer --> core
```

- `src/core` is plain TypeScript with no React, so Node scripts can share it. Lint enforces this
- Screens get data only through the hooks in `src/data`, never from the network directly, so offline storage can be added there later ([ADR 0002](../adr/0002-expo-app.md))
- three.js and MapLibre need a browser, so the wall viewer (`src/viewer/wall-viewer.tsx`), the bundled Date Wall preview (`src/viewer/route-preview.tsx`) and the map (`src/ui/wall-map.tsx`) are Expo DOM components. They render as-is on the web and in a webview on iOS and Android ([ADR 0004](../adr/0004-wall-viewer.md))
- `src/hooks` and `src/constants` hold the theme and color-scheme helpers

More on each folder in the [app README](../../mobile/README.md#layout).

## The scan pipeline

![The pipeline: climbers scan a wall in the app, photos upload to Supabase, the team PC turns them into a model, the author tool adds route lines, and a server publishes the 3D wall back to the app](PipelineDiagram.png)

The pipeline for climbers scanning walls themselves, as it was planned, and where each step stands:

| Step | Status |
| --- | --- |
| OpenBeta and map tiles into the app | Built. Roads and labels come from OpenFreeMap on OpenStreetMap data. The DOM map shades AWS Terrain Tiles and draws contours locally |
| 1 · Scan in the app, upload on Wi-Fi to Supabase | Built (Milestone 2). Uploads run on phones only so far: the web can pick photos but not send them |
| 2 · Team PC pulls the scan | Built: the worker in `scripts/captures/` claims each uploaded scan and downloads it |
| 3 · Team PC makes the wall model | Built: the worker runs RealityScan on its own. It can still be run by hand ([setup](../setup.md#make-a-wall-model)) |
| 4 · Author tool draws route lines and publishes them | Built as the moderator's review page in the app (`/moderate`), which draws the lines and publishes or rejects the model. It replaced the `/author` tool in the picture |
| 5 · Server sends 3D walls to the app | Built: Supabase serves published models and their route lines |

What's still ahead is in [requirements](../requirements.md): offline areas, grades in the climber's preferred system, and the ideas under Later.
