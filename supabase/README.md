# Supabase

The backend for accounts and wall models: profiles, saved and climbed routes, the capture job queue, model versions, route lines, the team's own wall descriptions, and file storage. Free plan.

- `migrations/`: tables, statuses, row-level security and storage buckets
- `seed.mjs`: publishes `data/models/wall47.glb` and its lines as Date Wall v1
- `tests/rls-check.mjs`: checks what each kind of account can and can't do
- `config.toml`: settings for the local stack (`npx supabase start`), not the hosted project

## Who can do what

| | Signed out | Regular account | Moderator | Team PC (secret key) |
|---|---|---|---|---|
| Published models, their lines and files | read | read | read | all |
| Unpublished models, their lines, `review` files | – | – | read | all |
| Review a model (publish or reject, with a note) | – | – | yes | all |
| Write route lines | – | – | yes | all |
| Wall details (the team's own description for a wall; the app no longer uses the `name` column) | read | read | read, add, change, remove | all |
| Add files to `models` | – | – | only for an existing model row | all |
| Remove files from `models` | – | – | only of unpublished models | all |
| Captures, their photos and `scan.json` | – | own: start, upload while uploading, mark uploaded, cancel while uploading | read and delete any | all |
| Claim an uploaded capture (`claim_capture()`) | – | – | – | yes |
| Models made from your own captures, in any status, with the review note | – | read | read | all |
| Profiles | – | read own; set own mixed-case username, photo and color | read all; set their own likewise | all |
| Profile photos (`avatars` bucket) | – | own folder: add, read, remove | own folder only, like anyone | all |
| Delete your own account (`delete_account()`) | – | yes | yes | – |
| Ask whether a username is free (`username_available()`) | yes | yes | yes | yes |
| Saved routes and climbed routes | – | own: read, add, remove, and change the day of a climbed route | own only, like anyone | all |

Also enforced in the database:

- A model version's file path never changes, and a published model's file is never overwritten or removed through the API
- Review status only goes `needs_review` → `published` or `rejected`, once, and records who reviewed it and when
- A model can't be published until its file is in `models`
- `is_moderator` can only be changed in SQL
- A wall's details record who last changed them and when, never move to another wall, and always fill in a name or a description: a name of 1 to 200 characters, a description of up to 4000. A field left null means OpenBeta's is shown
- A username is 3 to 20 letters, numbers or underscores. Capitalization is preserved. Names that differ only by case belong to the same account. Sign-up sends it with the email and password; one that's taken or malformed still makes the account, without a username
- A climbed route's day can't be in the future, and nothing else about a saved or climbed route can be edited
- A profile's photo path has to be inside the account's own folder of `avatars`, and its color a hex color
- Deleting an account removes its profile, saved and climbed routes and captures with it. Models already made from its captures stay. The app removes the profile photo first, through the Storage API, because files can't be deleted from SQL

The app's model clean-up (#84) uses rights the moderator already has: it uploads the cleaned file to `review/`, adds a `wall_models` row and copies the saved `route_lines`. If the source was published, it then publishes the new row, the same step as Approve. If the source was unpublished, it deletes that row (and its lines) and its `review` file. It also reads the uploaded file's info, to check its size, and reads the wall's newer versions to refuse a published model's clean-up while one isn't rejected. Approve reads them too, and refuses while a newer version is published. No rule changed.

The `wall_details` migration (`20261207000001_wall_details.sql`, #84) was applied to the live project on Dec 10, 2026.

Paths: profile photos at `avatars/<user id>/<file>`, scan photos at `captures/<user id>/<capture id>/<file>`, models at `review/` or `models/` + `<wall uuid>/v<N>.glb`.

## Setting up the project

The team's project already exists. These steps are for making a new one; to work with the existing one, see [docs/setup.md](../docs/setup.md#backend).

1. Create a project at [database.new](https://database.new) on the free plan, in an Americas region
2. **Authentication → Sign In / Providers → Email:** turn off **Confirm email**. **Allow new users to sign up** decides whether the app's Create account works: off keeps accounts team-only (the app then says new accounts aren't open yet), on lets anyone make one
3. **Authentication → Users → Add user → Create new user** for each account, with **Auto Confirm User** checked:
   - each of your personal accounts
   - the shared moderator account, such as a `+moderator` alias of a team inbox
4. Apply the migrations, either way:
   - CLI: `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push --remote`
   - or paste each file in `migrations/` into the **SQL Editor**, in order
5. Make the moderator account the only moderator, in the **SQL Editor**:

   ```sql
   update public.profiles set is_moderator = (
     id = (select id from auth.users where email = 'MODERATOR EMAIL HERE')
   );
   select u.email, p.is_moderator from public.profiles p join auth.users u using (id);
   ```

6. Put the **Project URL** and **Publishable key** (Project Settings → API Keys) in `mobile/src/core/config.ts`. They're public by design. The secret key goes only in the team PC's git-ignored `.env`, never in the app or the repo
7. In this folder, copy `.env.example` to `.env`, fill it in, then:

   ```
   npm install
   npm run seed
   npm run check
   ```

## Test plan

`npm run check` signs in signed-out, as `REGULAR_EMAIL` and as the moderator. It runs 108 checks, makes its own fixtures under a made-up wall, and removes them afterwards. It exits non-zero if anything fails. Run it after every migration. It covers:

- **Signed out and regular:** can't see unpublished models, their route lines or `review` files. Can't add model rows, upload to `models` or `review`, see anyone else's captures or photos, or claim captures
- **Regular:**
  - Sees only their own profile, and can't make themselves a moderator
  - Can't change a model's review status, or add, edit or delete route lines
  - Can start their own capture and upload photos and `scan.json` to it, but not into anyone else's capture, and can't overwrite photos
  - Can't set `processing` or a failure reason. Once marked uploaded, can't change the capture, add photos or delete it
  - Sets a mixed-case username and changes only its capitalization. A differently capitalized copy stays unavailable to other accounts. Malformed names and edits to another account are rejected
  - Adds, reads and removes their own saved and climbed routes, changes a climbed route's day but not into the future, can't add one as someone else, and can't see or remove anyone else's
  - Sets their own profile photo and color, with the photo only in their own folder, which nobody else can read
  - Sees the model made from their own capture while it waits for review and after it's rejected, with the reason, but can't change it, download its file or see its route lines
- **Signed out and moderator:** can't read anyone else's saved or climbed routes
- **Signed out and regular:** read a wall's details, but can't add, change or remove them
- **Moderator:**
  - Sees unpublished models and every capture, and downloads from `review`
  - Rejecting a model records who and when, and the decision can't be changed afterwards
  - Can't publish before the file is in `models`, change a version's path, delete a published model, or claim captures
  - Can remove an unpublished model's file from `models`
  - Adds, changes and removes a wall's details, stamped with who and when, but can't move them to another wall, say someone else changed them, save an empty name, or leave both fields empty

Then by hand, in the app on web and in Expo Go:

1. Signed out, Profile has a temporary logbook, Create account and Sign in. Check that guest bookmarks disappear on reload and never appear on an account. Explore, Navigate and Search still work
2. A wrong password shows "Wrong email or password."
3. A personal account signs in, shows its username, and stays signed in after the app is closed and reopened
4. Sign out, under the gear on Profile, returns to the signed-out page
5. In the dashboard's **Table Editor**, `wall_models` has Date Wall v1 `published` with 3 `route_lines`, and the public URL `npm run seed` printed downloads the GLB
