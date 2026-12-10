import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const html = fs.readFileSync('.next/server/app/index.html', 'utf8');
let totalGz = 0;
let syncGz = 0;

for (const match of html.matchAll(/<script[^>]+src="(\/_next\/static\/chunks\/[^"]+\.js)"[^>]*>/g)) {
  const s = match[1];
  const p = path.join('.next', s.replace(/^\/_next\//, ''));
  if (!fs.existsSync(p)) continue;
  const raw = fs.readFileSync(p);
  const gz = zlib.gzipSync(raw).length;
  totalGz += gz;
  const isAsync = match[0].includes('async');
  if (!isAsync) syncGz += gz;
  const txt = raw.toString('utf8');
  const markers = ['THREE', 'gsap', 'ScrollTrigger', 'framer', 'domAnimation', 'lenis', 'react-dom', 'zustand']
    .filter((k) => txt.includes(k))
    .join(',');
  console.log(`${isAsync ? 'ASYNC' : 'SYNC '} ${(gz / 1024).toFixed(1).padStart(6)} KB gz | ${s.split('/').pop()} | ${markers || 'app'}`);
}
console.log(`SYNC total: ${(syncGz / 1024).toFixed(1)} KB gz | ALL script tags: ${(totalGz / 1024).toFixed(1)} KB gz`);
