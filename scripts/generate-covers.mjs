import { mkdir, stat } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import sharp from 'sharp'

const WEBP_OPTIONS = {
  quality: 88,
  alphaQuality: 100,
  effort: 6,
  smartSubsample: true,
}

export const COVERS = [
  {
    slug: 'silantro',
    output: 'assets/silantro/cover.webp',
    width: 1600,
    height: 1000,
    backdrop: {
      baseStart: '#061218',
      baseMid: '#0C2633',
      baseEnd: '#050D12',
      keyColor: '#1B6E8A',
      keyOpacity: 0.48,
      keyX: 72,
      keyY: 22,
      keyRx: 56,
      keyRy: 50,
      rimColor: '#54CBE8',
      rimOpacity: 0.16,
      rimX: 26,
      rimY: 76,
      rimRx: 44,
      rimRy: 38,
    },
    devices: [
      {
        kind: 'browser',
        src: 'assets/silantro/screens/silantro-01-landing.webp',
        screenW: 940,
        screenH: 529,
        angle: 2.2,
        cx: 1060,
        cy: 334,
        dim: 0.91,
        shadowOpacity: 0.58,
        chromeTint: '#122430',
        rimTint: 'rgba(145, 224, 244, 0.24)',
      },
      {
        kind: 'browser',
        src: 'assets/silantro/screens/silantro-02-submission.webp',
        screenW: 1010,
        screenH: 566,
        angle: -1.5,
        cx: 590,
        cy: 676,
        dim: 1.0,
        shadowOpacity: 0.76,
        chromeTint: '#142733',
        rimTint: 'rgba(175, 236, 250, 0.30)',
      },
    ],
  },
  {
    slug: 'docutrack',
    output: 'assets/docutrack/cover.webp',
    width: 1600,
    height: 1000,
    backdrop: {
      baseStart: '#0D0817',
      baseMid: '#21123E',
      baseEnd: '#090511',
      keyColor: '#7A46DC',
      keyOpacity: 0.44,
      keyX: 54,
      keyY: 24,
      keyRx: 48,
      keyRy: 48,
      rimColor: '#C4A7FF',
      rimOpacity: 0.15,
      rimX: 78,
      rimY: 72,
      rimRx: 40,
      rimRy: 36,
    },
    devices: [
      {
        kind: 'phone',
        src: 'assets/docutrack/screens/docutrack-04-tracking.webp',
        screenW: 356,
        screenH: 792,
        angle: 4.5,
        cx: 1068,
        cy: 652,
        dim: 0.91,
        shadowOpacity: 0.64,
        chassisTop: '#312940',
        chassisBottom: '#16121E',
        rimTint: 'rgba(214, 194, 255, 0.25)',
      },
      {
        kind: 'phone',
        src: 'assets/docutrack/screens/docutrack-02-dashboard.webp',
        crop: { left: 0, top: 0, width: 412, height: 900 },
        screenW: 392,
        screenH: 856,
        angle: -3.0,
        cx: 662,
        cy: 602,
        dim: 1.0,
        shadowOpacity: 0.76,
        chassisTop: '#382F4A',
        chassisBottom: '#181421',
        rimTint: 'rgba(228, 212, 255, 0.32)',
      },
    ],
  },
  {
    slug: 'fireline',
    output: 'assets/fireline/cover.webp',
    width: 1600,
    height: 800,
    backdrop: {
      baseStart: '#0B0807',
      baseMid: '#21100C',
      baseEnd: '#080505',
      keyColor: '#9E2A18',
      keyOpacity: 0.44,
      keyX: 62,
      keyY: 28,
      keyRx: 48,
      keyRy: 50,
      rimColor: '#DC7D52',
      rimOpacity: 0.14,
      rimX: 30,
      rimY: 66,
      rimRx: 36,
      rimRy: 38,
    },
    devices: [
      {
        kind: 'phone',
        src: 'assets/fireline/screens/fireline-01-splash.webp',
        screenW: 304,
        screenH: 658,
        angle: -7.0,
        cx: 602,
        cy: 516,
        dim: 0.92,
        shadowOpacity: 0.64,
        chassisTop: '#322925',
        chassisBottom: '#161311',
        rimTint: 'rgba(242, 184, 158, 0.24)',
      },
      {
        kind: 'phone',
        src: 'assets/fireline/screens/fireline-02-incident.webp',
        // Strip the 3px embedded dark border + anti-aliased corner edge from the derived image only.
        crop: { left: 4, top: 4, width: 388, height: 842 },
        screenW: 332,
        screenH: 720,
        angle: 4.2,
        cx: 1006,
        cy: 498,
        dim: 1.0,
        shadowOpacity: 0.78,
        chassisTop: '#382D28',
        chassisBottom: '#171311',
        rimTint: 'rgba(250, 200, 174, 0.30)',
      },
    ],
  },
  {
    slug: 'parcelin',
    output: 'assets/parcelin/cover.webp',
    width: 1600,
    height: 800,
    backdrop: {
      baseStart: '#100C07',
      baseMid: '#291E0F',
      baseEnd: '#0A0805',
      keyColor: '#D49830',
      keyOpacity: 0.42,
      keyX: 50,
      keyY: 24,
      keyRx: 48,
      keyRy: 48,
      rimColor: '#F8E7C0',
      rimOpacity: 0.13,
      rimX: 50,
      rimY: 82,
      rimRx: 50,
      rimRy: 32,
    },
    devices: [
      {
        kind: 'phone',
        src: 'assets/parcelin/screens/parcelin-02-orders.webp',
        screenW: 292,
        screenH: 634,
        angle: -6.8,
        cx: 464,
        cy: 520,
        dim: 0.9,
        shadowOpacity: 0.62,
        chassisTop: '#362F22',
        chassisBottom: '#18150F',
        rimTint: 'rgba(248, 222, 162, 0.24)',
      },
      {
        kind: 'phone',
        src: 'assets/parcelin/screens/parcelin-03-tracking.webp',
        screenW: 292,
        screenH: 634,
        angle: 6.8,
        cx: 1136,
        cy: 520,
        dim: 0.9,
        shadowOpacity: 0.62,
        chassisTop: '#362F22',
        chassisBottom: '#18150F',
        rimTint: 'rgba(248, 222, 162, 0.24)',
      },
      {
        kind: 'phone',
        src: 'assets/parcelin/screens/parcelin-01-dashboard.webp',
        screenW: 334,
        screenH: 725,
        angle: 0,
        cx: 800,
        cy: 482,
        dim: 1.0,
        shadowOpacity: 0.8,
        chassisTop: '#403727',
        chassisBottom: '#1A1711',
        rimTint: 'rgba(255, 236, 188, 0.32)',
      },
    ],
  },
]

function backdropSvg({ width, height, backdrop }) {
  const b = backdrop
  return Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bgBase" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${b.baseStart}"/>
      <stop offset="52%" stop-color="${b.baseMid}"/>
      <stop offset="100%" stop-color="${b.baseEnd}"/>
    </linearGradient>
    <radialGradient id="keyLight" cx="${b.keyX}%" cy="${b.keyY}%" r="${Math.max(b.keyRx, b.keyRy)}%">
      <stop offset="0%" stop-color="${b.keyColor}" stop-opacity="${b.keyOpacity}"/>
      <stop offset="55%" stop-color="${b.keyColor}" stop-opacity="${(b.keyOpacity * 0.32).toFixed(3)}"/>
      <stop offset="100%" stop-color="${b.keyColor}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="rimLight" cx="${b.rimX}%" cy="${b.rimY}%" r="${Math.max(b.rimRx, b.rimRy)}%">
      <stop offset="0%" stop-color="${b.rimColor}" stop-opacity="${b.rimOpacity}"/>
      <stop offset="65%" stop-color="${b.rimColor}" stop-opacity="${(b.rimOpacity * 0.25).toFixed(3)}"/>
      <stop offset="100%" stop-color="${b.rimColor}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="studioVignette" cx="50%" cy="46%" r="68%">
      <stop offset="55%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.46"/>
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bgBase)"/>
  <ellipse cx="${(width * b.keyX) / 100}" cy="${(height * b.keyY) / 100}" rx="${(width * b.keyRx) / 100}" ry="${(height * b.keyRy) / 100}" fill="url(#keyLight)"/>
  <ellipse cx="${(width * b.rimX) / 100}" cy="${(height * b.rimY) / 100}" rx="${(width * b.rimRx) / 100}" ry="${(height * b.rimRy) / 100}" fill="url(#rimLight)"/>
  <rect width="${width}" height="${height}" fill="url(#studioVignette)"/>
</svg>`)
}

function bottomGroundScrimSvg(width, height) {
  return Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
      <stop offset="72%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.32"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#ground)"/>
</svg>`)
}

async function prepareScreen(src, width, height, { crop, radius, bottomOnlyRadius = false, dim = 1 }) {
  let pipeline = sharp(resolve(src))
  if (crop) {
    pipeline = pipeline.extract(crop)
  }
  pipeline = pipeline
    .resize(width, height, { fit: 'cover', position: 'top', kernel: 'lanczos3' })
    .sharpen({ sigma: 0.45 })
  if (dim < 1) {
    pipeline = pipeline.modulate({ brightness: dim, saturation: 0.94 })
  }

  const maskSvg = bottomOnlyRadius
    ? Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <path d="M0,0 H${width} V${height - radius} Q${width},${height} ${width - radius},${height} H${radius} Q0,${height} 0,${height - radius} Z" fill="#fff"/>
</svg>`)
    : Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" fill="#fff"/>
</svg>`)

  return pipeline
    .ensureAlpha()
    .composite([{ input: maskSvg, blend: 'dest-in' }])
    .png()
    .toBuffer()
}

async function renderBrowserDevice(spec) {
  const { screenW, screenH, angle, dim = 1, shadowOpacity = 0.68, chromeTint = '#141B22', rimTint = 'rgba(255,255,255,0.22)' } = spec
  const chromeH = 30
  const pad = 96
  const outerR = 14
  const winW = screenW
  const winH = screenH + chromeH
  const totalW = winW + pad * 2
  const totalH = winH + pad * 2

  const screenBuf = await prepareScreen(spec.src, screenW, screenH, {
    crop: spec.crop,
    radius: outerR - 1,
    bottomOnlyRadius: true,
    dim,
  })

  const frameBackSvg = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <defs>
    <filter id="dropShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="28" stdDeviation="28" flood-color="#000000" flood-opacity="${shadowOpacity}"/>
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000000" flood-opacity="${(shadowOpacity * 0.7).toFixed(2)}"/>
    </filter>
    <linearGradient id="chromeGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${chromeTint}"/>
      <stop offset="100%" stop-color="#0D1419"/>
    </linearGradient>
  </defs>
  <rect x="${pad}" y="${pad}" width="${winW}" height="${winH}" rx="${outerR}" ry="${outerR}" fill="#0C1116" filter="url(#dropShadow)"/>
  <path d="M${pad + outerR},${pad} H${pad + winW - outerR} Q${pad + winW},${pad} ${pad + winW},${pad + outerR} V${pad + chromeH} H${pad} V${pad + outerR} Q${pad},${pad} ${pad + outerR},${pad} Z" fill="url(#chromeGrad)"/>
  <circle cx="${pad + 18}" cy="${pad + chromeH / 2}" r="4.2" fill="rgba(255,255,255,0.22)"/>
  <circle cx="${pad + 33}" cy="${pad + chromeH / 2}" r="4.2" fill="rgba(255,255,255,0.16)"/>
  <circle cx="${pad + 48}" cy="${pad + chromeH / 2}" r="4.2" fill="rgba(255,255,255,0.12)"/>
  <rect x="${pad + winW / 2 - 120}" y="${pad + 7}" width="240" height="16" rx="8" fill="rgba(255,255,255,0.06)"/>
  <line x1="${pad}" y1="${pad + chromeH}" x2="${pad + winW}" y2="${pad + chromeH}" stroke="rgba(255,255,255,0.09)" stroke-width="1"/>
</svg>`)

  const frameOverlaySvg = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <defs>
    <linearGradient id="rimStroke" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${rimTint}"/>
      <stop offset="55%" stop-color="rgba(255,255,255,0.08)"/>
      <stop offset="100%" stop-color="rgba(255,255,255,0.04)"/>
    </linearGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0.8">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.045"/>
      <stop offset="40%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="${pad + 0.75}" y="${pad + 0.75}" width="${winW - 1.5}" height="${winH - 1.5}" rx="${outerR}" ry="${outerR}" fill="url(#sheen)" stroke="url(#rimStroke)" stroke-width="1.5"/>
</svg>`)

  const assembled = await sharp(frameBackSvg)
    .composite([
      { input: screenBuf, left: pad, top: pad + chromeH },
      { input: frameOverlaySvg, left: 0, top: 0 },
    ])
    .png()
    .toBuffer()

  return rotateLayer(assembled, angle)
}

async function renderPhoneDevice(spec) {
  const {
    screenW,
    screenH,
    angle,
    dim = 1,
    shadowOpacity = 0.7,
    chassisTop = '#2D2E33',
    chassisBottom = '#141518',
    rimTint = 'rgba(255,255,255,0.26)',
  } = spec

  const bezel = Math.max(9, Math.round(screenW * 0.031))
  const screenR = Math.round(screenW * 0.112)
  const outerR = screenR + bezel
  const bodyW = screenW + bezel * 2
  const bodyH = screenH + bezel * 2
  const pad = 92
  const totalW = bodyW + pad * 2
  const totalH = bodyH + pad * 2

  const screenBuf = await prepareScreen(spec.src, screenW, screenH, {
    crop: spec.crop,
    radius: screenR,
    dim,
  })

  const frameBackSvg = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <defs>
    <filter id="phoneShadow" x="-25%" y="-20%" width="150%" height="145%">
      <feDropShadow dx="0" dy="26" stdDeviation="24" flood-color="#000000" flood-opacity="${shadowOpacity}"/>
      <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#000000" flood-opacity="${(shadowOpacity * 0.68).toFixed(2)}"/>
    </filter>
    <linearGradient id="chassisGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${chassisTop}"/>
      <stop offset="48%" stop-color="#191A1F"/>
      <stop offset="100%" stop-color="${chassisBottom}"/>
    </linearGradient>
    <linearGradient id="outerBevel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${rimTint}"/>
      <stop offset="38%" stop-color="rgba(255,255,255,0.11)"/>
      <stop offset="100%" stop-color="rgba(255,255,255,0.03)"/>
    </linearGradient>
  </defs>
  <!-- Subtle side hardware keys -->
  <rect x="${pad - 2.5}" y="${pad + Math.round(bodyH * 0.19)}" width="3" height="28" rx="1.5" fill="${chassisTop}" opacity="0.85"/>
  <rect x="${pad - 2.5}" y="${pad + Math.round(bodyH * 0.27)}" width="3" height="46" rx="1.5" fill="${chassisTop}" opacity="0.85"/>
  <rect x="${pad - 2.5}" y="${pad + Math.round(bodyH * 0.36)}" width="3" height="46" rx="1.5" fill="${chassisTop}" opacity="0.85"/>
  <rect x="${pad + bodyW - 0.5}" y="${pad + Math.round(bodyH * 0.28)}" width="3" height="62" rx="1.5" fill="${chassisTop}" opacity="0.85"/>
  <!-- Outer body -->
  <rect x="${pad}" y="${pad}" width="${bodyW}" height="${bodyH}" rx="${outerR}" ry="${outerR}" fill="url(#chassisGrad)" filter="url(#phoneShadow)"/>
  <rect x="${pad + 1}" y="${pad + 1}" width="${bodyW - 2}" height="${bodyH - 2}" rx="${outerR - 1}" ry="${outerR - 1}" fill="none" stroke="url(#outerBevel)" stroke-width="1.6"/>
  <!-- Inner dark bezel recess -->
  <rect x="${pad + bezel - 1.5}" y="${pad + bezel - 1.5}" width="${screenW + 3}" height="${screenH + 3}" rx="${screenR + 1.5}" ry="${screenR + 1.5}" fill="#09090B"/>
</svg>`)

  const frameOverlaySvg = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <defs>
    <clipPath id="screenClip">
      <rect x="${pad + bezel}" y="${pad + bezel}" width="${screenW}" height="${screenH}" rx="${screenR}" ry="${screenR}"/>
    </clipPath>
    <linearGradient id="glassSheen" x1="0" y1="0" x2="1" y2="0.9">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="36%" stop-color="#ffffff" stop-opacity="0.015"/>
      <stop offset="60%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="${pad + bezel}" y="${pad + bezel}" width="${screenW}" height="${screenH}" fill="url(#glassSheen)" clip-path="url(#screenClip)"/>
  <rect x="${pad + bezel + 0.5}" y="${pad + bezel + 0.5}" width="${screenW - 1}" height="${screenH - 1}" rx="${screenR}" ry="${screenR}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
</svg>`)

  const assembled = await sharp(frameBackSvg)
    .composite([
      { input: screenBuf, left: pad + bezel, top: pad + bezel },
      { input: frameOverlaySvg, left: 0, top: 0 },
    ])
    .png()
    .toBuffer()

  return rotateLayer(assembled, angle)
}

async function rotateLayer(buffer, angle) {
  if (!angle) {
    const meta = await sharp(buffer).metadata()
    return { buffer, width: meta.width, height: meta.height }
  }
  const { data, info } = await sharp(buffer)
    .rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer({ resolveWithObject: true })
  return { buffer: data, width: info.width, height: info.height }
}

async function clipLayerToCanvas(layer, left, top, canvasW, canvasH) {
  const dstX = Math.max(0, left)
  const dstY = Math.max(0, top)
  const srcX = Math.max(0, -left)
  const srcY = Math.max(0, -top)
  const visW = Math.min(layer.width - srcX, canvasW - dstX)
  const visH = Math.min(layer.height - srcY, canvasH - dstY)
  if (visW <= 0 || visH <= 0) return null
  if (srcX === 0 && srcY === 0 && visW === layer.width && visH === layer.height) {
    return { input: layer.buffer, left: dstX, top: dstY }
  }
  const cropped = await sharp(layer.buffer)
    .extract({ left: srcX, top: srcY, width: visW, height: visH })
    .png()
    .toBuffer()
  return { input: cropped, left: dstX, top: dstY }
}

async function generateCover(config) {
  const { width, height, output, devices } = config
  const composites = []

  for (const device of devices) {
    const layer = device.kind === 'browser'
      ? await renderBrowserDevice(device)
      : await renderPhoneDevice(device)
    const left = Math.round(device.cx - layer.width / 2)
    const top = Math.round(device.cy - layer.height / 2)
    const clipped = await clipLayerToCanvas(layer, left, top, width, height)
    if (clipped) composites.push(clipped)
  }

  composites.push({ input: bottomGroundScrimSvg(width, height), left: 0, top: 0 })

  const target = resolve(output)
  await mkdir(dirname(target), { recursive: true })
  await sharp(backdropSvg(config))
    .composite(composites)
    .webp(WEBP_OPTIONS)
    .toFile(target)

  const info = await stat(target)
  const meta = await sharp(target).metadata()
  return {
    slug: config.slug,
    output,
    width: meta.width,
    height: meta.height,
    bytes: info.size,
  }
}

export async function generateAllCovers() {
  const results = []
  for (const cover of COVERS) {
    results.push(await generateCover(cover))
  }
  return results
}

if (import.meta.url === new URL(process.argv[1], 'file://').href || process.argv[1]?.endsWith('generate-covers.mjs')) {
  const results = await generateAllCovers()
  for (const item of results) {
    const kb = (item.bytes / 1024).toFixed(1)
    console.log(`Generated ${item.output} (${item.width}x${item.height}, ${kb} KB)`)
  }
}
