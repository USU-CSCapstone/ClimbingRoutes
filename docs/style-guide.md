# ClimbingRoutes style guide

Use this guide when designing, building or reviewing ClimbingRoutes screens for iOS, Android and web. Start with the shared components and theme tokens. Design for one-handed use, bright sunlight and intermittent connectivity.

## Visual hierarchy

- Give each screen a clear purpose. Keep the map or wall model prominent during exploration, put capture controls within thumb reach and give route descriptions room to wrap.
- Lead each list row with the item name. Follow it with supporting details and a short action label such as “Review”. When a row has one action, make the whole row interactive. Keep read-only rows visually distinct.
- Pair progress indicators with specific text such as “3 of 8 routes drawn”. Use a dash for an unknown count and show zero only after the count is confirmed.

## Color and contrast

Read [theme tokens](../mobile/src/constants/theme.ts) through `useTheme()`. Values here are for visual review. Keep literals out of screen styles. Change appearance with the app preference, including when it follows the system.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | #F7F8F3 | #0C1715 | Page and sheet |
| `backgroundElement` | #E5ECE3 | #1C2D28 | Inset group, track or pressed row |
| `raised` | #FFFFFF | #233730 | Surface above the model |
| `border` | #C1CFC5 | #40584F | Quiet divider |
| `text` | #10231D | #F6FBF6 | Names, instructions, values |
| `textSecondary` | #4B6057 | #BBCDC5 | Dates, units, help |
| `accent` / `accentText` | #116447 / #FFFFFF | #9DE7BD / #10231D | Links, focus and labels on accent fills |
| `danger` | #B3261E | #FFB4AC | Error or destructive action |
| `save` / `saveText` | #D2FE63 / #10231D | #D2FE63 / #10231D | Save line in the editor |

- Use the bottom bar for Home, Explore, Navigate, Search and Profile at every width. Keep the active label visible alongside its lime icon.
- Use a landscape photo for an area and a view of the actual wall for a topo. Use a terrain illustration when the wall has no picture. Keep route lines off the landscape.
- Keep the Home and Profile bands dark in both themes. Use [OnModel](../mobile/src/ui/kit.tsx) for text over imagery. Check the lightest rock and the darkest shadow. A busy photograph needs a backing behind the words.
- Keep `Difficulty.line` for routes and grade graphics, `mark` for small marks and the matching light or dark tint pair for pills. Show the grade or label alongside color. Keep ungraded routes identifiable. In the dashboard, icons and words distinguish completion, work in progress and waiting from grade.
- Aim for at least 4.5:1 contrast for normal text and 3:1 for large text, essential control boundaries and focus indicators. Check the resulting color after opacity and overlays. A hairline alone is a poor way to mark selection in sunlight.

## Type, space and layout

Use [AppText](../mobile/src/ui/text.tsx). Sizes below are font size / line height in app units.

| Role | Size | Example |
| --- | --- | --- |
| `title` | 30 / 36 | Page title |
| `heading` | 20 / 26 | Main section |
| `body` | 17 / 24 | Instructions and row names, weight 600 for emphasis |
| `small` | 15 / 20 | Status, date, supporting detail |

Use Anton for short cover lines and tab headings. Other titles and headings use Manrope ExtraBold with a system bold fallback. Keep existing `Display` treatments for prominent numbers and feature headings. Dashboard tags use 13 / 18 sparingly. Never shrink an instruction to fit a tag. Let names and essential messages wrap at large text sizes. If a preview truncates, provide the full name when opened and to screen readers.

- Use `Spacing.half`, `one`, `two`, `three`, `four`, `five` for 2, 4, 8, 16, 24, 32. Start with 16 at the phone edges, 8 between related items and 24 between groups. Align the section heading with the row content below.
- For a dashboard row, start with 64 minimum height, 8 vertical padding, 12 between items and a 36 round icon tile. Let the central text column shrink and progress text wrap. Keep the verb visible. Use hairlines between rows.
- Use `TapTarget` (56) as the minimum interactive height. Center a compact visual inside a larger target. Allow room between adjacent actions. Verify the actual clickable area, including parent clipping and adjacent targets, before counting extra hit padding.
- Preserve safe areas, keyboard clearance and scroll access to the last action. Profile uses a rounded sheet overlapping the band by 28 on phones and a centered column from 700 wide. Settings splits at 860, map and wall panels at 900. Keep these local thresholds. `MaxContentWidth` caps normal content at 800 on native and 1200 on web.

## Choose a component

| Need | Start with | Rule |
| --- | --- | --- |
| One next step | [Button or IconButton](../mobile/src/ui/components.tsx), [ActionButton](../mobile/src/ui/scan/controls.tsx) in forms and scans | Lead with a verb. Fill the primary action. Keep alternatives secondary and label every icon button. Preserve compact pills and full-width form actions. |
| A destination or expandable row | [Guide rows](../mobile/src/ui/rows.tsx) or [Settings rows](../mobile/src/ui/settings/kit.tsx) | Make the destination a link. Give expanders a button role and expanded state. A toggle owns its action. Avoid two competing targets for one change. |
| A card | [WallCard](../mobile/src/ui/wall-card.tsx) or an existing settings group | Group a preview and its supporting facts. Keep the card still when only its children act. A single destination can use the whole card. Avoid stacking shadows. |
| Text entry | [Profile Field and Help](../mobile/src/ui/profile/kit.tsx) | Keep a visible label, focus border and nearby help. Use the right keyboard and submit action. Keep entered values after failure. Label reveal and clear controls. |
| A choice | [Settings Choice](../mobile/src/ui/settings/kit.tsx) or scan Choice | Mark one-of-many as radio choices. Independent filters use checkboxes. Use a switch for a setting that applies immediately. Expose checked state. |

Primary Button and ActionButton use `text` as the fill and `background` for the label. Secondary actions use `backgroundElement` with `text`. On a gray card, use the page background to separate a secondary action from the card.

## Feedback for every action

| State | What the user should see or hear |
| --- | --- |
| Rest | A readable label and clear affordance. A passive fact stays plain. |
| Hover on web | Tint an enabled target. A navigable row can lift slightly and nudge its chevron. Keep the same information available by touch and keyboard. |
| Focus | Preserve the visible keyboard outline or use a contrasting 2-unit ring with a 2-unit gap. Use a focus border for fields. Keep focus visible over translucent surfaces and filled buttons. |
| Press | Tint immediately, with optional brief compression. Press takes precedence over hover. Restore on release or cancellation. Activate once on completion. |
| Selected | Keep a check, underline or explicit value after release. Expose selected or checked state independently of focus. |
| Busy | Keep the target in place, change the label to a short progress verb or show a labeled spinner. Expose busy state and prevent duplicate submissions. |
| Disabled | Use readable secondary text on a neutral fill. Explain prerequisites nearby. Expose disabled state. Suppress activation, lift and haptics. |
| Success or failure | Update the value or show a short confirmation near the action. Keep errors visible and actionable. Announce important changes without reading every animation frame. |

### Motion and touch

Use [MotionPressable](../mobile/src/ui/motion.tsx) for actions. Choose `kind` by the shape of the target. Its hover spring settles in about 200 ms. On touch, keep the press feedback and skip the hover. Reserve the turning gear for Settings.

| Kind | Web hover | Press scale |
| --- | --- | --- |
| `row` | Lift 1.5 units with the dashboard shadow. Use `HoverShift` for a 4-unit nudge on the action or chevron. | 0.985 |
| `card` | Lift 3 units, grow slightly and raise the shadow. Leave room inside a scrolling rail. | 0.985 |
| `button` | Lift 2 units. Grow by 1.5% so full-width forms still fit. | 0.97 |
| `choice` | Lift 1.5 units and grow by 4.5%. Keep the selected state visible. | 0.97 |
| `icon` | Grow by 10%. Back nudges left, forward nudges right. | 0.93 |
| `link` | Lift 1.5 units. Keep inline links in a sentence still and change their color. | 0.97 |

Use `custom` for controls with their own motion, such as the dashboard counts. Keep the input, map and slider steady during direct manipulation. Use a border or halo on hover. A decorative arrow or icon follows its parent without becoming a second target.

Keep existing stack navigation. Let sheets enter from their edge and leave promptly, following the current 180 ms exit where appropriate. Keep drag tracking direct. Avoid replaying entrance effects on data refresh. Prefer transforms and opacity. Keep animation work away from camera capture, map movement and 3D rendering.

Check `useReduceMotion()` before starting optional movement. While unknown or reduced, show the usable end state immediately. Stop and reset active transforms when the preference changes. Keep tint, selection, text and direct manipulation. Skip automatic travel, scale, pulses and decorative loops. Complete dismissal and focus callbacks even when the animation is skipped.

Use [haptics.ts](../mobile/src/ui/haptics.ts) once per meaningful action. Use `tap()` for a changed selection or toggle, `thud()` for a captured photo and `buzz()` for a failed capture. Keep hover, focus, scrolling, repeated selections and routine navigation silent. The helper respects Settings and stays silent on web. Every result also needs visible feedback.

## Waiting, empty and offline

Use the existing loading indicator for a first fetch or skeleton rows for a known list. Keep useful cached content during refresh. Show “Counting routes…” while totals are unknown. Once loaded, distinguish no content from filters hiding it. Explain what fills an empty list and offer one useful action where available.

For errors, say what failed and what remains available. Offer “Try again” for a repeatable read. Keep user work and selection. Distinguish a missing model from a failed download. Never imply an upload finished because it entered the queue. Keep destructive confirmation and cancellation separate from ordinary edits.

## Screen review checklist

- Check light and dark themes at phone and desktop widths. Verify that text remains readable over imagery and that large text does not obscure actions.
- Navigate by touch and keyboard. Check one-handed reach, focus order and visible focus. Verify that screen readers announce control names, roles and states.
- Keep focus inside an open dialog and return it to the opener on close. Support the platform Back action and provide a visible exit.
- Test with reduced motion enabled and haptics disabled. Every action should still have clear feedback.
- Check loading, empty, offline and error states. Confirm that a failed request preserves user input and that retrying does not duplicate work.
- Verify camera capture and uploads on a phone, editing in a desktop browser, and map and 3D viewer gestures on supported devices.
