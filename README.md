<div align="center">
  <img src="public/images/orbitalis-system-cover.png" alt="Orbitalis illustrated as an annotated map of the Solar System and planetary orbits" width="100%" />

  <h1>Orbitalis</h1>
  <p><strong>The Solar System is mostly empty.</strong><br />See its scale, worlds, and motion in an interactive 3D journey from the Sun to Voyager 1.</p>

  <p>
    <a href="https://orbitalis.space">Open the experience</a> ·
    <a href="https://orbitalis.space/explore">Explore the orbits</a> ·
    <a href="https://orbitalis.space/about">Sources & credits</a>
  </p>
</div>

<br />

## A different sense of scale

Orbitalis turns astronomical distances into something you can feel. Follow a guided passage through the planets, then leave the path and explore the system at your own pace. The distances are vast, the worlds are rendered in 3D, and the journey is grounded in real orbital data.

## Take a look around

| Destination | What you can do |
| --- | --- |
| [Guided journey](https://orbitalis.space) | Travel from the Sun through all eight planets, across interplanetary space, and out to the Pale Blue Dot. |
| [Explore](https://orbitalis.space/explore) | Navigate a 3D orbital cockpit, scrub dates, inspect orbit tracks, and compare visual, true-distance, and true-size scales. |
| [Planet dossiers](https://orbitalis.space/planet/earth) | Visit individual 3D worlds with moons, facts, telemetry, and shareable cards. |
| [Small bodies](https://orbitalis.space/body/pluto) | Inspect dwarf planets, asteroids, comets, and other bodies. |
| [Compare](https://orbitalis.space/compare) | Compare planets, try the gravity-well simulator, and see how your weight and age change elsewhere. |
| [Missions](https://orbitalis.space/missions) | Follow spacecraft milestones and browse live space and satellite data. |
| [Quiz](https://orbitalis.space/quiz) | Test your intuition for the scale of space and take away a score card. |

## Built for the journey

- **A real-time 3D Solar System** built with Three.js, React Three Fiber, and custom GLSL shaders for planetary surfaces, atmospheres, rings, and the Sun.
- **An astronomical foundation** with a J2000 Keplerian ephemeris solver and orbital data from NASA JPL and Solar System OpenData.
- **Live space data** from NASA, NOAA, CelesTrak, Launch Library 2, and Spaceflight News, with cached or graceful fallbacks where available.
- **A guided, tactile interface** shaped by scroll choreography, procedural sound, reduced-motion support, and responsive controls.
- **A field guide beyond the planets** with missions, small bodies, comparisons, a glossary, and source credits.

## Run it locally

### Requirements

- Node.js 20 or newer
- npm

### Start the development server

```bash
git clone https://github.com/aryangaikwad3723/orbitalis.git
cd orbitalis
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To create and serve a production build, run `npm run build` followed by `npm run start`.

## Configuration

The experience works without credentials. Add a `.env.local` file in the project root to customize these optional values:

| Variable | Purpose |
| --- | --- |
| `NASA_API_KEY` | NASA API access for space and catalog data. Without a key, the app uses `DEMO_KEY` and available cached fallbacks. |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL used for metadata, structured data, sitemap, and robots rules. |
| `NEXT_PUBLIC_GITHUB_URL` | Repository link shown by the site. |

## How the project is organized

```text
src/
├── app/          Routes, metadata, and API endpoints
├── components/   Interface, 3D scenes, and journey sections
├── data/         Planet, mission, quiz, and glossary content
└── lib/          Astronomy calculations, shared data, hooks, and utilities
public/
├── images/       Spacecraft and planetary imagery with source credits
├── textures/     Progressive-resolution maps for the 3D scenes
└── videos/       Featured space footage and attribution
```

## Data, media, and attribution

Orbitalis is an educational project. Planetary values draw on NASA NSSDC fact sheets and JPL ephemerides. Planet textures are credited to Solar System Scope under CC BY 4.0; spacecraft imagery and solar footage come from NASA, ISAS, and JAXA public archives. Live data providers and asset-by-asset credits are documented in the [About page](https://orbitalis.space/about) and in the credit manifests alongside the assets.

## Credits

Designed and developed by **Aryan Gaikwad**. If Orbitalis helped you see the Solar System differently, share the experience with someone curious about space.
