# ClimbingRoutes

A climbing app for outdoor climbers, built on [OpenBeta](https://openbeta.io)'s open climbing data. Search for any route, browse from a region down to a single wall, and see the details you need at the crag.

The goal is to go further than a list of routes: 3D models of real walls, made from phone photos, with every route drawn on the rock so you can find your line from any angle.

USU Computer Science capstone project.

## Status

- **Proof of concept, done.** Phone photos of Date Wall in Logan Canyon became a 3D model that runs on a phone. [Plan and results](docs/poc-plan.md)
- **Milestone 1, done.** The app: search, browse, the map, route pages, and a Wall page with the 3D model. [Summary](docs/milestone-1.md)
- **Milestone 2, done.** Climbers photograph a wall in the app and upload the photos for the team to make into a model. [Plan](docs/requirements.md#photo-capture-and-upload-milestone-2) · [Issues](https://github.com/USU-CSCapstone/ClimbingRoutes/milestone/3)
- **Milestone 3, done.** The team PC makes each upload into a model on its own, the moderator reviews it and draws its routes in the app, and the app opens on a Home page with photo tips. [Issues](https://github.com/USU-CSCapstone/ClimbingRoutes/milestone/4)
- **In progress.** Accounts and profiles: saved and climbed routes, a Profile tab and Settings (#83). [Plan](docs/requirements.md#accounts-and-profiles-83)

## Features

**Now**

- Home opens with an interactive 3D preview of Date Wall. Drag to rotate, pick one of the three mapped routes, then expand to open it on the full wall. Scroll down to turn the model and move the numbers up the lines. Scroll back to reverse both. Other published walls and the scan guide follow
- Search by name or grade, filter by area, wall or route and bookmark places and climbs in the results. An empty search lists saved items and popular climbing areas. Open Search from the bottom bar on a phone or the header field on a wide screen
- Explore by state or area, or choose a favorite climbing area for a custom banner and wall list
- Navigate opens a map of Logan Canyon with a control for the surrounding state. An Explore banner opens the map at the chosen area. Walls group into areas when zoomed out. Pick a wall on the map or in the desktop list, then choose Routes for its full panel. Directions opens the selected wall in a maps app
- Filters for route type, grade and distance, shared by Explore, the map, search and the 3D wall
- Route pages with grade, type, length, bolts, description and first ascent when OpenBeta has them
- A page for every wall, with its routes left to right. A wall with a model opens with it: each route drawn on the rock, numbered to match the route list. Tap a route in the list or its line to select it. Date Wall in Logan Canyon is the first
- Photographing a wall in the app ("Scan this wall"), or uploading photos already taken, with a page of photo tips. The team PC makes the model, and it's published after review
- A moderator account, with a dashboard as its Profile, that reviews each new model in the web app, draws its routes and publishes or rejects it, then edits published walls' lines, gives a wall its own description, and cleans up a model by removing floating pieces or cropping it, and the cleaned model replaces the old one (#84)

**In progress**

- Guest logbook for the current session. Saved and climbed routes stay in memory until reload
- Accounts: create one in the app, save routes and mark them climbed, see your scans on the Profile tab, and Settings for your picture, units, light or dark and privacy

**Planned**

- Grades in the climber's preferred system
- Offline areas for crags with no signal

The full list is in [docs/requirements.md](docs/requirements.md).

## Repo layout

| Path | What's there |
| --- | --- |
| `mobile/` | The app: Expo, Expo Router and TypeScript, for iOS, Android and web |
| `data/routes/` | Route lines saved by the old drawing tool (`/author`), one file per model |
| `data/openbeta/` | Saved OpenBeta responses for the test wall |
| `scripts/` | The team PC worker that makes uploads into models, the RealityScan pipeline, OpenBeta fetch, and the old drawing tool's local server |
| `supabase/` | Backend: database tables and access rules, the seed script and access checks |
| `CLAUDE.md` | Project notes for Claude Code, with `mobile/AGENTS.md` for the app's Expo rules |
| `docs/` | Requirements, architecture, decisions and project notes |
| `.github/` | CI |

## Getting started

Needs Node 22.13+, 24.3+ or 26+.

```
cd mobile
npm install
npx expo start
```

Press `w` for web, or scan the QR code with Expo Go (SDK 58) on a phone on the same Wi-Fi. The app already points at the team's backend, so there's nothing else to set up to browse.

Everything else, including the backend, the route drawing tool and making wall models on the team PC, is in [docs/setup.md](docs/setup.md).

## Data

Route and area data comes from [OpenBeta](https://openbeta.io) and is CC0. Coverage is uneven: length, bolts and descriptions are often missing. To fix or fill in a route, edit it on openbeta.io; the app shows OpenBeta's data, so the fix shows up here too. Details in [docs/openbeta.md](docs/openbeta.md).

Published wall models and their route lines come from the team's Supabase project ([ADR 0006](docs/adr/0006-supabase-backend.md)). The files in [data/](data/README.md) are from the old route drawing tool, which doesn't work since the models moved to Supabase; routes are drawn in the moderator's review page now.

## Docs

- [Setup](docs/setup.md): running every part of the project
- [Requirements](docs/requirements.md): what we're building and why
- [Architecture](docs/architecture/README.md): how the pieces fit, today and planned
- [Data](data/README.md): the models and route files in the repo, and their formats
- [OpenBeta data](docs/openbeta.md): how the app uses the API, and known gaps
- [Capture checklist](docs/capture-checklist.md): photographing a wall
- [Camera test](docs/camera-test.md): Expo's camera against the phone's own, for Milestone 2 (#48)
- [Backend](supabase/README.md): tables, access rules and how to set up a new project
- [Decisions](docs/adr/): architecture decision records
- [Proof of concept](docs/poc-plan.md) and [Milestone 1 summary](docs/milestone-1.md)
- [Work agreement](docs/work-agreement.md): how the team works

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md).

## License

The code doesn't have a license yet; the team is still choosing one. Until then, ask before reusing it. OpenBeta's data is CC0.
