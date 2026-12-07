<p align="center">
  <img src="docs/hero.svg" alt="Waste Time. A museum of unhurried hours." width="100%">
</p>

<p align="center">
  <a href="https://rohanjaswara88-art.github.io/waste-time/"><b>▶ Live site</b></a> &nbsp;·&nbsp;
  <a href="#-how-its-made">How it's made</a> &nbsp;·&nbsp;
  <a href="#-problems-we-hit">Problems and fixes</a> &nbsp;·&nbsp;
  <a href="ASSETS.md">Assets and licences</a>
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-000?logo=threedotjs&logoColor=white">
  <img alt="GSAP" src="https://img.shields.io/badge/GSAP-0ae448?logo=greensock&logoColor=black">
  <img alt="WebGL2" src="https://img.shields.io/badge/WebGL2_/_GLSL-990000">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-646cff?logo=vite&logoColor=white">
</p>

**Waste Time** is a scroll-driven site about doing nothing well. It has no funnel, no signup and no goal.
Everything on it is something to play with: a watch you wipe clean, four antiques you turn by hand, and a table of sand you pour.

<img src="docs/pen.svg" alt="" width="100%">

## 👀 What you'll see

| | |
|---|---|
| ![Landing](docs/img/landing.jpg) | ![Expand](docs/img/expand.jpg) |
| **Landing.** A halftone-printed watch. Swipe over it and the print wipes away to show the real object, then creeps back in 10 seconds. | **Expand.** The frame opens to full screen as you scroll. |
| ![Room](docs/img/room-2.jpg) | ![Sand](docs/img/sand.jpg) |
| **Rooms.** Four real 3D scans. Drag to turn them. Each opens in its own way. | **Workshop.** Hold to pour sand, double-click to drop a heap. |

Across the whole page, one **pen line** starts at the top and wanders left and right, and only grows when you scroll.

## 🛠 How it's made

| Layer | Tools | What it does here |
|---|---|---|
| App | React 19, TypeScript (strict), Vite | Sections, state, fast builds |
| 3D | Three.js, React Three Fiber, drei | Four room scenes in one shared canvas |
| Shaders | GLSL (WebGL2) | Halftone print and smoke cursor (from React Bits, extended here), colour-cooling patch for the scans |
| Motion | GSAP, ScrollTrigger, SplitText | Text reveals, scroll scenes, the pen line |
| Scroll | Lenis | Smooth scroll, speed-based skew |
| Components | React Bits (HalftoneReveal, GhostCursor, ScrollExpand) | Reveal cursor, smoke cursor, expanding frame |
| Assets | Poly Haven (CC0 scans and lighting) | Watch, compass, clocks, lamp |
| Workflow | Git, GitHub Actions, GitHub Pages, Claude Code | Pair programming, CI, hosting |

**The recipe:** pick a tight palette (charcoal, paper, chrome, one lime) → use free scans → put one big idea on each screen → make every interaction feel good → keep it fast.

## 🧩 Problems we hit

| Problem | How it was fixed |
|---|---|
| Two cursor effects fought each other on the landing | The smoke cursor now ignores any area marked `data-no-ghost` |
| The reveal healed too slowly on slow devices | The fade runs on real elapsed time, so it is always 10 seconds |
| A live 3D watch was too heavy for phones on the first screen | A baked render plus the halftone shader gives the same look cheaply |
| Four 3D canvases would cost four GPU contexts | One canvas, one `View` per room; it sleeps when off screen and loads only when near |
| The old brass scans clashed with the palette | A shader patch (`onBeforeCompile`) cools the colour without new textures |
| The first sand hourglass looked pixelated | Rebuilt as a sand table with shaded grains, and it stops drawing once settled |
| A CSS `transition` made GSAP read wrong start values (pills vanished) | Removed the transform transition and animated it in one place |
| The big wordmark clipped or stacked after text-splitting | Inline words plus a centring override on the split wrappers |
| Assets broke on GitHub Pages (`/repo/` path) | Base path set only in CI; every asset URL uses `import.meta.env.BASE_URL` |

## ✨ What's special

- **One clear idea per screen.** No walls of text; every word earns its place.
- **Built to run on phones.** Three quality tiers, idle-aware rendering, lazy 3D. The first load is about 160 KB of JavaScript (gzipped).
- **Mostly custom code.** The sand simulation, the page-long pen line, the credits animation and the room reveals are written from scratch; the cursor effects are adapted from React Bits.
- **Accessible by default.** Reduced-motion support, keyboard control of the 3D objects, readable contrast.

## 💼 Where these skills are used

| Skill shown here | Where it's used in industry |
|---|---|
| WebGL / GLSL shaders | Games, data visualisation, mapping, AR/VR |
| Real-time 3D on the web | E-commerce product viewers, real estate, automotive configurators |
| Scroll and motion design | Creative agencies, product launch pages, interactive stories |
| Performance work (lazy loading, GPU budgets) | Any large front-end: fintech, SaaS, media |
| React and TypeScript architecture | Almost every modern web team |

## ▶ Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build
```

Add `?tier=low` to the URL to force the lightest rendering mode.

## 📄 Credits and licences

Designed and directed by **Rohan Jaswara**, built together with Claude Code. 3D scans and lighting are CC0 from
[Poly Haven](https://polyhaven.com). The reveal cursor, smoke cursor and expanding frame are adapted from
[React Bits](https://reactbits.dev) (MIT + Commons Clause). Fonts are Google Fonts (OFL). See [ASSETS.md](ASSETS.md) for the full list.
