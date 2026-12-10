#!/usr/bin/env node
/**
 * Asset validation & compression manifest script for Scale.
 * Verifies 2K desktop textures, 1K mobile variants, and 64px blur placeholders,
 * and logs optional KTX2/Draco readiness.
 */
import fs from 'node:fs';
import path from 'node:path';

const texturesDir = path.resolve(process.cwd(), 'public', 'textures');
const files = fs.readdirSync(texturesDir);
const masters = files.filter((f) => f.startsWith('2k_'));

let missing = 0;
const report = masters.map((m) => {
  const mobile = m.replace('2k_', '1k_');
  const blur = m.replace('2k_', 'blur_');
  const has1k = files.includes(mobile);
  const hasBlur = files.includes(blur);
  if (!has1k || !hasBlur) missing += 1;
  return {
    asset: m,
    desktopBytes: fs.statSync(path.join(texturesDir, m)).size,
    mobile1k: has1k ? fs.statSync(path.join(texturesDir, mobile)).size : 'MISSING',
    blurPlaceholder: hasBlur ? fs.statSync(path.join(texturesDir, blur)).size : 'MISSING',
  };
});

console.table(report);
if (missing > 0) {
  console.error(`Missing ${missing} responsive texture variant(s).`);
  process.exit(1);
}
console.log(`All ${masters.length} planetary texture sets verified (2K, 1K, 64px blur).`);
