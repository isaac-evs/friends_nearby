// Genera los iconos de la app (¿Jalas?) desde UNA sola definición: el "¿?" de la marca, dibujado con trazos (sin tipografías).
// Colores = tokens de docs/design/theme.css (primary, accent, blanco). Uso: `npm run icons` (necesita Chromium de Playwright).
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const PRIMARY = '#3D3BD4' // --color-primary
const ACCENT = '#FF7A45' // --color-accent
const WHITE = '#FFFFFF'

// Un "?" centrado en x = cx; `flip` lo gira 180° para hacer el "¿".
const q = (cx, flip, dot) => {
  const y0 = 150
  const g = `<path d="M${cx - 50} ${y0 + 52} C${cx - 50} ${y0} ${cx + 50} ${y0} ${cx + 50} ${y0 + 52} C${cx + 50} ${y0 + 96} ${cx} ${y0 + 100} ${cx} ${y0 + 138}" fill="none" stroke="${WHITE}" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${cx}" cy="${y0 + 196}" r="26" fill="${dot}"/>`
  return flip ? `<g transform="rotate(180 ${cx} 256)">${g}</g>` : g
}
const mark = `${q(176, true, WHITE)}${q(336, false, ACCENT)}`

// `radius`: esquinas del fondo (0 = a sangre, como piden iOS y los iconos "maskable"). `scale`: encoge la marca dentro del fondo.
const svg = ({ radius = 0, scale = 1 }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" rx="${radius}" fill="${PRIMARY}"/><g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${mark}</g></svg>\n`

mkdirSync('public', { recursive: true })
writeFileSync('public/icon.svg', svg({ radius: 112 }))

const targets = [
  { file: 'public/favicon-32.png', size: 32, svg: svg({ radius: 112 }) },
  { file: 'public/apple-touch-icon.png', size: 180, svg: svg({}) },
  { file: 'public/icon-192.png', size: 192, svg: svg({ radius: 112 }) },
  { file: 'public/icon-512.png', size: 512, svg: svg({ radius: 112 }) },
  { file: 'public/icon-maskable-512.png', size: 512, svg: svg({ scale: 0.86 }) },
]

const browser = await chromium.launch()
const page = await browser.newPage()
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size })
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${t.size}px;height:${t.size}px}</style>${t.svg}`)
  await page.screenshot({ path: t.file, omitBackground: true, clip: { x: 0, y: 0, width: t.size, height: t.size } })
  console.log('✓', t.file)
}
await browser.close()
