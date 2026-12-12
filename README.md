<div align="center">
  <img src="public/images/orbitalis-system-cover.png" alt="Orbitalis illustrated as an annotated map of the Solar System and planetary orbits" width="100%" />

  <h1>Orbitalis</h1>
  <p><strong>The Solar System is mostly empty.</strong><br />A guided 3D journey from the Sun to the edge of the planetary frontier.</p>

  <p>
    <a href="https://orbitalis-wheat.vercel.app/">Launch Orbitalis</a> ·
    <a href="https://orbitalis-wheat.vercel.app/explore">Open 3D Explore</a> ·
    <a href="https://github.com/aryangaikwad3723/orbitalis">GitHub repository</a> ·
    <a href="https://orbitalis-wheat.vercel.app/about">Sources & credits</a>
  </p>
</div>

<br />

## A journey across the real Solar System

Orbitalis is an interactive astronomy experience about scale, distance, and motion. Travel outward through all eight planets, watch a photon cross the vast distances between them, and continue beyond Neptune toward the small worlds and spacecraft at the edge of the Solar System.

Switch from the guided journey to a free 3D orbital view, compare worlds, explore current missions, or test your intuition with a short astronomy quiz.

## Explore

| Destination | What’s inside |
| --- | --- |
| [Guided journey](https://orbitalis-wheat.vercel.app/) | An immersive passage through the planets, a true-scale distance reveal, light-travel-time visualization, and a Pale Blue Dot finale. |
| [Free Explore 3D](https://orbitalis-wheat.vercel.app/explore) | Navigate a 3D Solar System with orbital paths, time controls, and visual, true-distance, and true-size views. |
| [Planet dossiers](https://orbitalis-wheat.vercel.app/planet/earth) | Explore each planet in 3D with physical facts, moons, and additional observations. |
| [Small-body dossiers](https://orbitalis-wheat.vercel.app/body/pluto) | Meet dwarf planets, asteroids, and comets beyond the main planetary tour. |
| [Compare worlds](https://orbitalis-wheat.vercel.app/compare) | Compare planetary properties and explore sky charts and gravity-based comparisons. |
| [Missions & live data](https://orbitalis-wheat.vercel.app/missions) | Browse spacecraft milestones, satellite data, and live Solar System catalogs. |
| [Cosmic quiz](https://orbitalis-wheat.vercel.app/quiz) | Test your sense of astronomical scale with sourced questions. |
| [About & credits](https://orbitalis-wheat.vercel.app/about) | Read the project’s data sources, media credits, and educational disclaimer. |

## Highlights

- **Feel the distances.** A proportional-scale reveal turns the space between worlds into a walkable journey.
- **Watch light travel.** Follow a photon from the Sun and compare its travel time to each planet.
- **Explore the planets in 3D.** Interactive worlds use custom shaders, atmosphere and ring effects, and detailed surface textures.
- **Go beyond the eight planets.** Inspect dwarf planets, asteroids, comets, and the spacecraft traveling through the outer Solar System.
- **Follow real orbital data.** Planet positions are calculated with a J2000 Keplerian ephemeris; the app also connects to public astronomy and spaceflight data sources.
- **Make it your own.** Use keyboard shortcuts, search, sound controls, and unit switching while moving through the experience.

## Built with

| Area | Tools |
| --- | --- |
| Web app | Next.js 16, React, TypeScript |
| 3D | Three.js, React Three Fiber, Drei, custom GLSL shaders |
| Motion | GSAP, ScrollTrigger, Lenis, Framer Motion |
| State & interaction | Zustand, Web Audio API |
| Astronomy | J2000 Keplerian orbital calculations and public Solar System data |

## Run locally

### Requirements

- Node.js 20 or newer
- npm

### Install and start

```bash
git clone https://github.com/aryangaikwad3723/orbitalis.git
cd orbitalis
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Build the production version with `npm run build`, then serve it with `npm run start`.

## Configuration

Orbitalis runs without credentials. Optional environment variables can be set in `.env.local`:

| Variable | Purpose |
| --- | --- |
| `NASA_API_KEY` | NASA API access. The app can fall back to `DEMO_KEY` and available cached data. |
| `NEXT_PUBLIC_SITE_URL` | Canonical public URL used for metadata, structured data, the sitemap, and robots rules. For the current deployment, use `https://orbitalis-wheat.vercel.app`. |
| `NEXT_PUBLIC_GITHUB_URL` | Repository URL displayed by the app. Defaults to [`aryangaikwad3723/orbitalis`](https://github.com/aryangaikwad3723/orbitalis). |

## Project structure

```text
src/
├── app/          Pages, layouts, metadata, and API routes
├── components/   Journey sections, interface elements, and 3D scenes
├── data/         Planetary, mission, quiz, and glossary content
└── lib/          Astronomy calculations, shared data, hooks, and utilities
public/
├── images/       Planetary and spacecraft imagery
├── textures/     Progressive-resolution planet maps
└── videos/       Featured space footage
```

## Data & attribution

Planetary facts draw on NASA NSSDC fact sheets and JPL ephemerides. The project also uses public data from NASA, Solar System OpenData, NOAA, CelesTrak, and spaceflight news services. Planet textures are credited to Solar System Scope under CC BY 4.0. NASA, ISAS, and JAXA media credits are listed in the project’s credit manifests and on the [About page](https://orbitalis-wheat.vercel.app/about).

Orbitalis is an educational visualization. Some views intentionally adjust planetary size or distance to make comparisons easier to see; the interface identifies true-scale views where available.

## Credits

Designed and developed by **Aryan Gaikwad**.
