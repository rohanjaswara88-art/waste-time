# Waste Time: asset status and licences

Everything below is either generated in code or CC0 (public domain). No attribution is legally required for the
CC0 files, but the credits in the Ending section thank Poly Haven anyway.

| Asset | Source | Licence | Notes |
|---|---|---|---|
| Pocket watch, live 3D (Rooms I) | Poly Haven `pocket_watch`, glTF in `public/models/pocket_watch/{1k,2k}` | CC0 | 2k textures on the high tier, 1k elsewhere |
| Landing + expand watch stills | `public/img/watch-hero.png`, `watch-wide.webp`: offline renders of the CC0 watch, desaturated to silver, with chrome and lime orbit rings | CC0 (derived) | Baked once; the live model is not loaded on the landing |
| Compass, mantel clock, alarm clock, oil lamp (Rooms) | Poly Haven `seadogs_compass`, `mantel_clock_01`, `alarm_clock_01`, `vintage_oil_lamp`, 1k glTF in `public/models/` | CC0 | Loaded lazily when the Rooms section is near; brass albedo is cooled in `scenes/shared/Model.tsx` |
| Studio lighting (HDRI) | Poly Haven studio HDRI, `public/hdri/studio.hdr` | CC0 | Image-based lighting for all metals and glass |
| Ambient drone, hiss, tick, hover, whoosh, chime | `src/audio/synth.ts` (synthesised WAV blobs) | Original | TEMPORARY: replace with mastered audio loaded by `soundEngine.ts` |
| Fonts | Google Fonts: Bricolage Grotesque, Instrument Serif, Hanken Grotesk, DM Mono | OFL | Self-host for offline or privacy use |
| Halftone cursor reveal (landing watch) | `src/vendor/reactbits/HalftoneReveal.tsx` (React Bits) | MIT + Commons Clause | Local `transparent` prop, and the fade runs on wall-clock time: a swiped patch stays clean 10 s then recovers linearly |
| Smoke cursor (sitewide, black on paper, lime on dark) | `src/vendor/reactbits/GhostCursor.tsx` (React Bits) | MIT + Commons Clause | Off on the landing and the sand table (`data-no-ghost`), on touch devices and with reduced motion |
| Expanding frame (second slide only) | `src/vendor/reactbits/ScrollExpand.tsx` (React Bits) | MIT + Commons Clause | Used once, right after the landing |
| Scroll pen line | `src/components/ScrollLine` | Original | One page-long SVG pen stroke, top to bottom, wandering and looping; only grows as you scroll |
| Sand table (Workshop) | `src/lib/sandSim.ts`, `src/sections/Sandbox` | Original | Cellular automaton, shaded grains, two ledges; hold to pour, double-click for a heap |
| Film grain | CSS grain overlay in `hero.css` (`.paper`) | Original | |

## Palette
Charcoal `#0c0d0c / #131413`, paper `#eceee8`, chrome grey, and one accent: acid lime `#c9f257`.
Light sections use black ink, dark sections use lime; `useSectionTheme` switches the cursor and pen line to match. Room backdrops are one plain colour each: lime, lilac, ice blue, indigo (`roomData.ts`).

## Debug switches
- `?tier=low|mid|high` forces the rendering quality tier.
