#!/usr/bin/env node
/**
 * validate_palette.js — Chart palette accessibility validator
 * Checks WCAG contrast (≥3:1 on white), pairwise distinguishability (ΔE ≥ 20),
 * and simulated deuteranopia distinguishability.
 *
 * Usage: node scripts/validate_palette.js
 */

const fs = require('fs');
const path = require('path');

/* ─── Color utilities ─── */

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.substring(0, 2), 16),
    parseInt(h.substring(2, 4), 16),
    parseInt(h.substring(4, 6), 16),
  ];
}

function srgbToLinear(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance([r, g, b]) {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

function contrastRatio(hex1, hex2) {
  const l1 = relativeLuminance(hexToRgb(hex1));
  const l2 = relativeLuminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/* ─── CIE Lab for ΔE ─── */

function rgbToLab(rgb) {
  let [r, g, b] = rgb.map(c => {
    const s = c / 255;
    return s > 0.04045 ? Math.pow((s + 0.055) / 1.055, 2.4) : s / 12.92;
  });
  // sRGB → XYZ (D65)
  let x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
  let y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750) / 1.00000;
  let z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;
  [x, y, z] = [x, y, z].map(v => v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

function deltaE(hex1, hex2) {
  const [l1, a1, b1] = rgbToLab(hexToRgb(hex1));
  const [l2, a2, b2] = rgbToLab(hexToRgb(hex2));
  return Math.sqrt((l1 - l2) ** 2 + (a1 - a2) ** 2 + (b1 - b2) ** 2);
}

/* ─── Deuteranopia simulation (Brettel) ─── */

function simulateDeuteranopia(rgb) {
  const [r, g, b] = rgb.map(srgbToLinear);
  const nr = 0.625 * r + 0.375 * g;
  const ng = 0.7 * r + 0.3 * g;
  const nb = 0.3 * g + 0.7 * b;
  return [nr, ng, nb].map(c => {
    const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, s)) * 255);
  });
}

function deltaESimulated(hex1, hex2) {
  const sim1 = simulateDeuteranopia(hexToRgb(hex1));
  const sim2 = simulateDeuteranopia(hexToRgb(hex2));
  const [l1, a1, b1] = rgbToLab(sim1);
  const [l2, a2, b2] = rgbToLab(sim2);
  return Math.sqrt((l1 - l2) ** 2 + (a1 - a2) ** 2 + (b1 - b2) ** 2);
}

/* ─── Parse palette from index.css ─── */

function parsePalette(cssPath) {
  const css = fs.readFileSync(cssPath, 'utf-8');
  const palette = {};
  const re = /--color-(chart-\d+|channel-\w+):\s*(#[0-9a-fA-F]{6})/g;
  let m;
  while ((m = re.exec(css))) {
    palette[m[1]] = m[2];
  }
  return palette;
}

/* ─── Main ─── */

const cssPath = path.resolve(__dirname, '..', 'src', 'index.css');
const palette = parsePalette(cssPath);
const names = Object.keys(palette);

if (names.length === 0) {
  console.error('❌ No chart/channel tokens found in index.css');
  process.exit(1);
}

console.log(`\n🎨 Validating ${names.length} palette tokens\n`);

let failures = 0;
const WHITE = '#FFFFFF';
const MIN_CONTRAST = 3;
const MIN_DE = 20;
const MIN_DE_CVD = 12;

// 1. Contrast on white
console.log('── Contrast vs white (≥ 3:1) ──');
for (const name of names) {
  const cr = contrastRatio(palette[name], WHITE);
  const ok = cr >= MIN_CONTRAST;
  const mark = ok ? '✅' : '❌';
  console.log(`  ${mark} ${name.padEnd(16)} ${palette[name]}  ratio ${cr.toFixed(2)}:1`);
  if (!ok) failures++;
}

// 2. Pairwise ΔE
console.log('\n── Pairwise ΔE (≥ 20) ──');
for (let i = 0; i < names.length; i++) {
  for (let j = i + 1; j < names.length; j++) {
    const de = deltaE(palette[names[i]], palette[names[j]]);
    const ok = de >= MIN_DE;
    const mark = ok ? '✅' : '⚠️';
    if (!ok) {
      console.log(`  ${mark} ${names[i]} ↔ ${names[j]}  ΔE=${de.toFixed(1)}`);
      failures++;
    }
  }
}

// 3. CVD distinguishability
console.log('\n── Deuteranopia ΔE (≥ 12) ──');
for (let i = 0; i < names.length; i++) {
  for (let j = i + 1; j < names.length; j++) {
    const de = deltaESimulated(palette[names[i]], palette[names[j]]);
    const ok = de >= MIN_DE_CVD;
    const mark = ok ? '✅' : '⚠️';
    if (!ok) {
      console.log(`  ${mark} ${names[i]} ↔ ${names[j]}  ΔE(cvd)=${de.toFixed(1)}`);
      failures++;
    }
  }
}

console.log(`\n${failures === 0 ? '✅ All checks passed!' : `❌ ${failures} issue(s) found`}\n`);
process.exit(failures > 0 ? 1 : 0);
