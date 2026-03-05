import fs from 'node:fs/promises'
import path from 'node:path'

function mulberry32(seed) {
  let t = seed >>> 0
  return function next() {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function hashSeed(input) {
  let h = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function starField(random, count, width, height) {
  const stars = []
  for (let i = 0; i < count; i += 1) {
    const x = (random() * width).toFixed(2)
    const y = (random() * height).toFixed(2)
    const radius = (0.6 + random() * 2.2).toFixed(2)
    const opacity = (0.2 + random() * 0.8).toFixed(2)
    const blur = (0.4 + random() * 2.6).toFixed(2)
    const hue = random() > 0.7 ? '255,232,177' : random() > 0.4 ? '157,220,255' : '255,255,255'
    stars.push(`<circle cx="${x}" cy="${y}" r="${radius}" fill="rgba(${hue},${opacity})" filter="url(#starBlur${Math.floor(blur)})" />`)
  }
  return stars.join('\n')
}

function orbitalFragments(random, width, height, palette) {
  const fragments = []
  for (let i = 0; i < 7; i += 1) {
    const cx = width * (0.25 + random() * 0.5)
    const cy = height * (0.18 + random() * 0.58)
    const rx = 12 + random() * 26
    const ry = 5 + random() * 10
    const rotate = Math.round(random() * 360)
    const opacity = (0.12 + random() * 0.22).toFixed(2)
    const color = i % 2 === 0 ? palette.nebulaTeal : palette.nebulaGold
    fragments.push(
      `<ellipse cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" rx="${rx.toFixed(2)}" ry="${ry.toFixed(2)}" transform="rotate(${rotate} ${cx.toFixed(2)} ${cy.toFixed(2)})" fill="${color}" opacity="${opacity}" />`,
    )
  }
  return fragments.join('\n')
}

function buildAvatarSvg(config) {
  const size = config.output.size
  const seed = hashSeed(`${config.version}:${config.seed}`)
  const random = mulberry32(seed)
  const width = size
  const height = size
  const centerX = width / 2
  const palette = config.palette
  const hair = config.face.hair
  const face = config.face
  const clothing = config.clothing
  const cosmic = config.cosmic

  const shoulderWidth = clamp(face.faceWidth * 2.65, 360, 460)
  const jacketTop = face.neckY + 62
  const jawY = face.centerY + face.faceHeight * 0.22
  const eyeY = face.centerY - face.faceHeight * 0.1
  const mouthY = jawY - 6
  const noseY = face.centerY + 8
  const glassesY = eyeY - 5
  const ringY = face.centerY + 24
  const bustMaskId = `bust-mask-${seed}`

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">
  <defs>
    <linearGradient id="bgGradient" x1="90" y1="60" x2="920" y2="980" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${palette.spaceTop}" />
      <stop offset="40%" stop-color="${palette.spaceMid}" />
      <stop offset="100%" stop-color="${palette.spaceBottom}" />
    </linearGradient>
    <radialGradient id="nebulaGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(760 200) rotate(135) scale(420 300)">
      <stop offset="0%" stop-color="${palette.nebulaGold}" stop-opacity="0.45" />
      <stop offset="55%" stop-color="${palette.nebulaTeal}" stop-opacity="0.18" />
      <stop offset="100%" stop-color="${palette.spaceBottom}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="leftNebula" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(240 360) rotate(62) scale(380 320)">
      <stop offset="0%" stop-color="${palette.nebulaRose}" stop-opacity="0.35" />
      <stop offset="60%" stop-color="${palette.spaceMid}" stop-opacity="0.12" />
      <stop offset="100%" stop-color="${palette.spaceMid}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="halo" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${centerX} ${face.centerY + 10}) scale(240 220)">
      <stop offset="0%" stop-color="${palette.haloCore}" stop-opacity="0.75" />
      <stop offset="50%" stop-color="${palette.haloEdge}" stop-opacity="0.28" />
      <stop offset="100%" stop-color="${palette.haloEdge}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="skinGradient" x1="${centerX - 70}" y1="${face.centerY - 100}" x2="${centerX + 90}" y2="${face.centerY + 150}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${palette.skinLight}" />
      <stop offset="48%" stop-color="${palette.skinBase}" />
      <stop offset="100%" stop-color="${palette.skinShadow}" />
    </linearGradient>
    <linearGradient id="hairGradient" x1="${centerX - 120}" y1="${face.centerY - 160}" x2="${centerX + 100}" y2="${face.centerY + 20}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${palette.hairHighlight}" />
      <stop offset="50%" stop-color="${palette.hairBase}" />
      <stop offset="100%" stop-color="${palette.hairShadow}" />
    </linearGradient>
    <linearGradient id="jacketGradient" x1="${centerX - 220}" y1="${jacketTop}" x2="${centerX + 220}" y2="${height - 80}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${palette.jacketTop}" />
      <stop offset="58%" stop-color="${palette.jacketMid}" />
      <stop offset="100%" stop-color="${palette.jacketBottom}" />
    </linearGradient>
    <linearGradient id="shirtGradient" x1="${centerX - 100}" y1="${jacketTop + 26}" x2="${centerX + 80}" y2="${height - 70}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${palette.shirtTop}" />
      <stop offset="100%" stop-color="${palette.shirtBottom}" />
    </linearGradient>
    <linearGradient id="ringGradient" x1="${centerX - 200}" y1="${ringY}" x2="${centerX + 200}" y2="${ringY}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${palette.ringCool}" stop-opacity="0.1" />
      <stop offset="20%" stop-color="${palette.ringWarm}" stop-opacity="0.75" />
      <stop offset="50%" stop-color="#F6E7AF" stop-opacity="0.96" />
      <stop offset="80%" stop-color="${palette.ringCool}" stop-opacity="0.7" />
      <stop offset="100%" stop-color="${palette.ringCool}" stop-opacity="0.08" />
    </linearGradient>
    <filter id="softBlur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="18" />
    </filter>
    <filter id="glowBlur" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="10" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="starBlur0"><feGaussianBlur stdDeviation="0.6" /></filter>
    <filter id="starBlur1"><feGaussianBlur stdDeviation="1.2" /></filter>
    <filter id="starBlur2"><feGaussianBlur stdDeviation="2.2" /></filter>
    <mask id="${bustMaskId}">
      <rect width="${width}" height="${height}" fill="black" />
      <ellipse cx="${centerX}" cy="${face.centerY + 72}" rx="${face.faceWidth * 0.98}" ry="${face.faceHeight * 1.06}" fill="white" />
      <path d="M ${centerX - shoulderWidth / 2} ${height - 44} Q ${centerX} ${jacketTop + 8} ${centerX + shoulderWidth / 2} ${height - 44} L ${centerX + shoulderWidth / 2} ${height + 30} L ${centerX - shoulderWidth / 2} ${height + 30} Z" fill="white" />
    </mask>
  </defs>

  <rect width="${width}" height="${height}" fill="url(#bgGradient)" />
  <rect width="${width}" height="${height}" fill="url(#nebulaGlow)" />
  <rect width="${width}" height="${height}" fill="url(#leftNebula)" />
  ${starField(random, cosmic.starCount, width, height)}
  ${orbitalFragments(random, width, height, palette)}

  <ellipse cx="${centerX}" cy="${face.centerY + 24}" rx="240" ry="216" fill="url(#halo)" filter="url(#softBlur)" />

  <g opacity="0.95">
    <ellipse cx="${centerX}" cy="${ringY}" rx="${cosmic.outerRing.rx}" ry="${cosmic.outerRing.ry}" fill="none" stroke="url(#ringGradient)" stroke-width="${cosmic.outerRing.stroke}" filter="url(#glowBlur)" />
    <ellipse cx="${centerX}" cy="${ringY + 6}" rx="${cosmic.innerRing.rx}" ry="${cosmic.innerRing.ry}" fill="none" stroke="${palette.ringCool}" stroke-opacity="0.4" stroke-width="${cosmic.innerRing.stroke}" />
  </g>

  <g mask="url(#${bustMaskId})">
    <ellipse cx="${centerX}" cy="${face.centerY + 54}" rx="${face.faceWidth * 0.98}" ry="${face.faceHeight * 1.08}" fill="rgba(255,255,255,0.04)" />
    <path d="M ${centerX - shoulderWidth / 2} ${height - 18}
      Q ${centerX - shoulderWidth * 0.38} ${jacketTop + 2} ${centerX - 34} ${jacketTop + 10}
      L ${centerX - 4} ${height - 56}
      L ${centerX - 118} ${height - 18}
      Z" fill="url(#jacketGradient)" />
    <path d="M ${centerX + shoulderWidth / 2} ${height - 18}
      Q ${centerX + shoulderWidth * 0.38} ${jacketTop + 2} ${centerX + 34} ${jacketTop + 10}
      L ${centerX + 4} ${height - 56}
      L ${centerX + 118} ${height - 18}
      Z" fill="url(#jacketGradient)" />
    <path d="M ${centerX - 92} ${height - 20}
      Q ${centerX - 72} ${jacketTop + 34} ${centerX} ${jacketTop + 18}
      Q ${centerX + 72} ${jacketTop + 34} ${centerX + 92} ${height - 20}
      Z" fill="url(#shirtGradient)" />

    <path d="M ${centerX - 76} ${jacketTop + 12}
      Q ${centerX - 28} ${jacketTop - 18} ${centerX - 4} ${jacketTop + 18}
      L ${centerX - 28} ${jacketTop + 110}
      Q ${centerX - 62} ${jacketTop + 70} ${centerX - 108} ${jacketTop + 34}
      Z" fill="rgba(21,16,20,0.78)" />
    <path d="M ${centerX + 76} ${jacketTop + 12}
      Q ${centerX + 28} ${jacketTop - 18} ${centerX + 4} ${jacketTop + 18}
      L ${centerX + 28} ${jacketTop + 110}
      Q ${centerX + 62} ${jacketTop + 70} ${centerX + 108} ${jacketTop + 34}
      Z" fill="rgba(28,22,27,0.82)" />

    <rect x="${centerX - 5}" y="${jacketTop + 14}" width="10" height="${height - jacketTop - 46}" rx="4" fill="rgba(176,154,122,0.88)" />
    ${Array.from({ length: 18 }).map((_, index) => {
      const y = jacketTop + 28 + index * 24
      return `<circle cx="${centerX}" cy="${y}" r="3.4" fill="#E8D3A8" opacity="${(0.35 + (index % 3) * 0.08).toFixed(2)}" />`
    }).join('\n')}

    <path d="M ${centerX - 40} ${face.neckY + 6}
      Q ${centerX - 34} ${face.neckY + 42} ${centerX - 22} ${jacketTop + 4}
      Q ${centerX} ${jacketTop + 12} ${centerX + 22} ${jacketTop + 4}
      Q ${centerX + 34} ${face.neckY + 42} ${centerX + 40} ${face.neckY + 6}
      Q ${centerX + 42} ${face.neckY - 12} ${centerX} ${face.neckY - 6}
      Q ${centerX - 42} ${face.neckY - 12} ${centerX - 40} ${face.neckY + 6} Z" fill="url(#skinGradient)" />

    <ellipse cx="${centerX}" cy="${face.centerY}" rx="${face.faceWidth}" ry="${face.faceHeight}" fill="url(#skinGradient)" />
    <path d="M ${centerX - face.faceWidth * 0.92} ${face.centerY - 18}
      Q ${centerX - face.faceWidth * 0.84} ${face.centerY - face.faceHeight * 0.9} ${centerX - 34} ${face.centerY - face.faceHeight * 1.08}
      Q ${centerX + 26} ${face.centerY - face.faceHeight * 1.22} ${centerX + face.faceWidth * 0.82} ${face.centerY - face.faceHeight * 0.7}
      Q ${centerX + face.faceWidth * 1.06} ${face.centerY - 10} ${centerX + face.faceWidth * 0.76} ${face.centerY + 10}
      Q ${centerX + 44} ${face.centerY - 12} ${centerX + 8} ${face.centerY - 20}
      Q ${centerX - 68} ${face.centerY - 28} ${centerX - face.faceWidth * 0.92} ${face.centerY - 18} Z" fill="url(#hairGradient)" />
    <path d="M ${centerX - 78} ${face.centerY - 110}
      Q ${centerX - 12} ${face.centerY - 160} ${centerX + 84} ${face.centerY - 108}
      Q ${centerX + 64} ${face.centerY - 82} ${centerX + 12} ${face.centerY - 84}
      Q ${centerX - 34} ${face.centerY - 86} ${centerX - 78} ${face.centerY - 110} Z" fill="rgba(255,255,255,0.06)" />

    <path d="M ${centerX - 58} ${glassesY}
      Q ${centerX - 28} ${glassesY - 28} ${centerX - 2} ${glassesY}
      Q ${centerX - 28} ${glassesY + 28} ${centerX - 58} ${glassesY} Z" fill="rgba(255,255,255,0.02)" stroke="${palette.glasses}" stroke-width="${face.glasses.stroke}" />
    <path d="M ${centerX + 58} ${glassesY}
      Q ${centerX + 28} ${glassesY - 28} ${centerX + 2} ${glassesY}
      Q ${centerX + 28} ${glassesY + 28} ${centerX + 58} ${glassesY} Z" fill="rgba(255,255,255,0.02)" stroke="${palette.glasses}" stroke-width="${face.glasses.stroke}" />
    <path d="M ${centerX - 6} ${glassesY} L ${centerX + 6} ${glassesY}" stroke="${palette.glasses}" stroke-width="${face.glasses.bridge}" stroke-linecap="round" />
    <path d="M ${centerX - 72} ${glassesY - 4} L ${centerX - 90} ${glassesY - 12}" stroke="${palette.glasses}" stroke-width="4" stroke-linecap="round" />
    <path d="M ${centerX + 72} ${glassesY - 4} L ${centerX + 90} ${glassesY - 12}" stroke="${palette.glasses}" stroke-width="4" stroke-linecap="round" />

    <ellipse cx="${centerX - 34}" cy="${eyeY}" rx="18" ry="11" fill="rgba(255,255,255,0.82)" opacity="0.22" />
    <ellipse cx="${centerX + 34}" cy="${eyeY}" rx="18" ry="11" fill="rgba(255,255,255,0.82)" opacity="0.22" />
    <ellipse cx="${centerX - 34}" cy="${eyeY}" rx="11" ry="8" fill="${palette.eye}" />
    <ellipse cx="${centerX + 34}" cy="${eyeY}" rx="11" ry="8" fill="${palette.eye}" />
    <circle cx="${centerX - 31}" cy="${eyeY - 1}" r="2.4" fill="#fff" opacity="0.65" />
    <circle cx="${centerX + 37}" cy="${eyeY - 1}" r="2.4" fill="#fff" opacity="0.65" />
    <path d="M ${centerX - 56} ${eyeY - 22} Q ${centerX - 34} ${eyeY - 34} ${centerX - 12} ${eyeY - 18}" stroke="${palette.brow}" stroke-width="7" stroke-linecap="round" opacity="0.9" />
    <path d="M ${centerX + 56} ${eyeY - 22} Q ${centerX + 34} ${eyeY - 34} ${centerX + 12} ${eyeY - 18}" stroke="${palette.brow}" stroke-width="7" stroke-linecap="round" opacity="0.9" />

    <path d="M ${centerX} ${face.centerY - 12}
      Q ${centerX - 8} ${noseY} ${centerX} ${noseY + 28}
      Q ${centerX + 8} ${noseY} ${centerX} ${face.centerY - 12}" fill="rgba(92,59,40,0.1)" />
    <path d="M ${centerX - 12} ${noseY + 24} Q ${centerX} ${noseY + 34} ${centerX + 12} ${noseY + 24}" stroke="rgba(117,74,49,0.38)" stroke-width="3" stroke-linecap="round" />

    <path d="M ${centerX - 28} ${mouthY}
      Q ${centerX} ${mouthY + 14} ${centerX + 30} ${mouthY}
      Q ${centerX} ${mouthY + 24} ${centerX - 28} ${mouthY}" fill="rgba(143,83,69,0.28)" />
    <path d="M ${centerX - 26} ${mouthY + 2} Q ${centerX} ${mouthY + 14} ${centerX + 28} ${mouthY + 2}" stroke="${palette.lip}" stroke-width="3.5" stroke-linecap="round" />

    <path d="M ${centerX - 42} ${mouthY - 2}
      Q ${centerX} ${mouthY + 14} ${centerX + 40} ${mouthY - 2}
      Q ${centerX + 44} ${jawY + 44} ${centerX} ${jawY + 62}
      Q ${centerX - 44} ${jawY + 44} ${centerX - 42} ${mouthY - 2} Z" fill="${palette.beard}" opacity="${face.beard.opacity}" />
    <path d="M ${centerX - 28} ${mouthY - 8}
      Q ${centerX} ${mouthY - 2} ${centerX + 28} ${mouthY - 8}
      Q ${centerX + 12} ${mouthY - 20} ${centerX} ${mouthY - 18}
      Q ${centerX - 12} ${mouthY - 20} ${centerX - 28} ${mouthY - 8} Z" fill="${palette.mustache}" opacity="${face.beard.opacity}" />

    <ellipse cx="${centerX - 76}" cy="${face.centerY + 6}" rx="18" ry="30" fill="url(#skinGradient)" />
    <ellipse cx="${centerX + 76}" cy="${face.centerY + 10}" rx="18" ry="30" fill="url(#skinGradient)" />
    <path d="M ${centerX - 54} ${height - 154} Q ${centerX - 12} ${height - 128} ${centerX + 18} ${height - 154}" stroke="rgba(255,255,255,0.1)" stroke-width="3" stroke-linecap="round" />
  </g>

  <g opacity="0.85">
    <path d="M ${centerX - 210} ${ringY - 10} A 220 68 0 0 1 ${centerX + 210} ${ringY - 4}" stroke="${palette.ringCool}" stroke-opacity="0.4" stroke-width="2" stroke-dasharray="10 14" fill="none" />
    <circle cx="${centerX + 190}" cy="${ringY - 8}" r="10" fill="${palette.planet}" />
    <circle cx="${centerX - 178}" cy="${ringY + 12}" r="7" fill="${palette.moon}" />
  </g>

  <text x="50%" y="950" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="28" letter-spacing="7" fill="rgba(246,239,221,0.82)">
    ${config.label.toUpperCase()}
  </text>
  <text x="50%" y="982" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="15" letter-spacing="3" fill="rgba(163,188,206,0.72)">
    ${config.version}
  </text>
</svg>`
}

async function main() {
  const [configPathArg, outputPathArg] = process.argv.slice(2)
  if (!configPathArg || !outputPathArg) {
    throw new Error('Usage: node scripts/generate-avatar-preview.mjs <config.json> <output.svg>')
  }

  const configPath = path.resolve(process.cwd(), configPathArg)
  const outputPath = path.resolve(process.cwd(), outputPathArg)
  const config = JSON.parse(await fs.readFile(configPath, 'utf8'))
  const svg = buildAvatarSvg(config)
  await fs.mkdir(path.dirname(outputPath), { recursive: true })
  await fs.writeFile(outputPath, svg, 'utf8')
  process.stdout.write(`Wrote ${outputPath}\n`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
