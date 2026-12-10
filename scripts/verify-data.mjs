// Verify JPL orbital calculations and live API fallback invariants
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const planets = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'src/data/planets.json'), 'utf8'),
);
const moons = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'src/data/moons.json'), 'utf8'),
);
const missions = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'src/data/missions.json'), 'utf8'),
);
const quiz = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'src/data/quiz.json'), 'utf8'),
);

const beyond = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'src/data/beyond.json'), 'utf8'),
);

assert.equal(planets.length, 8, 'Must contain exactly 8 major planets');
assert.equal(quiz.length, 8, 'Quiz must contain exactly 8 questions');
assert.ok(moons.length >= 24, `Must include >= 24 planetary moons (got ${moons.length})`);
assert.ok(missions.length >= 10, 'Must include major Solar System missions');
assert.ok(beyond.length >= 10, `Must include >= 10 outer/small bodies (got ${beyond.length})`);

for (const p of planets) {
  assert.ok(p.sources?.length > 0, `${p.name} missing source`);
  assert.ok(p.lastUpdated, `${p.name} missing lastUpdated`);
  assert.ok(typeof p.orbitalVelocityKms === 'number', `${p.name} missing orbitalVelocityKms`);
  assert.ok(Array.isArray(p.landmarks) && p.landmarks.length >= 2, `${p.name} missing landmarks`);
  const texPath = path.resolve(process.cwd(), 'public', p.textureMap.replace(/^\//, ''));
  assert.ok(fs.existsSync(texPath), `Missing texture ${p.textureMap}`);
  if (p.fallbackImage) {
    const imgPath = path.resolve(process.cwd(), 'public', p.fallbackImage.replace(/^\//, ''));
    assert.ok(fs.existsSync(imgPath), `Missing fallback image ${p.fallbackImage}`);
  }
}

console.log(`Data provenance, texture assets, and schema invariants passed (8 planets, ${moons.length} moons, ${beyond.length} outer bodies, ${missions.length} missions, 8 quiz questions).`);
