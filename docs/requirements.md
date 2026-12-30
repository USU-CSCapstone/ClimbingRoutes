# Requirements

ClimbingRoutes is a climbing guide app for outdoor climbers. It's built in two phases:

1. **A climbing guide.** Search, browse and read route information from OpenBeta, on iOS, Android and web
2. **3D walls.** Photogrammetry models of real walls with each route drawn on the rock

There are two main parts to the project. Part 1 is climbing app with data/guide. Part 2 is the 3d models, and the viewer.

## Users

Outdoor climbers, starting with single-pitch sport climbers. Boulderers come later.

## Part 1: climbing guide

### Must have

- **Search** for a route or area by name. A grade search checks a bounded set of routes. Results show name, grade, type and location. Choose the Search tab on a phone or focus the search field in the desktop header. Both open the full search page with saved places and routes, followed by popular climbing areas
- **Browse:** move from a region down through areas and crags to a single wall. Areas above the walls share one page listing their sub-areas; a wall opens its wall page. Explore can feature a favorite area and the photo you choose for it
- **Wall page:** the same for every wall: its 3D model, which loads when the page opens, or the offer to scan it when it has no model, with its facts, grades and routes numbered left to right, like a guidebook topo, when OpenBeta provides the order. Picking a route lights its line and opens its row, with Details for the rest
- **Route page:** name, grade, type, length, bolts, description and first ascent when OpenBeta has them, with a breadcrumb back up to the wall. OpenBeta is credited
- **Platforms:** iOS, Android and web from one codebase. Coverage starts with the USA
- **At the crag**, the guide works one-handed, keeps phone navigation at the bottom and stays readable in direct sun

### Should have

- Saved routes (done, with accounts: see Accounts and profiles) and recently viewed
- Filtering by grade, type and distance (done), and grades shown in the climber's preferred system (YDS, French, V-scale)
- **Offline:** download an area and use it with no signal. iOS and Android only; the web version stays online
- Nearby crags and a map, using OpenBeta coordinates (done: the map, and the distance filter)

## Part 2: 3D walls

- Tapping a wall in Explore, search or the map's panel opens its wall page, where the model loads straight away. On taller phones a wall with a model opens full screen. All routes shows the list. The expand button returns to the full model. A route page links to the route on the model (#85)
- **Navigate** opens the map near Date Wall. On a phone, tap a wall marker to show its card and tap the card to open the wall. Wide and landscape screens show a list beside the map. Pick a wall there or on the map. Choose Routes for the full panel with facts and climbs. It replaces the list or covers the lower half of the map on a portrait phone. The phone navigation bar hides while the sheet is open. Tap an area to zoom to its children. The label follows the nearest climbing area. Tap the label to see the state. Pull the route sheet down to keep the selection or tap the wall pin again to clear it. Directions opens a maps app at the wall
- Routes are drawn as lines on the rock, numbered to match the route list
- Tapping a route in the list moves the camera to it. Tapping a line selects that route
- The camera stays within a front arc of the wall, because the model has no back side
- Models download with their area for offline use
- **Made by the team for now.** We photograph a wall, process it on the team PC with RealityScan ([ADR 0001](adr/0001-photogrammetry.md)), draw its routes, and publish it to the backend ([ADR 0006](adr/0006-supabase-backend.md)). Capture steps are in the [capture checklist](capture-checklist.md)
- **Captured in the app.** Photos taken in the app upload for the team PC to process. The moderator account reviews each model, draws its routes and publishes or rejects it. A wall's page shows its 3D model once one is published

### Moderator tools (#84)

- **Published walls:** the Published tab on Profile lists them, each at its newest published version, like "v2 · 9 of 12 routes drawn". There is no separate review queue page: `/moderate` sends the moderator to Profile. A row opens the wall's review page, where its route lines can be edited. Saved lines go live at once, with no draft, and reach everyone within about 5 minutes
- **Drawing a route:** on the review page, the left column is only the route list. Picking a route floats a one-row pill at the bottom middle of the 3D model: the route's badge, name and status, a draw switch, Undo, Clear, a trash icon to delete a saved line, Save line, and an X to close. Clearing a drawing, or undoing back to the saved line, doesn't count as unsaved
- **Wall description:** on a wall's review page, a moderator edits the team's own description for the wall, up to 4000 characters. It replaces OpenBeta's description; an empty field shows OpenBeta's, and "Use OpenBeta's" reverts it. Moderators don't change a wall's name: the app no longer reads or writes `wall_details.name`, and the column stays, unused
- **Where the description shows:** wherever a wall is looked up by itself, such as its area page and 3D wall page
- **Review page header:** `/moderate/<id>` has a slim grey bar instead of the header: a back arrow, the wall name with its version, and a status chip. Back returns to the page that opened the review (Profile or the wall page), and to Profile if there was none
- **Clean up a model:** on a wall's review page, "Clean up" beside "Whole wall" opens a panel with two tools. "Floating pieces" marks any part of the mesh not joined to the biggest part; "Mark all" selects them, and a click toggles one. "Crop box" is a switch with six sliders, up to 45% off each side. Each of the crop box's six faces has a ball to drag that side, in step with the sliders; a drag is one Undo step and stops at 45%. Focus a slider and use the arrow keys for 1% steps, Page Up or Page Down for 10%, or Home and End for the limits. The panel's footer shows the triangles removed, warns which route lines sit over removed rock, and has Save, Undo, Reset and Cancel
- **Saving a clean-up:** Save trims the file in the browser and uploads it as the wall's next version (highest existing + 1). It replaces the model. If that number is taken at save time, the save moves to the next free one, up to 5 tries, so a cleaned model can get a later number than the button showed and numbers can have gaps. Saving doesn't depend on how long the page has been open. The new version has the same source scan, and every saved route line is copied to it. It is a new row because a version's file never changes. If the cleaned model was published, the new version is published straight away, the same as "Approve and publish", and climbers get it because they always load the newest published version. The old published row and file stay as history but leave every moderator list. If it was waiting for review, its row, lines and review file are deleted once the new one is safely in. After saving, the page moves to the new version. Clean up is refused while route lines have unsaved changes, because only saved lines are copied
- **Clean-up of a published model blocked by a newer version:** a published model's clean-up becomes the wall's newest version, so it would hide a newer scan still waiting for review. So when the wall has a newer version that isn't rejected, the Clean up panel says why and Save stays off. A waiting one reads "v5 of this wall is waiting for review. Approve or reject it first, then clean up the newest version." A published one says to open that version and clean it instead. The save checks again before it starts and once more just before publishing, in case a version arrived meanwhile; then nothing is saved. A model still waiting for review is never blocked, because its clean-up takes its place in the queue
- **Approve blocked by a newer published version:** climbers get a wall's newest published version, so approving a waiting version older than a published one would change nothing for them. The review page checks this when it opens. While such a version exists, the decision panel says so, for example "v6 of this wall is newer and published, so approving v4 wouldn't change what climbers see. Reject this one, or open v6 to edit it.", and "Approve and publish" stays off. Reject still works. Approve also stays off while the check loads or if it fails, with the error shown. Approving checks once more just before publishing and then changes nothing. A newer version that only waits for review doesn't block it: approving the older one shows it now, and approving the newer one later takes over
- **Moderator Profile:** the moderator account's Profile is a dashboard, not the three lists (#84). The dark band shows a "Moderator" badge, "Since <Month Year>" and three numbers that work as tabs: Published, Waiting and Walls edited. It opens on Waiting while anything is queued, otherwise on Published
  - **Published:** a bar chart labelled "Walls you published", then the published walls list. Each wall counts once, on the date of its first publish, so a clean-up that is published again doesn't add to it. The list is sorted by first publish, newest first. Replaced versions are hidden. By week and By month show the last 6; All time is a running total by month, and by year after 12 months. Each wall row shows a progress bar and Edit
  - **Waiting:** "Waiting for review (N)", each model waiting, with one row per model
  - **Walls edited:** one row per wall, with what changed ("Description", "3 lines") and when. A wall counts if this account saved its description last or has any route line on it, drawn or carried over by a clean-up. Lines on replaced versions are ignored
  - Regular accounts see their usual Profile. Settings has no "Moderator tools" entry; the moderator reaches review from these tabs and the Edit button on a wall page with a model
  - Settings hides "Scans and downloads" for the moderator account, because it isn't for climbing. `/settings/downloads` sends the moderator to Settings
- **Edit button:** the 3D wall page shows Edit to the moderator, and the dashboard rows have it too. It opens `/moderate/<model id>` only on the web at 900 px wide or more. On a narrower screen, or in the phone app, a sheet says to edit on a laptop. In a phone browser it shows the link with Copy link. In Expo Go it says where to find the wall (Profile, Your walls), with Close only
- **Limits:**
  - A new description can take up to 5 minutes to reach other devices
  - A moderator can replace an OpenBeta description but not hide it
  - The form doesn't warn about unsaved text when leaving
  - Each clean-up of a published model keeps the old file in storage (12 to 36 MB each)
  - A crop edge is jagged at triangle size
  - Copied route lines are credited to the moderator who cleaned, not who drew them
  - "Walls edited" misses a wall cleaned before it had lines, and a wall whose description another account saved later. Its "lines" date can be a clean-up's time, because clean-ups copy lines under the account that made them
  - A dropped crop ball can snap back after 0.5 seconds if the page refuses the change, such as while saving. The scroll wheel doesn't zoom over a ball
  - The phone app sheet can't copy a link: there is no clipboard package and no web address is set yet
  - Regular accounts see a brief spinner while their profile loads
  - If the team PC adds a model to the same wall while a clean-up is saving, the worker can overwrite the cleaned file. A size check on the uploaded file narrows this but doesn't close it. The full fix is a change to the team PC worker: claim its version row before uploading (#84)
### Accounts and profiles (#83)

An account is optional. Signed out, the logbook lasts until the app reloads. Guest entries stay separate from accounts.

- **Create account:** a username, an email and a password, in the app. Usernames preserve capitalization and accept 3 to 20 letters, numbers or underscores. Uniqueness ignores case
- **Save a route** from search results, the route page or its card on the 3D wall. On the page or card, choose “Climbed it” to log it for today. You can change the day or remove the climb later. The wall's route list marks both saved and climbed routes
- **Profile tab:** signed-in climbers have three lists (the moderator account sees a dashboard instead, see Moderator tools). Climbed: the routes by day, with how they spread across the grades. Saved: routes under the wall each is on. Scans: every scan sent and where it is, how many walls are in 3D because of them, and the reviewer's reason for any that weren't used
- **Settings:** opened by the gear on Profile. Edit your picture (a photo, or your first letter on a color you pick) and username; change your email or password; choose feet or meters, light or dark, and haptics; see and remove the 3D walls kept on the device (not shown to the moderator account); privacy settings, with a download of your routes and deleting your account; the privacy policy and the terms; and sign out. Choose a favorite climbing area. Climbers can change their profile banner. Preferences, banners and area and wall bookmarks stay on the device
- Profiles are private. Nobody sees another account's lists, the moderator included. The moderator's own Profile shows no Climbed, Saved or Scans

### Photo capture and upload (Milestone 2)

Climbers scan a wall themselves in the app, and the photos go to the team to be made into a model. Milestone 2 covered capturing and uploading. Milestone 3 added the worker on the team PC that makes each upload into a model with nobody at the PC, and the moderator's review page.

- **Scan this wall:** a wall page with no model has a scan card where the model would be, and an unfinished scan can be picked up again (#49). The scan starts by asking whether to take the photos in the app or upload photos already taken. On the web you can choose and review photos. Closing or reloading the page clears the scan. Uploading requires the phone app
- **Guide:** before the in-app camera, three swipeable cards from the capture checklist and a photo target from the wall's size (#50). Advice for photos taken outside the app, light included, is on the photo tips page (#72), linked from Home, the upload screen and Profile
- **Guided camera:** the back 1x lens, a photo count with a bar that turns from red through yellow to green as it nears the target, and "step right" prompts, with each photo saved as it's taken (#51)
- **Upload and review:** uploads go straight to picking photos from the phone's library or the computer, several at once, with a pointer to the photo tips page. Picked photos are kept as they are, HEIC and EXIF included. Both ways then share a review: a grid of the photos, each opening full screen to look at or delete, and more photos from the same place, "Take more" with the camera or "Add more" from the picker, so a scan never mixes the two. Upload needs at least 7, 10 or 16 photos for a small, medium or large wall, and 10 for uploads, which don't ask the size (#52)
- **Upload:** one photo at a time, on Wi-Fi by default, carrying on after a restart (#45). Photos go to Supabase storage under the climber's account, so an upload waits until they're signed in (#43). The upload queue only runs on phones so far: on the web, photos can be picked and reviewed but not sent yet
- **Processing:** a worker on the team PC picks up each scan, runs RealityScan and puts the model up for review (#46, #66). Photos are deleted from the phone once they're uploaded, and from Supabase and the team PC once the model is made (#45, #47)
- **Stays in Expo Go,** so the camera is `expo-camera`. #48 compares its photos with the phone's own camera ([camera-test.md](camera-test.md))

## Technical approach

- **App:** Expo with Expo Router and TypeScript, in `mobile/`. Data loading and caching use React Query. Screens get data through `src/data/` and never call the network directly, so offline storage can be added later without changing them
- **Route data:** the OpenBeta GraphQL API. It's free, needs no key, and the data is CC0. See [openbeta.md](openbeta.md)
- **Search:** openbeta.io's own search server. If it fails, GraphQL can still find areas and walls by name. The app offers a retry for routes and filtered searches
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
