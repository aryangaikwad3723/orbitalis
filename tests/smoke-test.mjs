#!/usr/bin/env node
/**
 * Smoke & Performance Budget Verification Suite for Scale
 * Tests every route, SSG planet HTML, dynamic OG image, 404, live API fallback,
 * and measures initial gzipped JS chunk budgets.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3045';

async function checkRoute(route, expectedStatus = 200, mustContain = []) {
  const res = await fetch(`${BASE}${route}`);
  assert.equal(res.status, expectedStatus, `${route} expected ${expectedStatus}, got ${res.status}`);
  const text = await res.text();
  const plain = text.replace(/<!--[\s\S]*?-->/g, '');
  for (const needle of mustContain) {
    assert.ok(plain.includes(needle), `${route} missing expected content: "${needle}"`);
  }
  console.log(`PASS ${res.status} ${route} (${text.length} chars)`);
  return text;
}

async function run() {
  // 1. Core routes
  const homeHtml = await checkRoute('/', 200, ['Eight worlds.', 'One star.', '15 m away', 'Orbitalis']);
  await checkRoute('/explore', 200, ['Visual', 'True distance', 'True size', 'Right now']);
  await checkRoute('/compare', 200, ['Compare worlds', 'Your birthday sky']);
  await checkRoute('/missions', 200, ['Robots in the void', 'Voyager 1']);
  await checkRoute('/quiz', 200, ['Question 1 of 8']);
  await checkRoute('/about', 200, ['Solar System Scope', 'NASA NSSDC']);
  await checkRoute('/sitemap.xml', 200, ['/planet/saturn', '/explore']);
  await checkRoute('/robots.txt', 200, ['sitemap.xml']);
  await checkRoute('/this-route-does-not-exist', 404, ['Lost in space']);

  // 2. All 8 SSG planet detail pages + OG images
  const slugs = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
  for (const slug of slugs) {
    await checkRoute(`/planet/${slug}`, 200, ['application/ld+json', 'Distance from Sun', 'Sources:']);
    const ogRes = await fetch(`${BASE}/planet/${slug}/opengraph-image`);
    assert.equal(ogRes.status, 200, `OG image failed for ${slug}`);
    assert.ok((ogRes.headers.get('content-type') || '').includes('image/png'));
    console.log(`PASS 200 /planet/${slug}/opengraph-image`);
  }
  for (const slug of ['pluto', 'bennu', 'halley']) {
    await checkRoute(`/body/${slug}`, 200, ['application/ld+json', 'Mean distance']);
  }
  for (const routeOg of ['/compare/opengraph-image', '/missions/opengraph-image', '/quiz/opengraph-image']) {
    const ogRes = await fetch(`${BASE}${routeOg}`);
    assert.equal(ogRes.status, 200, `OG image failed for ${routeOg}`);
    assert.ok((ogRes.headers.get('content-type') || '').includes('image/png'));
    console.log(`PASS 200 ${routeOg}`);
  }

  // 3. Live Space API route (verifies non-blocking JSON shape + snapshot fallback)
  const apiRes = await fetch(`${BASE}/api/space`);
  assert.equal(apiRes.status, 200);
  const apiJson = await apiRes.json();
  assert.ok(typeof apiJson.iss?.latitude === 'number', 'Missing ISS telemetry');
  assert.ok(typeof apiJson.marsWeather?.minTempC === 'number', 'Missing Mars weather');
  assert.ok(Array.isArray(apiJson.launches) && apiJson.launches.length > 0, 'Missing launches');
  assert.ok(typeof apiJson.spaceWeather?.kpIndex === 'number', 'Missing NOAA spaceWeather');
  assert.ok(Array.isArray(apiJson.nearEarthAsteroids) && apiJson.nearEarthAsteroids.length > 0, 'Missing JPL NEOs');
  assert.ok(Array.isArray(apiJson.dsnLinks) && apiJson.dsnLinks.length > 0, 'Missing NASA DSN links');
  assert.ok(typeof apiJson.astronauts?.count === 'number', 'Missing Open Notify astronauts');
  assert.ok(typeof apiJson.isroSpacecraftCount === 'number', 'Missing ISRO spacecraft count');
  assert.ok(typeof apiJson.epicEarth?.date === 'string', 'Missing DSCOVR EPIC data');
  console.log(`PASS 200 /api/space (offlineSnapshot=${apiJson.isOfflineSnapshot}, Kp=${apiJson.spaceWeather.kpIndex}, wind=${apiJson.spaceWeather.solarWindKms}km/s, DSN=${apiJson.dsnLinks.length}, NEO=${apiJson.nearEarthAsteroids.length})`);

  const catRes = await fetch(`${BASE}/api/catalog?group=stations`);
  assert.equal(catRes.status, 200);
  const catJson = await catRes.json();
  assert.ok(Array.isArray(catJson.satellites) && catJson.satellites.length > 0, 'Missing catalog satellites');
  assert.ok(Array.isArray(catJson.spacecraft) && catJson.spacecraft.length >= 7, 'Missing catalog spacecraft');
  assert.ok(Array.isArray(catJson.fireballs) && catJson.fireballs.length > 0, 'Missing catalog fireballs');
  assert.ok(Array.isArray(catJson.sentry) && catJson.sentry.length > 0, 'Missing catalog sentry');
  assert.ok(Array.isArray(catJson.todayFlybys) && catJson.todayFlybys.length > 0, 'Missing catalog todayFlybys');
  console.log(`PASS 200 /api/catalog (mode=${catJson.sourceMode}, sats=${catJson.satellites.length}, craft=${catJson.spacecraft.length}, fireballs=${catJson.fireballs.length})`);

  const sbdbRes = await fetch(`${BASE}/api/sbdb?sstr=101955`);
  assert.equal(sbdbRes.status, 200);
  const sbdbJson = await sbdbRes.json();
  assert.ok(sbdbJson.semiMajorAxisAU, 'Missing Bennu semiMajorAxisAU');
  console.log(`PASS 200 /api/sbdb?sstr=101955 (${sbdbJson.fullname})`);

  const bodiesRes = await fetch(`${BASE}/api/bodies?q=titan`);
  assert.equal(bodiesRes.status, 200);
  const bodiesJson = await bodiesRes.json();
  assert.ok(Array.isArray(bodiesJson.bodies) && bodiesJson.bodies.length > 0, 'Missing Solar System bodies search results');
  console.log(`PASS 200 /api/bodies?q=titan (${bodiesJson.bodies.length} matches)`);

  // 4. Initial HTML script chunk gzip budget check (< 200 KB before lazy 3D chunk)
  const scriptSrcs = [...homeHtml.matchAll(/src="(\/_next\/static\/chunks\/[^"]+\.js)"/g)].map((m) => m[1]);
  const uniqueSrcs = [...new Set(scriptSrcs)];
  let totalGzipBytes = 0;
  for (const s of uniqueSrcs) {
    const filePath = path.join(process.cwd(), '.next', s.replace(/^\/_next\//, ''));
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      const gz = zlib.gzipSync(buf).length;
      totalGzipBytes += gz;
    }
  }
  const kb = (totalGzipBytes / 1024).toFixed(1);
  console.log(`Initial script tags on /: ${uniqueSrcs.length} chunks, ${kb} KB gzipped total`);
  assert.ok(totalGzipBytes < 200 * 1024, `Initial JS gzipped (${kb} KB) exceeds 200 KB budget!`);
  console.log('ALL SMOKE & BUDGET CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
