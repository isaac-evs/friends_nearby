// Logo grande de ¿Jalas? para video y presentaciones: el "¿?" + la marca "¿jalas?", en 4K (3840×2160), sobre fondo claro, oscuro y transparente.
// Mismo "¿?" y mismos colores que frontend/scripts/build-icons.mjs (tokens de docs/design/theme.css). Tipografía: Plus Jakarta Sans 800 (Google Fonts).
// Uso: `npm run logo` (necesita Chromium de Playwright y conexión, por la tipografía).
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const q = (cx, flip, dot) => {
  const y0 = 150
  const g = `<path d="M${cx - 50} ${y0 + 52} C${cx - 50} ${y0} ${cx + 50} ${y0} ${cx + 50} ${y0 + 52} C${cx + 50} ${y0 + 96} ${cx} ${y0 + 100} ${cx} ${y0 + 138}" fill="none" stroke="#FFFFFF" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${cx}" cy="${y0 + 196}" r="26" fill="${dot}"/>`
  return flip ? `<g transform="rotate(180 ${cx} 256)">${g}</g>` : g
}
const mark = `<svg viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#3D3BD4"/>${q(176, true, '#FFFFFF')}${q(336, false, '#FF7A45')}</svg>`

const page = (bg, ink, qColor) => `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@800&display=swap" rel="stylesheet">
<style>*{margin:0;box-sizing:border-box}html,body{width:1920px;height:1080px;background:${bg};display:flex;align-items:center;justify-content:center;font-family:"Plus Jakarta Sans",sans-serif}
.lock{display:flex;align-items:center;gap:72px}svg{width:440px;height:440px;filter:drop-shadow(0 30px 60px rgba(61,59,212,.30))}
.w{font-size:320px;font-weight:800;letter-spacing:-0.07em;line-height:1;color:${ink}}.w b{color:${qColor};font-weight:800}</style>
<div class="lock">${mark}<div class="w">¿jalas<b>?</b></div></div>`

mkdirSync('../docs/brand', { recursive: true })
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 })
const variants = [
  ['jalas-logo-4k.png', page('#F6F6F8', '#111114', '#3D3BD4'), false],
  ['jalas-logo-4k-dark.png', page('#111114', '#FFFFFF', '#FF7A45'), false],
  ['jalas-logo-4k-transparent.png', page('transparent', '#111114', '#3D3BD4'), true],
]
for (const [file, html, transparent] of variants) {
  const p = await ctx.newPage()
  await p.setContent(html)
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(300)
  await p.screenshot({ path: `../docs/brand/${file}`, omitBackground: transparent })
  console.log('✓ docs/brand/' + file)
  await p.close()
}
await browser.close()
