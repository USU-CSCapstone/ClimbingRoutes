# Style guide rollout and verification

Follow-up to the [screen audit](ui-ux-audit.md) for [#99](https://github.com/USU-CSCapstone/ClimbingRoutes/issues/99). The [style guide](style-guide.md) sets the defaults. The audit describes the previous build.

## What changed

- **Shared controls** · Buttons reserve a 56-high target around compact shapes. Busy actions expose progress and prevent repeat submissions. Enabled controls give visual feedback even when movement is off. One motion listener serves the app.
- **Guide and map** · Home and Search show focus. Filters, examples and navigation have larger targets. Failed searches, area reads, climbs and map reads offer retry. The map panel and wall details can open and close without animation.
- **Walls and photo tips** · Route actions have separate targets. The details sheet supports Back and Escape. Examples use larger choices and keyboard or accessibility controls for sliders.
- **Profile and Settings** · Climber tabs follow the moderator pattern. Removing a bookmark has its own button. Moderator lists retry independently. Account forms announce errors and preserve input. The Settings sidebar scrolls on short screens, and legal links are underlined.
- **Scans** · The web picker explains temporary storage and the phone requirement before file selection. Web review has no upload action. On phones the preparation screen announces the target, and consent describes the location setting.
- **Moderation** · Editors can adjust crop sliders by keyboard. Drawing errors have room to wrap. Model, file and route reads have retry actions. The retired development tool at `/author` stays outside the rollout.

## Browser checks

Local Chrome used the exported app with sample OpenBeta and Supabase responses, signed-out, climber and moderator states, a small generated GLB and simulated failures. No account, upload, publishing or live data changes were needed. The checks sampled pages at each size and theme. They did not exercise every combination.

| Area | Observed result |
| --- | --- |
| Layout | Checked 390 × 844 and 1280 × 800, plus narrow 320 and the 700, 860 and 900 breakpoints. Checked Light, Dark and Auto. The Home and Search fields, route tags, examples and filter targets measured at least 56 high. |
| Recovery | Search retry kept the query. Retrying a failed area and moderator queue returned content. A failed model left routes available. The map retry reopened the map with external tiles blocked. |
| Navigation | Checked search clearing, filter selection and reset, wall details, Saved and the phone and desktop Settings layouts. Removing a bookmark stayed on Profile. Escape dismissed route details and returned focus to the Details button. |
| Motion | Switching to reduced motion during a held press removed scale and kept the tint. Checked the scan guide and wall details with reduced motion. |
| Scans | Selected ten temporary JPEGs on web, checked the count and confirmed that review offered no Upload or ready message. Cancel preserved a sample photo. Deleting the last one left Add more available. |
| Editor | Space toggled the crop switch. Tested keyboard steps and limits from 0 to 45%. Undo restored the initial value. |

## Interaction checks

The moderator dashboard is the reference for hover and press. These checks used Chrome with motion enabled unless noted.

- **Rows** · Hover raised both the moderator review row and an Explore destination by 1.5 pixels. The action or chevron moved about 4 pixels to the right. Saved, Settings and wall expanders also lifted.
- **Controls** · Checked Home cards, navigation, Filters, the climber gear, bookmarks, profile colors, scan choices, photo tips and wall actions. Pressing and then dragging off a card restored its position without opening it. A disabled camera choice stayed still. With reduced motion, the Back icon kept its tint feedback without growing.
- **Back** · At widths of 900 and 1280, the desktop wall panel put the 56 × 56 Back target at its upper left. Entering from Home and from an area returned to the correct page in each case.
- **Map and model** · On a local blank map style, hovering a dot marked it and selecting it opened the wall panel. A test route label on the generated model responded to hover and Enter. Reduced motion kept the label at its original scale.

## Project checks

From `mobile/`, `npx tsc --noEmit`, `npx expo lint` and `npx expo export --platform web` passed.

## Still to check

- On iOS and Android in Expo Go, check safe areas, text scaling, keyboard clearance, VoiceOver and TalkBack, haptics, drag gestures, camera permissions and capture. Exercise the upload queue with simulated waiting, failure and retry.
- With real content, check map tiles, labels and gestures, a full textured wall and cached offline reopening. Check large text, long names and focus order across complete flows. The local model only exercises viewer loading and surrounding controls.
