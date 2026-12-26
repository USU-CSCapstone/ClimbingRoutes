# Choosing a climb at Date Wall

[Try round 3 with Navigate, Search and Profile](guidebook.html) · [How to try photos and the guest logbook](guidebook.md)

[Try round 2 with Home and five tabs](journey.html) · [How the new navigation works](navigation.md)

[Compare the three working previews](index.html) in a browser. Each preview runs from disk. Select its title to expand it. Switch between A, B and C to keep the same session.

**My pick is B, Field Notes.** Date Wall makes a useful test. The [OpenBeta record](../../../data/openbeta/date-wall.json) has six sport routes. The [featured wall](../../../mobile/src/ui/home/featured-wall.ts) has lines for Smitten, Hooked and NCMO. B gives Trix as much room as Hooked. It also gives a route with no model a complete screen from the start. My next test would put C's viewer behind B's Wall topo button.

## What stays true in all three

Each study covers the path from a featured wall to a saved route. Each has the same six climbs, grades, first ascents and three traced lines. Search accepts a name or a grade. A bookmark lasts until the preview reloads. The rock is the project's [model still](../../../mobile/assets/images/home-wall-plain.jpg). The previews let you zoom, pan, hide lines and select a grade. They do not load a live 3D model or change an account.

The [current guide](../../style-guide.md) and [audit](../../ui-ux-audit.md) set the constraints. Keep the Back control at the upper left, leave room for a thumb, show the grade in text and give controls visible press and focus states. The experimental type and color systems live only in these studies. The shipped app and its dependencies are unchanged.

## Three different starting points

### A. [Exposure](exposure.html)

**Start with the destination.** A climber on the right overlaps the lettering on a phone. The left side holds the headline on a wide screen. The wall name, grade range and one action sit on the photograph. Desktop adds three shortcuts cut from the actual wall.

- **iOS structure.** [GetYourGuide](https://mobbin.com/screens/c7a649e9-7399-4169-9362-9e0753c69890?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) puts search and a lead action over the image. [Polarsteps](https://mobbin.com/screens/fe2d61dd-9505-424b-ac6a-f4d1efeb0c7f?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) and [Polarsteps](https://mobbin.com/screens/27bcada2-ea86-430b-a9d9-f86473b32ab3?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) put the destination name directly on it. In the climbing guide, the name stays in real text and the route count takes the place of travel copy.
- **Web composition.** [Lightship](https://mobbin.com/sites/sections/82617eb6-17e0-48de-9482-e73470a08d1f?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) uses a near-edge-to-edge headline over an aerial scene. [Daylight](https://mobbin.com/sites/sections/a934cc95-697d-4051-8d07-16e8d1a75e34?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) leaves the subject clear of the text. [Escape Cafe](https://mobbin.com/sites/sections/458fe700-42b9-4932-83fc-4f7ceb6db9a8?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) places a slim index immediately below the landscape. These are composition references from other industries.
- **Outdoor photography.** [Mammut's Expedition Baikal](https://www.directnewideas.com/magazine/build_in_amsterdam_expedition_baikal/?id=3301) uses a single athlete to lead the story. [Patagonia's Chaltén photo essay](https://www.patagonia.com/stories/sports/climbing/images-from-the-chalten-climbing-season/story-71337.html) uses climbers to convey scale. [The North Face's Meru project](https://www.behance.net/gallery/21536161/The-North-Face-Return-to-Meru) and the [Tour des Dents Blanches site](https://novo-media.ch/en/portfolio/tour-des-dents-blanches-2/) show how far an expedition story can go. Here the wall opens on demand, without a required scroll sequence, autoplay or sound.

**Cost.** The phone cover takes a tap before a particular route can be selected. The design depends on good source photos. For production, use a licensed photo of that place or a neutral cover with its real name, never an invented likeness.

### B. [Field Notes](field-notes.html)

**Start with the route index.** The desktop layout reads like a spread. On a phone the title and print sit above the entries. Numbers record position along the wall. Sorting by grade keeps those numbers attached to the same climbs. The small rust line marks a trace. Each bookmark is independent of its route link.

- **iOS structure.** [AllTrails](https://mobbin.com/screens/03ef27bb-616f-40bd-a6c4-2c0b5c6f40be?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) puts a save control at the far end of each compact row. [komoot](https://mobbin.com/screens/253f9977-f275-4e33-9e89-93c7e1c40084?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) puts difficulty next to the name. Compare the height of [komoot](https://mobbin.com/screens/393d9312-ef6a-485f-a496-98ea3892bcfa?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp)'s photo cards. At a single wall, repeating the same photograph for each route would spend space without distinguishing them.
- **Printed guides.** The [National Park Service Unigrid](https://www.nps.gov/subjects/hfc/a-brief-history-of-the-unigrid.htm) connects different publications through recurring rules and columns. The [Rockfax Mallorca key](https://uploads.rockfax.com/intros/Mallorca-Sport-25_Intro.pdf#page=4) connects map symbols, route notation and page references. The [Inner Hebrides and Arran spreads](https://www.needlesports.com/Catalogue/Books-Media/Guidebooks/Scotland/Inner-Hebrides-and-Arran) pair a numbered list with the rock. Use the number as the link between text and line, even after a sort.
- **Web typography.** [User Interviews](https://mobbin.com/sites/sections/94d9749e-6c1c-43b8-a2a3-15fbb703b380?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) pairs small chapter numbers with illustrations and large titles. [Plain](https://mobbin.com/sites/sections/6905bd2d-fa5c-4e98-974e-4cf24118aee4?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) lines up a narrow metadata column against titles. [KOBU](https://mobbin.com/sites/sections/164937cb-59c5-4236-9e28-d3ffa448215c?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) lets one image take more of the page. These editorial references inform the spread, its margins and its reading order.

**Cost.** A large illustration pushes the last routes below the fold on short phones. The first change to test with a 40-route wall is a collapsible illustration that remembers the reader's place.

### C. [Contour](contour.html)

**Start with a line.** Hooked opens selected. Its solid mint line and filled grade tag contrast with white dashed neighbors. Clicking a tag, a line at the initial zoom or a row changes the selection. On a phone the route name and actions sit below the rock. On desktop, the list stays alongside it.

- **iOS structure.** [Strava](https://mobbin.com/screens/b43e121a-9eb8-47f7-b0f9-acd5b25df0d1?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) pairs a selected line with a route card. [komoot](https://mobbin.com/screens/a580796c-c5a2-4994-aadc-d1f12b936a05?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) keeps actions between geography and details. [Rivian](https://mobbin.com/screens/3aec8a6b-3724-4301-bb24-64c8900cf7dd?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) preserves most of the map above a short panel. This study uses the rock in that space and keeps the primary controls below it.
- **Web structure.** [Tripadvisor](https://mobbin.com/screens/d76549d7-705d-4724-91a6-30e8010dcef5?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) and [GetYourGuide](https://mobbin.com/screens/d405d871-e78c-43c8-83dd-59f04a363d29?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) pair results on the left with the spatial view on the right. The [High Mountains interactive map](https://www.awwwards.com/inspiration/high-mountains-hikes-interactive-and-animated-3d-map-high-mountains) and [onX Backcountry](https://www.onxmaps.com/backcountry/app/features/3d-ski-hiking-maps) suggest how a larger terrain view could work when a model is available. The existing viewer owns rotation and depth in the app.
- **Cartography.** [Mapbox Outdoors](https://www.mapbox.com/maps/outdoors) tones down terrain under overlays. [Google's map color study](https://design.google/library/exploring-color-google-maps) describes reducing the number of competing colors. [Swiss relief shading](https://www.swisstopo.admin.ch/en/relief-map-of-the-alps) makes landforms readable without labels. Here the eye control reveals the rock alone. A line's weight, pattern and printed grade carry meaning even without its color.

**Cost.** The three routes without lines need a deliberate way in. All 6 routes includes them. Opening one says that the line is missing. A wall with no model should open to a list immediately.

## What the rest of the app could become

These are directions for a future refactor. Only the featured wall and route interactions above are prototyped.

| Surface | Exposure | Field Notes | Contour |
| --- | --- | --- | --- |
| Home and Explore | A featured destination plus recent walls | State and canyon chapters with numbered walls | Resume the last wall or open the map |
| Search | Place photos for areas, text for routes | Compact index grouped by canyon, grade in a fixed column | Results linked to the visible terrain, with an always-available list |
| Map | Selected location opens a photographic strip | Map key uses the same numbers as the list | Keep the selected pin and route panel in sync |
| Saved, climbed and profile | Photo covers by area | Personal logbook grouped by wall, with climb dates | Saved places plus an activity list |
| Scan and upload | Large viewfinder with one capture action | A short illustrated sequence and a numbered queue | Coverage overlay, count and retry controls |
| Moderation | Image-led review queue | Index of pending scans, grouped by area | List and model side by side with explicit draw and review modes |
| Sign-in and settings | Short, quiet forms under a small masthead | Labeled rows and section rules | High-contrast rows with text states next to each switch |

## Design checks for the next pass

1. **Protect the guide when coverage is uneven.** [Red-Point](https://www.red-point3d.com/features) separates finding a climb, reading an image topo and exploring a model. [KAYA](https://kayaclimb.com/share-download) and [Rockfax Digital](https://rockfax.com/climbing-guides/about-rockfax-digital/) make offline access part of their guide offerings. A bookmark and a downloaded wall should have separate states. Only show offline availability after verifying the device cache.
2. **Keep the wall optional.** [Trail previews](https://support.alltrails.com/hc/en-us/articles/37212870983700-Trail-previews-on-trail-pages) offer a useful comparison for placing a richer view inside a route page. Keep this project's still on Home. Fetch the model only after opening it. Keep the grade list available during a failed load.
3. **Make feedback visible in sunlight.** Give each press a fill or stroke change as well as motion. Preserve the moderator dashboard's responsive icons, keyboard focus and haptics setting. Use the [W3C enhanced contrast guidance](https://www.w3.org/WAI/WCAG21/Understanding/contrast-enhanced) as a stretch goal for critical text and [motion guidance](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions) for transitions. Test bright rock, dark rock and larger text on devices.
4. **Test the same tasks in each direction.** Find Smitten by grade, save it, find Trix, explain whether it has a line, and return to the original wall. Record wrong selections, backtracks and whether a climber mistakes a bookmark for a download. Compare a long list with one that has no model. No user study has been run.

## Research and verification

I inspected 55 Mobbin results across 36 iOS screens, 6 desktop web screens and 13 website sections. These are result counts, including repeat designs. I also searched 18 visual themes spanning climbing topos, terrain, sports photography, print guides and digital archives. The linked examples above are the ones that informed these choices. Mobbin's phone examples are iOS. Figma was available for an editable handoff. The previews run locally in HTML, CSS and JavaScript, with no external publishing.

Headless Chrome checks covered 14 viewport sizes for each direction and the route flow at 320, 390 and 1280 pixels wide. I checked the comparison switcher, line selection, zoom, panning, search and empty results, sorting, saving, removal, Back and reduced motion. Expo Go, full sun, assistive technology, haptics and the live model still need device testing if a direction moves into the app.

[Artwork, prompts and font licenses](assets/README.md)
