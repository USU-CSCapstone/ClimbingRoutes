# Round 2 · Home and navigation

[Open the interactive preview](journey.html) from disk. [Round 1](index.html) still contains the original three studies.

**Home answers where to start.** A featured area leads to a wall list or the map. Date Wall opens directly from its picture. The grade shortcuts lead into Explore. On a future national version the area could follow a climber's last visit, with an editorial pick for a first visit.

**Explore and Navigate show the same places.** Choose a grade in the list. Switch to Navigate to see the matching walls on a relief map. Pin numbers count matching routes. Tap a pin or step through the arrows to change the card, then open that wall. Back returns to the map at the same zoom. Navigate is a map preview without GPS or directions.

**Search and Profile remain one tap away.** Try searching for Smitten. Select its line, open Route details and save it. Profile shows the result under Saved. Mark climbed also works in memory. Reloading clears this guest session.

## What informed this version

- The app's [tab layout](../../../mobile/src/app/%28tabs%29/_layout.tsx) already separates Home, Explore, Map, Search and Profile. This study keeps those five destinations, labels the map Navigate and places the bar at the bottom on desktop too.
- On iOS, [AllTrails](https://mobbin.com/screens/63b4881a-3f1c-4f8c-8ad7-21aeb5c8a5bc?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) keeps the selected place above a persistent tab bar. [AllTrails](https://mobbin.com/screens/076143ea-6689-4d20-8060-18f6f7cdf7db?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) groups map filters with navigation. [AllTrails](https://mobbin.com/screens/8155ba5e-0212-428d-bccd-cd55c67af724?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) groups discovery content by place. The study uses an area cover and a direct wall shortcut for Home.
- The sample includes 23 climbs across four Logan Canyon walls. Names, grades and locations come from the [OpenBeta API](https://api.openbeta.io) under [CC0](https://docs.openbeta.io/faq/). The sample covers part of the canyon.
- [Logan Canyon relief](assets/logan-terrain.webp) was drawn from [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) with a 25 m contour interval. Source tiles use Web Mercator zoom 14, columns 3103 through 3106 and rows 6096 through 6099. [United States 3DEP terrain data courtesy of the U.S. Geological Survey](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- The [concept cover](assets/README.md) is illustrative. Date Wall uses the existing model still and three traced routes, with the other walls shown as lists. This study is separate from the Expo client. It has no account, uploads, native location or live 3D viewer.
