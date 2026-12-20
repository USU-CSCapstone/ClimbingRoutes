# UI and interaction audit

**[#99](https://github.com/USU-CSCapstone/ClimbingRoutes/issues/99) · Commit 1 · Documentation awaiting review.** The source audit covers 36 route files, including five layouts and two implementations of Camera, for 30 distinct page entries. Shared area and climb screens are counted once across Explore, Map and Search. Paths are relative to `mobile/src`. Bare filenames in a row share the preceding file’s directory. [Route tree](../mobile/src/app) · [UI components](../mobile/src/ui)

Source findings include missing motion checks and conflicting messages. Commit 2 follows review. Tap area, screen reader behavior and the other checks at the end still need verification during implementation.

## Browser baseline

The current web export was checked in light mode at 390 × 844 with phone emulation. Both pages had a document width of 390 px.

- **Home** · The hero occupied about 472 px before search. Two guide cards were visible and Scan a wall began at the fold. Route chips measured 24 px high and the input 54 px.
- **Search** · All three examples wrapped without clipping and all five tabs were visible. Examples and Filters measured 40 px high, the input 54 px and the bottom tabs 57 px.

These are rendered heights. Extra hit padding can change the effective target. The baseline covers Home and Search only. Dark mode, signed-in moderation and Expo Go are still unverified.

## Review priorities

Start with visible focus in Home and Search, accurate web scan copy and reduced-motion feedback in shared buttons. Check actual tap areas on the affected controls and expand the ones that fall short.

| Priority | Proposed decision | What success looks like |
| --- | --- | --- |
| P1 | Fix misleading upload feedback, missing focus cues, undersized controls and motion that ignores user preferences. | A web user knows the upload limitation before selecting files. A keyboard user can follow focus. A phone user can hit each control independently. Reduced motion leaves every action usable. |
| P2 | Consistently show actionable rows, pending work, failures and recovery. Apply the [style guide](style-guide.md) through shared controls first. | The same action gives the same feedback from different entry points. A failed request leaves a clear next step. |
| Keep | Retain working layouts and behavior. Check these for regressions when shared controls change. | No extra transitions, haptics or new navigation solely for uniformity. |

## Benchmark and shared controls

| Source | What works or differs today | Recommendation |
| --- | --- | --- |
| [Moderator header](../mobile/src/ui/profile/top.tsx) and [dashboard](../mobile/src/ui/profile/moderator-dashboard.tsx) | Count tabs expose their selected state and keep the underline after hover ends. Web hover raises the number. An actionable row pairs a tinted icon and bold wall name with supporting details and a verb. An edit without a model is a history row. | **Keep** the hierarchy and reuse the treatment where a list leads somewhere. Keep the gear rotation specific to Settings. |
| [MotionPressable](../mobile/src/ui/motion.tsx), [Pressy](../mobile/src/ui/kit.tsx) and [shared buttons](../mobile/src/ui/components.tsx) | MotionPressable checks reduced motion when a press or hover starts. An active transform can persist if the setting changes. Pressy always springs to 0.965, including on Button and ordinary IconButton. Skeletons already check the preference. | **P1** Give shared presses a stationary tint and gate the spring. Test preference changes mid-press. Keep skeletons still with reduced motion. **P2** Add web hover to enabled actions without animating every list item. |
| [ActionButton](../mobile/src/ui/scan/controls.tsx), [settings choices](../mobile/src/ui/settings/kit.tsx), [climber Profile tabs](../mobile/src/ui/profile/tabs.tsx) | ActionButton has a 52 minimum. Settings choices are 32 high and climber tabs 48. Shared Button uses extra hit padding. A painted size alone cannot establish the effective hit area. | **P1** Reserve at least 56 for each interactive target. Check neighboring controls and parent bounds. Keep compact shapes inside the larger area. Carry Button’s disabled and busy semantics into submitting forms. |
| [Haptics](../mobile/src/ui/haptics.ts), [activity chart](../mobile/src/ui/profile/activity-chart.tsx), [scan controls](../mobile/src/ui/scan/controls.tsx) | Chart ranges and Settings choices use selection feedback. Scan size choices and filter chips do not. Camera distinguishes capture and failure. | **P2** Add one light tap on a changed choice where helpful. Check for an existing call in the parent first. Leave routine links, repeat picks and web silent. |
| Root, tabs, shared guide stack, scan and moderation layouts, `ui/top-nav.tsx` | Phone tabs and wide navigation share five destinations. Filters open modally, scans full screen. Wide links are 44 high. The shared stack preserves the tab of origin. | **P1** Check target height and keyboard focus on wide links. **Keep** current Back, Close, tab history, account gates and scan exits. Test deep links with no history. |

## Guide, discovery and walls

| Route and evidence | Current experience | Proposed disposition |
| --- | --- | --- |
| `/` · `ui/home/hero.tsx`, `search-box.tsx`, `wall-list.tsx` | The featured wall, guide tiles, 3D rail and scan section provide distinct entry points. The search input suppresses its web outline without a focus border. An empty rail is omitted. | **P1** Give the search box the Profile field’s focus cue. Keep the illustration, optional rail and layout. Check that a swipe on a card never opens it. |
| `/explore` · `ui/area-view.tsx`, `rows.tsx` | Root browsing shares place rows with nested areas. LinkRow tints for press or selection but has no separate hover treatment. | **P2** Tint actionable rows on hover. Keep selection distinguishable after release. Preserve names, counts and scrolling performance. |
| `/area/[id]` · `ui/area-view.tsx` | Breadcrumbs, 3D rail and child list support deep browsing. Filtered-out, empty and missing areas are distinct. A load failure gives details without retry. Leaf areas hand off to the wall. | **P2** Add retry to a failed read. Keep filtered-empty guidance and the handoff. Verify long paths can expand from all three tabs. |
| `/search` · `ui/search-screen.tsx` | Suggestions, results, failure and no matches are distinct. The input removes its web outline. Clear search has a name but lacks an explicit button role. | **P1** Restore visible focus and give Clear a button role. **P2** Let users retry a failed search with the query and filters intact. |
| `/filters` · `app/filters.tsx`, `ui/filters.tsx` | Checked chips and disabled limits communicate state. Chips are 40 high. Step buttons are 44 with 4 extra per side. | **P1** Space targets to reach 56, including Clear and Done. Verify that a held step at the limit stays inert. **P2** Match changed-choice feedback. |
| `/map` · `ui/map-screen.tsx`, `map-panels.tsx`, `wall-map.tsx` | Area and wall panels retain map context, show facts, rows and a link out. SlideIn springs open and times the exit without consulting reduced motion. A map error replaces the map with a message. | **P1** Skip panel travel when requested, preserving close callbacks. **P2** Add recovery for a failed read. Check panel focus and dismissal on both sides of 900 wide. Keep pan and zoom direct. |
| `/climb/[id]` · `ui/route-page.tsx`, `climb-details.tsx` | Grade and name lead, then the optional View in 3D action, facts, description, wall link and credit. Missing and failed reads differ. | **Keep** the structure and conditional 3D action. **P2** Reuse read retry on failure. Check a long name next to the grade and a route without a model. |
| `/walls/[id]` · `ui/wall/wall-view.tsx`, `model-layer.tsx`, `sheet.tsx`, `viewer/viewer.ts` | The wall combines model loading, a no-model scan path, route strip, list, cards and details. Viewer focus checks reduced motion. The sheet still springs and slides on dismissal. | **P1** Give the sheet a stationary path while retaining drag, dismissal and selection. Keep the model usable beside desktop details. Check route access with a failed model and a cached wall offline. |
| Wall actions · `ui/wall/route-actions.tsx`, `ui/scan/scan-card.tsx` | Save exposes selection. Climbed names the date and its picker announces changes. Scan cards cover resume, delete, waiting, stop and retry. | **Keep** date limits, spoken date, upload status and one tap per action. Check that the picker restores focus, that controls remain legible over rock and that failure leaves retry reachable. |
| `/photo-tips` · `ui/tips/card.tsx`, `before.tsx`, `at-wall.tsx` | Interactive examples teach overlap, movement and lens choice. Several animations already read the motion setting. Segments are 40 high and some lens controls 40 with 4 extra per side. | **P1** Expand effective targets. Verify every example remains understandable without animation. Keep the phone rail, wide layout and return to the photo picker. |

## Profile, account and reading pages

| Route and evidence | Current experience | Proposed disposition |
| --- | --- | --- |
| `/profile` signed out · `ui/profile/signed-out.tsx`, `kit.tsx` | Benefits lead to Create account or Sign in. Fields change border on focus. Password visibility, validation, confirmation and pending labels guide entry. | **Keep** the hierarchy. **P2** Announce validation and submission errors near their fields. Verify the keyboard leaves the next action reachable. |
| `/profile` climber · `ui/profile/tabs.tsx`, `climbed.tsx`, `saved.tsx`, `scans.tsx` | Climbed has a chart and days, Saved groups routes by wall and Scans retains local uploads on a read failure. All three have retry. Count tabs use plain presses. | **P2** Match moderator tab feedback while preserving counts, active marker, empty actions and pending uploads. Check saved removal separately from opening a wall. |
| `/profile` moderator · `ui/profile/moderator-dashboard.tsx`, `ui/review/edit-on-laptop.tsx` | Published pairs personal activity with all published walls. Waiting is the default until the queue is known to be empty. Walls edited labels the changes. Tab errors are inline notes. Web at 900 or wider opens the editor. Narrow web offers Copy link and native explains where to go. | **Keep** these differences and default tab selection. **P2** Offer the climber lists’ retry pattern for failed sections. Preserve the other sections and explicit selection. Verify copied feedback on web. |
| `/settings` · `app/settings/index.tsx`, `ui/settings/sections.tsx` | Grouped phone rows become navigation and detail panes on wide screens. Moderator hover is opt-in. Preferences include Auto, Light and Dark. Haptics is hidden on web. | **P2** Carry enabled-row hover to equivalent climber destinations. Preserve sign-out progress, role-specific sections and quiet informational rows. Check that toggling once changes one value. |
| `/settings/profile` · `ui/settings/edit-profile.tsx` | Photo selection, removal, initial color and username editing have local feedback. Color rings are 44 high with 4 extra per side. | **P1** Expand swatch targets and verify selected color by keyboard and screen reader. Keep username availability and busy feedback. |
| `/settings/email` · `ui/settings/account-forms.tsx` | The form checks for a changed address and distinguishes confirmation from immediate success. | **Keep** both results. Check that a long address wraps and the result is announced once. |
| `/settings/password` · same forms | Minimum length and matching entries gate submission. A pending label replaces the action text. | **Keep** validation, reveal controls and pending lockout. Verify focus order through both fields and the submit action. |
| `/settings/downloads` · `ui/settings/downloads.tsx` | Device storage shows loading, Nothing yet, totals, per-wall removal and Remove all. Moderators redirect to Settings. | **Keep** the offline explanation and visible totals. Check focus and updated totals after removing the last local copy. |
| `/settings/privacy` · `ui/settings/privacy.tsx` | Private profile information, phone location settings, data download and a separate delete confirmation share one flow. | **Keep** destructive confirmation and Cancel. Check keyboard containment, large text and focus return. Never trigger deletion during visual review. |
| `/settings/scan-data` and `/settings/route-data` · `ui/settings/legal.tsx` | DocBody presents scan sharing and data attribution with the same section hierarchy in Settings. | **Keep** plain reading layouts. Check wrapping and readable secondary text in both panes and phone pages. |
| `/privacy-policy` and `/terms` · same DocPage | Both public documents use a 640-wide reading column with a fallback way home. DocBody renders external links as accent text. | **Keep** the reading width and public access. **P2** Make links identifiable without color alone and show keyboard focus. |

## Scan flow

| Route and evidence | Current experience | Proposed disposition |
| --- | --- | --- |
| `/scan/[wall]` · `app/scan/[wall]/index.tsx` | Start and resume share two large choices. Invalid areas get guidance. Web explains the disabled camera but still invites an upload. | **P1** Explain before picking that reloading or closing the page clears the web scan and uploading requires the phone app. Keep Close and the disabled camera. |
| `/scan/[wall]/guide` · `ui/scan/guide.tsx` | First-time cards have a position indicator, Back and Next. Returning users can reopen the guide. Programmatic steps always animate. | **P1** Move immediately when reduced motion is requested. Keep swiping, the reminder and the current card on resize. |
| `/scan/[wall]/prepare` · `app/scan/[wall]/prepare.tsx` | Selecting a wall size reveals a target and Open the camera. Units follow Settings. | **P2** Announce the new target and give a single tap on a changed size. Keep the existing calculation and choices. |
| `/scan/[wall]/camera` · `ui/scan/camera.tsx`, `app/scan/[wall]/camera.web.tsx` | The phone pairs capture feedback with prompts and errors. The web fallback says computer picking is coming soon. The Upload route already opens a picker. | **P1** Correct the fallback and point back to the picker. Keep phone capture feedback. Test permission denial, failure, resume and Done on device. |
| `/scan/[wall]/upload` · `app/scan/[wall]/upload.tsx` | Choose photos shows busy, skipped files and errors. The source changes by platform. The title still promises upload on web. | **P1** Describe web selection and review before the picker opens. Retain cancellation, skipped counts and photo tips. |
| `/scan/[wall]/review` · `ui/scan/review.tsx`, `app/scan/[wall]/review.tsx` | Grid, full-screen photo viewer, deletion, Add more and a count support review. At the minimum, web says “Ready to upload.” Only pressing Upload reveals the limitation. | **P1** Show the phone requirement in the footer and avoid a false ready state. Preserve local review, missing-scan guidance, photo minimums and phone upload. Check deleting the last photo. |
| `/scan/consent` · `app/scan/consent.tsx` | A one-time explanation precedes Agree and upload and Not now. The copy says location is always saved. The camera requires both permission and the Privacy toggle (`ui/scan/camera.tsx`). | **P2** Explain when camera location is included. Verify picked-photo behavior separately. Keep consent, cancellation and queue behavior intact. |

## Moderator tools and development route

| Route and evidence | Current experience | Proposed disposition |
| --- | --- | --- |
| `/moderate` · `app/moderate/_layout.tsx`, `index.tsx` | Platform and account checks distinguish laptop guidance, loading, account errors and denied access. Authorized users return to Profile. | **Keep** the gate and redirect. Check direct entry with no prior history. |
| `/moderate/[id]` · `ui/review/review-screen.tsx`, `draw-panel.tsx`, `clean-up-panel.tsx` | Model and file failures have distinct messages. Drawing status is limited to one line. Trim sliders expose values but use responder gestures for adjustment. | **P1** Provide keyboard adjustment and focus for sliders. **P2** Keep long save errors readable. Preserve drawing, undo, reset, model geometry and panel arrangement. |
| Editor decisions · `ui/review/wall-details-editor.tsx`, `decision-panel.tsx` | Description editing has a focus border and explicit Save and Cancel. Review decisions disable conflicting actions while busy. | **Keep** the separation of editing and publishing. Check keyboard order, rejection cancellation and failure messages with fixtures. Leave live models untouched. |
| `/author` · `app/author.tsx` | Development-only desktop tool. Production redirects home. Its old local model source is gone. | **Keep out of scope** for visual changes. Use the current moderator editor as the reference. |

## Verification after approval

- **Web** · Compare 390 × 844 and 1280 × 800 in Light and Dark. Check Auto and resize across 700, 860 and 900. Use long wall names, large text and keyboard-only navigation. Verify hover, focus, press, cancellation, selected, busy and disabled states individually.
- **Guide** · Visit an area and climb from each tab. Open Date Wall at `/walls/8c45d40d-363d-5a9b-9659-3df50c5d3916` in a WebGL-capable browser. Try a wall without a model, a cached wall offline, no matches and a failed read. Return to the same list or map selection.
- **Accounts** · Use signed-out, climber and moderator examples. Include an empty queue, a pending count, a failed tab, an edited wall without a model and a long error. Use local fixtures for sensitive actions. Check sheets, dialogs and Back.
- **Expo Go** · On iOS and Android, verify safe areas, keyboard, larger text, screen reader output and independent 56-high targets. Repeat with reduced motion and Haptics off, then on. Test camera and photo review locally. Use simulated upload states for waiting, failure and retry.
- **Checks** · From `mobile/`, run `npx tsc --noEmit`, `npx expo lint` and `npx expo export --platform web`. Record screenshots, results and any gaps separately from this source audit.
