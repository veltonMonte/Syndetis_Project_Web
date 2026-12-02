// Generates the demo store's product illustrations as plain SVG files. No third-party images:
// every picture is drawn here from simple shapes, so the demo has no licensing question.
//   node scripts/demo-store/generate-images.mjs
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { products } from './catalog.mjs'

const out = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'public', 'images', 'demo')

const shapes = {
  mug: c => `<rect x="300" y="330" width="320" height="340" rx="38" fill="${c.main}"/><path d="M620 410h50a70 70 0 0 1 0 140h-50" fill="none" stroke="${c.main}" stroke-width="42"/><rect x="300" y="330" width="320" height="56" rx="28" fill="${c.dark}" opacity=".35"/>`,
  candle: c => `<rect x="330" y="380" width="260" height="300" rx="30" fill="${c.main}"/><rect x="330" y="470" width="260" height="90" fill="${c.light}"/><path d="M460 380v-60" stroke="${c.dark}" stroke-width="10"/><path d="M460 230c40 50 30 90 0 100c-30-10-40-50 0-100z" fill="#f4b740"/>`,
  notebook: c => `<rect x="300" y="260" width="330" height="440" rx="18" fill="${c.main}"/><rect x="300" y="260" width="44" height="440" fill="${c.dark}" opacity=".5"/><rect x="390" y="350" width="190" height="70" rx="8" fill="${c.light}"/><path d="M600 260v200" stroke="${c.accent}" stroke-width="16"/>`,
  tote: c => `<path d="M380 360c0-110 160-110 160 0" fill="none" stroke="${c.dark}" stroke-width="22"/><path d="M290 360h340l-30 330H320z" fill="${c.main}"/><circle cx="460" cy="520" r="54" fill="${c.accent}" opacity=".8"/>`,
  pot: c => `<path d="M460 340c-80-90-150-60-140-10c60 0 100 10 140 10zM460 340c70-110 150-80 150-30c-70 0-110 20-150 30zM460 340c-10-110 40-150 60-120c-20 40-40 80-60 120z" fill="#4f8a5b"/><path d="M330 400h260l-30 280H360z" fill="${c.main}"/><rect x="320" y="390" width="280" height="40" rx="10" fill="${c.dark}"/>`,
  lamp: c => `<path d="M330 420c0-140 260-140 260 0z" fill="${c.main}"/><rect x="450" y="420" width="20" height="230" fill="${c.dark}"/><ellipse cx="460" cy="665" rx="120" ry="26" fill="${c.dark}"/><ellipse cx="460" cy="430" rx="60" ry="14" fill="#ffe7a3"/>`,
  watch: c => `<rect x="410" y="200" width="100" height="520" rx="30" fill="${c.dark}"/><circle cx="460" cy="460" r="150" fill="${c.main}"/><circle cx="460" cy="460" r="122" fill="${c.light}"/><path d="M460 460V375M460 460l60 35" stroke="${c.dark}" stroke-width="12" stroke-linecap="round"/>`,
  headphones: c => `<path d="M310 520v-60a150 150 0 0 1 300 0v60" fill="none" stroke="${c.dark}" stroke-width="34"/><rect x="270" y="480" width="100" height="170" rx="44" fill="${c.main}"/><rect x="550" y="480" width="100" height="170" rx="44" fill="${c.main}"/>`,
  sunglasses: c => `<path d="M250 420h420" stroke="${c.dark}" stroke-width="20"/><rect x="260" y="410" width="170" height="130" rx="60" fill="${c.main}"/><rect x="490" y="410" width="170" height="130" rx="60" fill="${c.main}"/><path d="M430 450q30-24 60 0" fill="none" stroke="${c.dark}" stroke-width="16"/>`,
  backpack: c => `<rect x="320" y="290" width="280" height="400" rx="80" fill="${c.main}"/><rect x="360" y="480" width="200" height="150" rx="30" fill="${c.dark}" opacity=".45"/><path d="M400 290c0-70 120-70 120 0" fill="none" stroke="${c.dark}" stroke-width="20"/>`,
  bottle: c => `<rect x="400" y="230" width="120" height="70" rx="16" fill="${c.dark}"/><rect x="370" y="290" width="180" height="420" rx="60" fill="${c.main}"/><rect x="370" y="420" width="180" height="110" fill="${c.light}" opacity=".7"/>`,
  stool: c => `<ellipse cx="460" cy="330" rx="170" ry="44" fill="${c.main}"/><path d="M340 350l-50 340M580 350l50 340M420 360l-15 330M500 360l15 330" stroke="${c.dark}" stroke-width="22" stroke-linecap="round"/><path d="M320 560h280" stroke="${c.dark}" stroke-width="14"/>`,
  plate: c => `<ellipse cx="460" cy="520" rx="250" ry="120" fill="${c.dark}" opacity=".18"/><ellipse cx="460" cy="500" rx="250" ry="120" fill="${c.light}"/><ellipse cx="460" cy="495" rx="215" ry="100" fill="${c.main}"/><ellipse cx="460" cy="495" rx="150" ry="68" fill="none" stroke="${c.light}" stroke-width="6" opacity=".7"/>`,
  teapot: c => `<path d="M300 470q-90-20-80-110q40 40 110 70z" fill="${c.main}"/><path d="M620 440q90-30 70 80q-20 60-70 70" fill="none" stroke="${c.main}" stroke-width="30"/><ellipse cx="460" cy="520" rx="180" ry="160" fill="${c.main}"/><rect x="330" y="360" width="260" height="40" rx="20" fill="${c.dark}"/><circle cx="460" cy="340" r="26" fill="${c.dark}"/><path d="M370 470q90 30 180 0" fill="none" stroke="${c.light}" stroke-width="8" opacity=".5"/>`,
  board: c => `<rect x="250" y="330" width="420" height="300" rx="40" fill="${c.main}" transform="rotate(-8 460 480)"/><rect x="285" y="362" width="350" height="236" rx="26" fill="none" stroke="${c.dark}" stroke-width="10" opacity=".35" transform="rotate(-8 460 480)"/><circle cx="640" cy="372" r="22" fill="${c.bg2}" transform="rotate(-8 460 480)"/><path d="M330 450q130-30 250 10M320 520q140-20 260 0" stroke="${c.light}" stroke-width="8" opacity=".6" fill="none" transform="rotate(-8 460 480)"/>`,
  pitcher: c => `<path d="M360 300h200l-20 40q60 80 50 200q-10 120-40 150H370q-30-30-40-150q-10-120 50-200z" fill="${c.main}" opacity=".85"/><path d="M560 300l50-10-40 50" fill="${c.main}"/><path d="M590 400q90 20 70 130q-15 70-80 80" fill="none" stroke="${c.main}" stroke-width="28"/><path d="M390 380v290M430 370v300M470 370v300M510 370v300" stroke="${c.light}" stroke-width="10" opacity=".7"/><path d="M345 470h230" stroke="${c.dark}" stroke-width="6" opacity=".25"/>`,
  blanket: c => `<rect x="270" y="320" width="380" height="380" rx="36" fill="${c.main}"/><path d="M270 400h380M270 480h380M270 560h380M270 640h380" stroke="${c.dark}" stroke-width="10" opacity=".22"/><path d="M290 700v40M330 700v40M370 700v40M410 700v40M450 700v40M490 700v40M530 700v40M570 700v40M610 700v40" stroke="${c.dark}" stroke-width="10" stroke-linecap="round" opacity=".5"/><rect x="270" y="320" width="380" height="60" rx="30" fill="${c.light}" opacity=".7"/>`,
  pillow: c => `<path d="M290 330q170-40 340 0q40 170 0 340q-170 40-340 0q-40-170 0-340z" fill="${c.main}"/><path d="M330 370q130-25 260 0q30 130 0 260q-130 25-260 0q-30-130 0-260z" fill="none" stroke="${c.light}" stroke-width="8" stroke-dasharray="18 14" opacity=".8"/><circle cx="460" cy="500" r="14" fill="${c.dark}"/>`,
  mirror: c => `<path d="M420 210q40-60 80 0" fill="none" stroke="#8a5a32" stroke-width="16"/><circle cx="460" cy="470" r="240" fill="${c.main}"/><circle cx="460" cy="470" r="218" fill="${c.light}"/><path d="M340 380q60-90 170-100" stroke="#fff" stroke-width="22" stroke-linecap="round" opacity=".75"/><path d="M360 440q30-50 80-70" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".55"/>`,
  diffuser: c => `<path d="M420 400l-70-220M450 400l-20-240M470 400l30-240M500 400l80-220" stroke="${c.dark}" stroke-width="8" stroke-linecap="round"/><rect x="420" y="380" width="80" height="50" rx="10" fill="${c.dark}"/><path d="M400 430h120q40 60 40 140v80q0 40-40 40H400q-40 0-40-40v-80q0-80 40-140z" fill="${c.main}" opacity=".9"/><rect x="380" y="560" width="160" height="70" rx="10" fill="${c.light}"/>`,
  soap: c => `<rect x="270" y="470" width="300" height="170" rx="40" fill="${c.dark}" opacity=".3"/><rect x="330" y="380" width="300" height="190" rx="44" fill="${c.main}"/><rect x="330" y="380" width="300" height="60" rx="30" fill="${c.light}" opacity=".6"/><circle cx="420" cy="490" r="14" fill="${c.dark}" opacity=".35"/><circle cx="540" cy="510" r="10" fill="${c.dark}" opacity=".35"/><circle cx="480" cy="470" r="8" fill="${c.dark}" opacity=".35"/>`,
  towel: c => `<rect x="290" y="300" width="340" height="420" rx="24" fill="${c.main}"/><path d="M290 360h340M290 660h340" stroke="${c.dark}" stroke-width="18" opacity=".55"/><g stroke="${c.light}" stroke-width="6" opacity=".9"><path d="M320 400h280M320 440h280M320 480h280M320 520h280M320 560h280M320 600h280"/><path d="M360 380v260M410 380v260M460 380v260M510 380v260M560 380v260"/></g>`,
  wallet: c => `<rect x="270" y="340" width="380" height="270" rx="30" fill="${c.main}"/><rect x="270" y="340" width="380" height="120" rx="30" fill="${c.dark}" opacity=".35"/><path d="M290 470h340" stroke="${c.light}" stroke-width="6" stroke-dasharray="14 10" opacity=".8"/><rect x="540" y="420" width="110" height="80" rx="20" fill="${c.dark}"/><circle cx="590" cy="460" r="12" fill="${c.light}"/>`,
  cap: c => `<path d="M290 540q0-230 200-230q190 0 190 230z" fill="${c.main}"/><path d="M290 540q160 40 390 0q70 10 110 50q-60 40-250 30q-170-10-250-80z" fill="${c.dark}"/><circle cx="485" cy="312" r="18" fill="${c.dark}"/><path d="M485 320q-40 110-30 220M485 320q50 110 50 220" stroke="${c.dark}" stroke-width="6" opacity=".4" fill="none"/>`,
}

function svg(product) {
  const c = product.colors
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 920" role="img" aria-label="${product.name}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.bg1}"/><stop offset="1" stop-color="${c.bg2}"/></linearGradient></defs>
<rect width="920" height="920" fill="url(#bg)"/>
<ellipse cx="460" cy="730" rx="250" ry="38" fill="#000" opacity=".12"/>
${shapes[product.shape](c)}
</svg>
`
}

await mkdir(out, { recursive: true })
for (const product of products) await writeFile(join(out, product.image), svg(product))
console.info(`${products.length} ilustrações geradas em ${out}`)
