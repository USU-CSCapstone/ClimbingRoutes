# Requirements

ClimbingRoutes is a climbing guide app for outdoor climbers. It's built in two phases:

1. **A climbing guide.** Search, browse and read route information from OpenBeta, on iOS, Android and web
2. **3D walls.** Photogrammetry models of real walls with each route drawn on the rock

There are two main parts to the project. Part 1 is climbing app with data/guide. Part 2 is the 3d models, and the viewer.

## Users

Outdoor climbers, starting with single-pitch sport climbers. Boulderers come later.

## Part 1: climbing guide

### Must have

- **Search:** find any route or area by name. Results show name, grade, type and where it is
- **Browse:** move from a region down through areas and crags to a single wall. Areas above the walls share one page listing their sub-areas; a wall opens its wall page
- **Wall page:** the same for every wall: its facts and grades, a large card that opens it in 3D, or offers a scan when it has no model, then its routes numbered left to right, like a guidebook topo, when OpenBeta provides the order. Each route opens its route page
- **Route page:** name, grade, type, length, bolts, description and first ascent when OpenBeta has them, with a breadcrumb back up to the wall. OpenBeta is credited
- **Platforms:** iOS, Android and web from one codebase. Coverage starts with the USA
- **Usable at the crag:** works one-handed, keeps controls at the bottom, stays readable in direct sun

### Should have

- Saved routes (done, with accounts: see Accounts and profiles) and recently viewed
- Filtering by grade, type and distance (done), and grades shown in the climber's preferred system (YDS, French, V-scale)
- **Offline:** download an area and use it with no signal. iOS and Android only; the web version stays online
- Nearby crags and a map, using OpenBeta coordinates (done: the map, and the distance filter)

## Part 2: 3D walls

- Tapping a wall in Explore or search opens its wall page, whose 3D card opens the model fullscreen. A route page links to the route on the model (#85)
- **Map panels:** tapping a wall on the map opens its panel, down the left on wide screens and over the bottom half on phones: its facts, View in 3D or Scan this wall, a link to its wall page, and its routes. Tapping an area lists its walls and sub-areas, and the map moves to whatever is picked (#62)
- Routes are drawn as lines on the rock, numbered to match the route list
- Tapping a route in the list moves the camera to it. Tapping a line selects that route
- The camera stays within a front arc of the wall, because the model has no back side
- Models download with their area for offline use
- **Made by the team for now.** We photograph a wall, process it on the team PC with RealityScan ([ADR 0001](adr/0001-photogrammetry.md)), draw its routes, and publish it to the backend ([ADR 0006](adr/0006-supabase-backend.md)). Capture steps are in the [capture checklist](capture-checklist.md)
- **Captured in the app.** Photos taken in the app upload for the team PC to process. The moderator account reviews each model, draws its routes and publishes or rejects it. A wall's page shows its 3D model once one is published

### Moderator tools (#84)

- **Published walls:** `/moderate` lists them under the review queue, each at its newest published version and sorted by name, like "v2 · 9 of 12 routes drawn". A row opens the wall's review page, where its route lines can be edited. Saved lines go live at once, with no draft, and reach everyone within about 5 minutes
- **Wall details:** on a wall's review page, "Edit name and description" opens a form for the team's own name and description. They replace OpenBeta's text for that wall; an empty field shows OpenBeta's, and "Use OpenBeta's" clears both. A name is up to 200 characters, a description up to 4000
- **Where the new name shows:** wherever a wall is looked up by itself: its area page, 3D wall page, Home's wall list, the moderator pages, Saved headings, Scans, Settings downloads and the scan start page. Routes saved or climbed afterwards record the new name; earlier ones keep the name they were logged with
- **Clean up a model:** on a wall's review page, "Clean up" beside "Whole wall" opens a panel with two tools. "Floating pieces" marks any part of the mesh not joined to the biggest part; "Mark all" selects them, and a click toggles one. "Crop box" is a switch with six sliders, up to 45% off each side. The panel's footer shows the triangles removed, warns which route lines sit over removed rock, and has Save, Undo, Reset and Cancel
- **Saving a clean-up:** Save trims the file in the browser and uploads it as the wall's next version (highest existing + 1). If that number is taken at save time, the save moves to the next free one, up to 5 tries, so a cleaned model can get a later number than the button showed and numbers can have gaps. Saving doesn't depend on how long the page has been open. It is added waiting for review, with the same source scan, and every saved route line is copied to it. The moderator then publishes it with "Approve and publish". The old version stays stored and a published file never changes. Clean up is refused while route lines have unsaved changes, because only saved lines are copied. Cleaning a model that is still waiting leaves the old one in the queue; the moderator rejects it by hand
- **Profile tiles:** the moderator's Profile shows "Models published" (models this account approved and published) and "Route lines drawn" (lines it first created, each route counted once per wall, so copied lines don't raise it) above the lists. Other accounts see nothing new
- **Limits:**
  - A renamed wall shows OpenBeta's name in search, on the map, in breadcrumbs and in its crag's wall list, and the new name once opened
  - A new name can take up to 5 minutes to reach other devices
  - A moderator can replace an OpenBeta description but not hide it
  - The form doesn't warn about unsaved text when leaving
  - If a newer scan already waits and the moderator publishes a cleaned older version, then publishes the newer scan, climbers see whichever has the higher version number
  - Each published clean-up keeps the old file in storage (12 to 36 MB each)
  - A crop edge is jagged at triangle size, and the sliders work by mouse or touch only
  - Copied route lines are credited to the moderator who cleaned, not who drew them
  - If the team PC adds a model to the same wall while a clean-up is saving, the cleaned version can end up with no file. It shows "Couldn't open the model file" and must be rejected and cleaned again. The full fix is a change to the team PC worker (add the row before uploading) (#84)
  - Editing needs the `wall_details` migration applied to the live project. Until then the form doesn't open: "Edit name and description" loads the wall's current details first, and if that fails a red line under the button says so. Wall pages still show OpenBeta's text

### Accounts and profiles (#83)

An account is optional: everything in the guide works signed out.

- **Create account:** a username, an email and a password, in the app. Usernames are unique, 3 to 20 lowercase letters, numbers or underscores
- **Save and Climbed:** a route's card on the 3D wall has a bookmark that saves it and "Climbed it", which marks it climbed today. The day can be changed afterwards, or the climb removed. The wall's route list marks both
- **Profile tab:** three lists. Climbed: the routes by day, with how they spread across the grades. Saved: routes under the wall each is on. Scans: every scan sent and where it is, how many walls are in 3D because of them, and the reviewer's reason for any that weren't used
- **Settings:** opened by the gear on Profile. Edit your picture (a photo, or your first letter on a color you pick) and username; change your email or password; choose feet or meters, light or dark, and haptics; see and remove the 3D walls kept on the device; privacy settings, with a download of your routes and deleting your account; the privacy policy and the terms; and sign out. Preferences are kept on the device
- Profiles are private. Nobody sees another account's lists, the moderator included

### Photo capture and upload (Milestone 2)

Climbers scan a wall themselves in the app, and the photos go to the team to be made into a model. Milestone 2 covered capturing and uploading. Milestone 3 added the worker on the team PC that makes each upload into a model with nobody at the PC, and the moderator's review page.

- **Scan this wall:** a wall page with no model has a scan card where the 3D card would be, and an unfinished scan can be picked up again (#49). The scan starts by asking whether to take the photos in the app or upload photos already taken. Only uploading works on the web
- **Guide:** before the in-app camera, three swipeable cards from the capture checklist and a photo target from the wall's size (#50). Advice for photos taken outside the app, light included, is on the photo tips page (#72), linked from Home, the upload screen and Profile
- **Guided camera:** the back 1x lens, a photo count with a bar that turns from red through yellow to green as it nears the target, and "step right" prompts, with each photo saved as it's taken (#51)
- **Upload and review:** uploads go straight to picking photos from the phone's library or the computer, several at once, with a pointer to the photo tips page. Picked photos are kept as they are, HEIC and EXIF included. Both ways then share a review: a grid of the photos, each opening full screen to look at or delete, and more photos from the same place, "Take more" with the camera or "Add more" from the picker, so a scan never mixes the two. Upload needs at least 7, 10 or 16 photos for a small, medium or large wall, and 10 for uploads, which don't ask the size (#52)
- **Upload:** one photo at a time, on Wi-Fi by default, carrying on after a restart (#45). Photos go to Supabase storage under the climber's account, so an upload waits until they're signed in (#43). The upload queue only runs on phones so far: on the web, photos can be picked and reviewed but not sent yet
- **Processing:** a worker on the team PC picks up each scan, runs RealityScan and puts the model up for review (#46, #66). Photos are deleted from the phone once they're uploaded, and from Supabase and the team PC once the model is made (#45, #47)
- **Stays in Expo Go,** so the camera is `expo-camera`. #48 compares its photos with the phone's own camera ([camera-test.md](camera-test.md))

## Technical approach

- **App:** Expo with Expo Router and TypeScript, in `mobile/`. Data loading and caching use React Query. Screens get data through `src/data/` and never call the network directly, so offline storage can be added later without changing them
- **Route data:** the OpenBeta GraphQL API. It's free, needs no key, and the data is CC0. See [openbeta.md](openbeta.md)
- **Search:** openbeta.io's own search server. If it fails, the app falls back to GraphQL area search, which can't find routes
- **3D:** plain three.js in an Expo DOM component, the same code on web and in a webview on phones ([ADR 0004](adr/0004-wall-viewer.md))
- **Model pipeline:** `scripts/realityscan/run.reproject.ps1` runs RealityScan, then `glb-finish.mjs`, `glb-texture.mjs` and `level.mjs`, to produce a single GLB per wall ([ADR 0005](adr/0005-wall-model-format.md))
- **Backend:** Supabase for accounts, the model list, route lines and model files, with access enforced in the database ([ADR 0006](adr/0006-supabase-backend.md))
- **Team setup:** one developer on a Mac and one on Windows, both with iPhones. Everything has to work from Windows, in the browser and in Expo Go

How the pieces connect is in [architecture](architecture/README.md).

## What the proof of concept showed

- 16 overlapping phone photos were enough for a usable wall model, processed in about 4 minutes
- Texturing the full-detail mesh before simplifying keeps the texture sharp on a 300k–1M triangle model
- An 8K texture saved as JPEG gives a 12 MB model that runs at 60 fps on an iPhone and looks clearly sharper than 2K. Saved as PNG, the same model is 40 MB with no visible gain
- Preview-quality reconstructions are too rough to judge. Normal quality is the minimum
- Every reconstruction has its own coordinate system, so route lines only line up with the exact model they were drawn on

## Assumptions

- Many crags have no cell signal
- OpenBeta is the only open source of route data; Mountain Project's API is closed. Coverage is uneven, and length, bolts and descriptions are often missing
- 3D reconstruction does not run on the phone
- Walls are photographed from the ground, so detail falls off near the top

## Open questions

- **Search access.** The openbeta.io search server isn't a documented API, and its read-only key comes from their website code. Should we ask OpenBeta for access, or build our own index from their data export?
- **Model size.** 300k, 1M or 8M triangles? Should we offer a lighter version on slow connections?
- **3D on phones.** Is the webview viewer smooth enough on older phones, with 8K textures?

## Success criteria

- A new user finds a named route by search and opens its page within 30 seconds
- Search, area pages and route pages work on iOS, Android and web
- A downloaded area works in airplane mode
- On a team-made model, a climber who knows the wall can identify every route's start and finish
- A wall model is 15 MB or less and runs at 30 fps or more on the team's iPhones

## Later

- Boulders, with full walk-around models
- AR: preview a wall model on a table, or overlay routes on the real wall
- Measurements from the model, such as route height and overhang angle
- Gaussian splatting for more realistic views
- Leaderboards and beta videos
- Community uploads with moderation
