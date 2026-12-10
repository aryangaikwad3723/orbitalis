# Orbitalis — A Journey Through Our Solar System

> Eight worlds. One star. A quiet 3D journey across 4.5 billion kilometres of mostly empty space.

## Architecture & Tech Stack
- **Framework:** Next.js 16 (App Router, TypeScript, static/SSG generation across `/planet/[slug]` and `/body/[slug]`)
- **3D & Shaders:** Three.js, React Three Fiber, `@react-three/drei`, `@react-three/postprocessing`, custom GLSL shaders (Earth day/night + city lights + cloud shear, Saturn analytical ring & planet shadows, Jupiter zonal storms + Great Red Spot, Fresnel atmospheric limbs, procedural turbulent Sun, instanced asteroid & Kuiper belts)
- **Motion, Audio & UI:** GSAP ScrollTrigger + Lenis smooth scroll, procedural Web Audio SFX & planet resonance soundscape, Framer Motion transitions, Zustand state persistence
- **Astronomy & Live Data:** NASA JPL J2000 Keplerian ephemeris solver (`src/lib/astronomy/orbital.ts`), Solar System OpenData, NASA JPL SSD (SBDB / CAD / Sentry / Fireballs), CelesTrak NORAD TLEs, NOAA SWPC, DSCOVR EPIC, NASA APOD, Launch Library 2, and Spaceflight News API v4

## Routes
- `/` — Guided Tour (Hero, Optical Scale Bench, 8-Planet Journey, Light-Travel Photon Beam, Outer Worlds Showcase, Pale Blue Dot Finale, Crescent Portal Footer)
- `/explore` — Free Explore 3D orbital cockpit with JPL orbit tracks, Hohmann transfer calculator, slingshot simulator, date scrubber, and 3 animated scale modes (`Visual`, `True distance`, `True size`)
- `/planet/[slug]` — Statically generated per-planet 3D dossier with moons, telemetry tabs, atmospheric probe, voice-over captions, and shareable cards
- `/body/[slug]` — 3D inspector & orbital telemetry for dwarf planets, protoplanets, asteroids, and comets
- `/compare` — Planet vs Earth comparator, gravity-well escape simulator, Weight & Age calculator, and Birthday Sky chart + downloadable PNG card
- `/missions` — Spacecraft timeline, log-radial distance map, live NASA/NOAA telemetry, and interactive Satellites / Shuttles / Meteors / Asteroids explorer
- `/quiz` — 8 sourced scale intuition questions with downloadable score card
- `/about` — Complete API/media credits, licenses, educational disclaimer, privacy notice, and Expedition Passport

## Setup & Scripts
```bash
npm install
npm run dev
npm run build
node tests/smoke-test.mjs
```

## Optional Environment Variables
- `NASA_API_KEY` — Optional key for `/api/space` & `/api/catalog` NASA endpoints (falls back cleanly to `DEMO_KEY` and cached snapshot fallback when rate-limited or offline).
- `NEXT_PUBLIC_SITE_URL` — Live deployment URL for canonical links, JSON-LD, `sitemap.xml`, `robots.txt`, and OG metadata.
- `NEXT_PUBLIC_GITHUB_URL` — Repository URL override (`https://github.com/aryangaikwad3723/orbitalis` by default).

## Credits & Attribution
Designed & Developed by **Aryan Gaikwad**. Planetary figures sourced from NASA NSSDC Fact Sheets and JPL Horizons J2000 ephemerides; planetary textures from Solar System Scope (CC BY 4.0); spacecraft imagery and flare footage from NASA / ISAS / JAXA public archives.
