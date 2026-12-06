import type { Localized } from '../i18n/locale'
import type { LoadedUserImage } from '../types/layers'

export interface DemoPreset {
  id: string
  name: string
  nameI18n: Localized
  previewUrl: string
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void
}

function createSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'retro-sunset',
    name: 'Retro Sunset',
    nameI18n: { en: 'Retro Sunset', es: 'Atardecer Retro', fr: 'Coucher Rétro' },
    previewUrl: createSvgDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1a0b2e"/><stop offset="60%" stop-color="#c1272d"/><stop offset="100%" stop-color="#e8b04b"/></linearGradient></defs><rect width="120" height="80" fill="url(#g)"/><circle cx="60" cy="44" r="22" fill="#ffd166"/><rect x="0" y="54" width="120" height="26" fill="#12081c"/><path d="M0 60H120M0 68H120M15 54L0 80M40 54L30 80M60 54V80M80 54L90 80M105 54L120 80" stroke="#e8b04b" stroke-opacity="0.55" stroke-width="1"/></svg>`,
    ),
    draw: (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68)
      sky.addColorStop(0, '#130926')
      sky.addColorStop(0.55, '#8c1d3d')
      sky.addColorStop(1, '#e8b04b')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, w, h)

      const sunY = h * 0.48
      const sunR = Math.min(w, h) * 0.27
      const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR)
      sunGrad.addColorStop(0, '#fff3b0')
      sunGrad.addColorStop(0.55, '#f59e0b')
      sunGrad.addColorStop(1, '#c1272d')
      ctx.fillStyle = sunGrad
      ctx.beginPath()
      ctx.arc(w / 2, sunY, sunR, 0, Math.PI * 2)
      ctx.fill()

      // Horizon bands cutting the lower sun
      ctx.fillStyle = '#140b24'
      const horizonY = h * 0.64
      for (let i = 0; i < 4; i++) {
        const bandY = horizonY - (4 - i) * (h * 0.042)
        ctx.fillRect(0, bandY, w, h * (0.008 + i * 0.004))
      }

      const ground = ctx.createLinearGradient(0, horizonY, 0, h)
      ground.addColorStop(0, '#190c2e')
      ground.addColorStop(1, '#0b0614')
      ctx.fillStyle = ground
      ctx.fillRect(0, horizonY, w, h - horizonY)

      ctx.strokeStyle = 'rgba(232, 176, 75, 0.55)'
      ctx.lineWidth = 2.5
      for (let i = 1; i <= 6; i++) {
        const t = (i / 6) * (i / 6)
        const y = horizonY + t * (h - horizonY)
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath()
        ctx.moveTo(w / 2 + i * (w * 0.06), horizonY)
        ctx.lineTo(w / 2 + i * (w * 0.22), h)
        ctx.stroke()
      }
    },
  },
  {
    id: 'cyber-circuit',
    name: 'Cyber Circuit',
    nameI18n: { en: 'Cyber Circuit', es: 'Circuito Cyber', fr: 'Circuit Cyber' },
    previewUrl: createSvgDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><rect width="120" height="80" fill="#120e0c"/><path d="M10 20H40L52 32H85M20 55H55L68 42H108M35 10V35L25 45V70M95 15V48L82 62H45" fill="none" stroke="#e8b04b" stroke-width="2" stroke-opacity="0.8"/><path d="M15 36H32L44 48H72" fill="none" stroke="#c1272d" stroke-width="2.5"/><circle cx="85" cy="32" r="3.5" fill="#e8b04b"/><circle cx="72" cy="48" r="3.5" fill="#c1272d"/><circle cx="20" cy="55" r="3" fill="#e8b04b"/></svg>`,
    ),
    draw: (ctx, w, h) => {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.7)
      bg.addColorStop(0, '#271e19')
      bg.addColorStop(1, '#0e0b09')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      // Subtle blueprint grid
      ctx.strokeStyle = 'rgba(232, 176, 75, 0.08)'
      ctx.lineWidth = 1.5
      for (let x = 0; x < w; x += 60) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
      for (let y = 0; y < h; y += 60) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }

      const traces: { pts: [number, number][]; color: string; width: number }[] = [
        { pts: [[0, 0.22], [0.28, 0.22], [0.38, 0.36], [0.76, 0.36]], color: '#e8b04b', width: 6 },
        { pts: [[0.14, 0.74], [0.46, 0.74], [0.58, 0.56], [0.92, 0.56]], color: '#e8b04b', width: 6 },
        { pts: [[0.08, 0.44], [0.26, 0.44], [0.36, 0.58], [0.64, 0.58]], color: '#c1272d', width: 7 },
        { pts: [[0.32, 0], [0.32, 0.18], [0.44, 0.28], [0.82, 0.28]], color: '#c1272d', width: 5 },
        { pts: [[0.68, 0.08], [0.68, 0.44], [0.78, 0.68], [1, 0.68]], color: '#e8b04b', width: 5 },
        { pts: [[0.22, 1], [0.22, 0.82], [0.34, 0.68], [0.52, 0.68]], color: '#f6efe4', width: 4 },
      ]

      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      for (const trace of traces) {
        ctx.strokeStyle = trace.color
        ctx.lineWidth = trace.width
        ctx.beginPath()
        trace.pts.forEach(([px, py], idx) => {
          if (idx === 0) ctx.moveTo(px * w, py * h)
          else ctx.lineTo(px * w, py * h)
        })
        ctx.stroke()

        const [ex, ey] = trace.pts[trace.pts.length - 1]
        const [sx, sy] = trace.pts[0]
        for (const [nx, ny] of [
          [sx, sy],
          [ex, ey],
        ]) {
          if (nx <= 0 || nx >= 1 || ny <= 0 || ny >= 1) continue
          ctx.fillStyle = '#120e0c'
          ctx.beginPath()
          ctx.arc(nx * w, ny * h, 11, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = trace.color
          ctx.lineWidth = 4
          ctx.stroke()
        }
      }
    },
  },
  {
    id: 'pixel-starfield',
    name: 'Deep Space',
    nameI18n: { en: 'Deep Space', es: 'Espacio Profundo', fr: 'Espace Profond' },
    previewUrl: createSvgDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><defs><radialGradient id="n" cx="65%" cy="40%" r="60%"><stop offset="0%" stop-color="#4c1d95" stop-opacity="0.7"/><stop offset="100%" stop-color="#070814"/></radialGradient></defs><rect width="120" height="80" fill="url(#n)"/><rect x="18" y="18" width="3" height="3" fill="#fff"/><rect x="44" y="28" width="2" height="2" fill="#e8b04b"/><rect x="86" y="16" width="3" height="3" fill="#fff"/><rect x="96" y="54" width="2" height="2" fill="#38bdf8"/><rect x="28" y="60" width="2" height="2" fill="#e8b04b"/><circle cx="72" cy="40" r="14" fill="#c1272d" fill-opacity="0.85"/><ellipse cx="72" cy="40" rx="24" ry="6" fill="none" stroke="#e8b04b" stroke-width="1.5" transform="rotate(-18 72 40)"/></svg>`,
    ),
    draw: (ctx, w, h) => {
      const space = ctx.createLinearGradient(0, 0, w, h)
      space.addColorStop(0, '#070917')
      space.addColorStop(0.55, '#191339')
      space.addColorStop(1, '#260f24')
      ctx.fillStyle = space
      ctx.fillRect(0, 0, w, h)

      const neb = ctx.createRadialGradient(w * 0.65, h * 0.42, 20, w * 0.65, h * 0.42, w * 0.48)
      neb.addColorStop(0, 'rgba(193, 39, 45, 0.35)')
      neb.addColorStop(0.5, 'rgba(99, 102, 241, 0.22)')
      neb.addColorStop(1, 'transparent')
      ctx.fillStyle = neb
      ctx.fillRect(0, 0, w, h)

      // Deterministic pixel stars
      for (let i = 0; i < 95; i++) {
        const sx = ((i * 197 + 31) % 100) / 100 * w
        const sy = ((i * 313 + 73) % 100) / 100 * h
        const size = i % 7 === 0 ? 7 : i % 3 === 0 ? 5 : 3
        ctx.fillStyle = i % 5 === 0 ? '#e8b04b' : i % 4 === 0 ? '#93c5fd' : '#ffffff'
        ctx.fillRect(Math.round(sx), Math.round(sy), size, size)
      }

      // Retro ringed planet
      const px = w * 0.62
      const py = h * 0.45
      const pr = Math.min(w, h) * 0.16
      const planetGrad = ctx.createLinearGradient(px - pr, py - pr, px + pr, py + pr)
      planetGrad.addColorStop(0, '#e8b04b')
      planetGrad.addColorStop(0.6, '#c1272d')
      planetGrad.addColorStop(1, '#3b0a18')
      ctx.fillStyle = planetGrad
      ctx.beginPath()
      ctx.arc(px, py, pr, 0, Math.PI * 2)
      ctx.fill()

      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(-0.28)
      ctx.strokeStyle = 'rgba(246, 239, 228, 0.85)'
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.ellipse(0, 0, pr * 1.75, pr * 0.42, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    },
  },
  {
    id: 'aviator-hud',
    name: 'Aviator HUD',
    nameI18n: { en: 'Aviator HUD', es: 'Radar Aviador', fr: 'Radar Aviateur' },
    previewUrl: createSvgDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><rect width="120" height="80" fill="#091310"/><circle cx="60" cy="40" r="28" fill="none" stroke="#4ade80" stroke-opacity="0.45" stroke-width="1.2"/><circle cx="60" cy="40" r="17" fill="none" stroke="#4ade80" stroke-opacity="0.7" stroke-width="1.2" stroke-dasharray="4 3"/><path d="M60 6V74M16 40H104" stroke="#4ade80" stroke-opacity="0.35" stroke-width="1"/><path d="M60 40L82 22" stroke="#e8b04b" stroke-width="2"/><circle cx="77" cy="26" r="2.5" fill="#e8b04b"/></svg>`,
    ),
    draw: (ctx, w, h) => {
      const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.65)
      bg.addColorStop(0, '#0f2920')
      bg.addColorStop(1, '#06110d')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      const cx = w / 2
      const cy = h / 2
      const maxR = Math.min(w, h) * 0.42

      for (const ratio of [0.35, 0.65, 1]) {
        ctx.strokeStyle = ratio === 0.65 ? 'rgba(74, 222, 128, 0.55)' : 'rgba(74, 222, 128, 0.28)'
        ctx.lineWidth = ratio === 1 ? 4 : 2.5
        ctx.setLineDash(ratio === 0.65 ? [14, 10] : [])
        ctx.beginPath()
        ctx.arc(cx, cy, maxR * ratio, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.setLineDash([])

      // Crosshair + degree ticks
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.3)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(cx - maxR * 1.15, cy)
      ctx.lineTo(cx + maxR * 1.15, cy)
      ctx.moveTo(cx, cy - maxR * 1.15)
      ctx.lineTo(cx, cy + maxR * 1.15)
      ctx.stroke()

      // Sweep beam
      ctx.strokeStyle = '#e8b04b'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + maxR * 0.72, cy - maxR * 0.62)
      ctx.stroke()

      ctx.fillStyle = '#e8b04b'
      ctx.beginPath()
      ctx.arc(cx + maxR * 0.55, cy - maxR * 0.47, 10, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#4ade80'
      ctx.beginPath()
      ctx.arc(cx - maxR * 0.35, cy + maxR * 0.22, 8, 0, Math.PI * 2)
      ctx.fill()
    },
  },
  {
    id: 'tokyo-neon',
    name: 'Tokyo Neon',
    nameI18n: { en: 'Tokyo Neon', es: 'Tokio Neón', fr: 'Tokyo Néon' },
    previewUrl: createSvgDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><rect width="120" height="80" fill="#0d0718"/><rect x="14" y="24" width="16" height="44" fill="#1b1035" stroke="#ff2e93" stroke-width="1.4"/><rect x="38" y="14" width="20" height="54" fill="#1b1035" stroke="#22d3ee" stroke-width="1.4"/><rect x="66" y="20" width="18" height="48" fill="#1b1035" stroke="#e8b04b" stroke-width="1.4"/><rect x="90" y="30" width="16" height="38" fill="#1b1035" stroke="#ff2e93" stroke-width="1.4"/><line x1="0" y1="68" x2="120" y2="68" stroke="#22d3ee" stroke-width="2"/></svg>`,
    ),
    draw: (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#07040f')
      sky.addColorStop(0.65, '#190b2e')
      sky.addColorStop(1, '#091522')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, w, h)

      const bars = [
        { x: 0.08, y: 0.28, bw: 0.14, c: '#ff2e93' },
        { x: 0.25, y: 0.14, bw: 0.17, c: '#22d3ee' },
        { x: 0.46, y: 0.22, bw: 0.16, c: '#e8b04b' },
        { x: 0.66, y: 0.12, bw: 0.15, c: '#ff2e93' },
        { x: 0.84, y: 0.3, bw: 0.1, c: '#22d3ee' },
      ]
      for (const b of bars) {
        const bx = w * b.x
        const by = h * b.y
        const bw = w * b.bw
        const bh = h * 0.78 - by
        ctx.fillStyle = '#120a24'
        ctx.fillRect(bx, by, bw, bh)
        ctx.strokeStyle = b.c
        ctx.lineWidth = 4
        ctx.strokeRect(bx, by, bw, bh)
        ctx.fillStyle = b.c
        for (let wy = by + 24; wy < by + bh - 24; wy += 36) {
          ctx.fillRect(bx + 18, wy, bw - 36, 8)
        }
      }

      ctx.strokeStyle = '#22d3ee'
      ctx.lineWidth = 3
      for (let i = 0; i < 6; i++) {
        const y = h * 0.78 + i * (h * 0.04)
        ctx.globalAlpha = 0.7 - i * 0.09
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    },
  },
  {
    id: 'seigaiha-gold',
    name: 'Seigaiha Gold',
    nameI18n: { en: 'Seigaiha Gold', es: 'Seigaiha Oro', fr: 'Seigaiha Or' },
    previewUrl: createSvgDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><rect width="120" height="80" fill="#121420"/><g fill="none" stroke="#e8b04b" stroke-width="1.3"><circle cx="30" cy="40" r="22"/><circle cx="30" cy="40" r="14"/><circle cx="90" cy="40" r="22"/><circle cx="90" cy="40" r="14"/><circle cx="60" cy="60" r="22"/><circle cx="60" cy="60" r="14"/></g></svg>`,
    ),
    draw: (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, w, h)
      bg.addColorStop(0, '#0f1322')
      bg.addColorStop(1, '#1a1210')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      const stepX = 150
      const stepY = 75
      for (let row = -1; row * stepY <= h + stepY; row++) {
        const offsetX = row % 2 === 0 ? 0 : stepX / 2
        for (let col = -1; col * stepX <= w + stepX; col++) {
          const cx = col * stepX + offsetX
          const cy = row * stepY
          for (const r of [74, 54, 34, 15]) {
            ctx.beginPath()
            ctx.arc(cx, cy, r, Math.PI, 0)
            ctx.fillStyle = r === 74 ? '#15192a' : 'transparent'
            if (r === 74) ctx.fill()
            ctx.strokeStyle = r === 74 ? '#e8b04b' : r === 54 ? 'rgba(232,176,75,0.65)' : '#c1272d'
            ctx.lineWidth = r === 74 ? 3 : 2
            ctx.stroke()
          }
        }
      }
    },
  },
]

export async function loadPresetImage(preset: DemoPreset): Promise<LoadedUserImage> {
  const width = 1200
  const height = 800
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Impossibile generare il preset.')
  preset.draw(ctx, width, height)

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result)
      else reject(new Error('Impossibile esportare il preset.'))
    }, 'image/png')
  })

  const url = URL.createObjectURL(blob)
  const element = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Impossibile caricare il preset.'))
    }
    img.src = url
  })

  return {
    key: url,
    element,
    width: element.naturalWidth || width,
    height: element.naturalHeight || height,
  }
}
