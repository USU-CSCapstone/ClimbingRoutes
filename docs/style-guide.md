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
| `background` | #FAF9F5 | #171C1A | Page and sheet |
| `backgroundElement` | #EFEDE5 | #29312E | Inset group, track or pressed row |
| `raised` | #FFFFFF | #222A27 | Surface above the model |
| `border` | #DFDDD3 | #424B46 | Quiet divider |
| `text` | #302E29 | #F5F3EB | Names, instructions, values |
| `textSecondary` | #706C63 | #C4C4B9 | Dates, units, help |
| `accent` / `accentText` | #93482E / #FFFFFF | #F5B291 / #202A26 | Links, focus and labels on accent fills |
| `selected` | #F4E7DC | #49362E | Selected map row, guest avatar |
| `pine` / `sage` | #345948 / #E7EEE4 | #ACD4BB / #2D4036 | Search actions and highlighted results |
| `danger` | #AC2D21 | #FFB4AC | Error or destructive action |
| `save` / `saveText` | #EBC697 / #202A26 | #EBC697 / #202A26 | Save line in the editor |

- Keep all five destinations on the floating phone bar. Hide it while the map’s route sheet is open and while the phone keyboard is up in Explore or Search. On wider screens, use Home, Explore and Navigate on the left and Search and Profile on the right. The search field opens the full page. On desktop wall pages, keep Back and the parent area above the scrolling route list.
- Offer to add a photo to the favorite area banner. Use a landscape photo for an area and a view of the actual wall for a topo. Use a terrain illustration when the wall has no picture. Keep route lines off the landscape.
- Keep the photo overlays and the model backdrop dark in both themes. Use [OnModel](../mobile/src/ui/kit.tsx) for text over imagery. Check the lightest rock and the darkest shadow. A busy photograph needs a backing behind the words.
- Use `Difficulty.line` for the featured preview, full viewer and grade graphics, `mark` for small marks and the matching light or dark tint pair for pills. Show the grade or label alongside color. Keep ungraded routes identifiable. In the dashboard, icons and words distinguish completion, work in progress and waiting from grade.
- Aim for at least 4.5:1 contrast for normal text and 3:1 for large text, essential control boundaries and focus indicators. Check the resulting color after opacity and overlays. A hairline alone is a poor way to mark selection in sunlight.

## Type, space and layout

Use [AppText](../mobile/src/ui/text.tsx). Sizes below are font size / line height in app units.

| Role | Size | Example |
| --- | --- | --- |
| `title` | 30 / 36 | Page title |
| `heading` | 20 / 26 | Main section |
| `body` | 16 / 23 | Instructions and row names, weight 600 for emphasis |
| `small` | 14 / 20 | Status, date, supporting detail |

Use Fraunces Medium for the Home, Explore, Navigate and Profile headlines. Use Manrope for the search page, all controls and supporting text. Choose a weight through `AppText`. The system font covers loading or a missing file. Dashboard tags use 13 / 18 sparingly. Never shrink an instruction to fit a tag. Let names and essential messages wrap at large text sizes. If a preview truncates, provide the full name when opened and to screen readers.

- Use `Spacing.half`, `one`, `two`, `three`, `four`, `five` for 2, 4, 8, 16, 24, 32. Start with 16 at the phone edges, 8 between related items and 24 between groups. Align the section heading with the row content below.
- For a dashboard row, start with 64 minimum height, 8 vertical padding, 12 between items and a 36 round icon tile. Let the central text column shrink and progress text wrap. Keep the verb visible. Use hairlines between rows.
- Use `TapTarget` (56) as the minimum interactive height. Center a compact visual inside a larger target. Allow room between adjacent actions. Verify the actual clickable area, including parent clipping and adjacent targets, before counting extra hit padding.
- Preserve safe areas, keyboard clearance and scroll access to the last action. At 920 units, move navigation to the top and use the extra width for side-by-side content. Keep the map beside its list on short landscape screens too. Stack the profile and logbook on phones. Settings splits at 860 and the full wall at 900.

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
