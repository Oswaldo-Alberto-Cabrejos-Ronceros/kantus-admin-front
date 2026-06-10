<script lang="ts" setup>
/**
 * «Brasa viva» — escena de fuego en canvas para el fondo del login.
 *
 * Un lecho de carbones que respira en el horizonte inferior, ascuas que
 * ascienden con viento turbulento, carbones que «revientan» en chispazos
 * aleatorios, humo lento, aire caliente que tiembla sobre las brasas y
 * rescoldos incrustados en el carbón. El puntero actúa como una brisa
 * que empuja las ascuas.
 *
 * Modo oscuro: noche sobre la parrilla (mezcla aditiva, brillo real).
 * Modo claro: amanecer sobre la parrilla (cobres saturados sobre crema).
 *
 * Respeta prefers-reduced-motion (cuadro estático), pausa con la pestaña
 * oculta y limita el devicePixelRatio para mantener 60 fps.
 */

type RGB = [number, number, number]

interface Coal { x: number, y: number, r: number, ph1: number, ph2: number, sp1: number, sp2: number, flash: number }
interface Lump { x: number, y: number, rx: number, ry: number }
interface Crack { x: number, y: number, len: number, angle: number, ph: number, sp: number }
interface Ember {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  age: number
  life: number
  drift: number
  wamp: number
  wfreq: number
  wph: number
  fph: number
  ffreq: number
}
interface Spark { x: number, y: number, px: number, py: number, vx: number, vy: number, age: number, life: number, size: number }
interface Puff { x: number, y: number, r: number, vy: number, grow: number, age: number, life: number, drift: number, ph: number }
interface Mote { bx: number, by: number, size: number, ph: number, freq: number, ax: number, ay: number }
interface Shim { x: number, top: number, bottom: number, width: number, amp: number, freq: number, ph: number }

const canvasRef = ref<HTMLCanvasElement | null>(null)
const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')

function makePalette(dark: boolean) {
  return dark
    ? {
        emberCore: [255, 243, 214] as RGB,
        emberMid: [251, 191, 36] as RGB,
        emberDeep: [234, 88, 12] as RGB,
        glow: [234, 88, 12] as RGB,
        glowHot: [251, 146, 60] as RGB,
        lumpTop: [44, 25, 14] as RGB,
        lumpBottom: [13, 8, 5] as RGB,
        smoke: [196, 154, 122] as RGB,
        smokeAlpha: 0.040,
        sparkCore: [255, 248, 230] as RGB,
        shimmer: [255, 214, 160] as RGB,
        shimmerAlpha: 0.030,
        horizonAlpha: 0.30,
        emberHalo: 0.20,
        additive: true
      }
    : {
        emberCore: [255, 237, 200] as RGB,
        emberMid: [234, 88, 12] as RGB,
        emberDeep: [154, 52, 18] as RGB,
        glow: [234, 88, 12] as RGB,
        glowHot: [249, 115, 22] as RGB,
        lumpTop: [133, 77, 44] as RGB,
        lumpBottom: [70, 40, 24] as RGB,
        smoke: [120, 85, 60] as RGB,
        smokeAlpha: 0.050,
        sparkCore: [194, 65, 12] as RGB,
        shimmer: [255, 255, 250] as RGB,
        shimmerAlpha: 0.16,
        horizonAlpha: 0.28,
        emberHalo: 0.14,
        additive: false
      }
}

const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

let ctx: CanvasRenderingContext2D | null = null
let lumpLayer: HTMLCanvasElement | null = null
let raf = 0
let running = false
let reduced = false
let w = 0
let h = 0
let dpr = 1
let t0 = 0
let lastNow = 0
let nextPop = 0
let pointerWind = 0
let pointerX = -9999
let pointerY = -9999
let lastPointerX = 0
let hasPointer = false
let palette = makePalette(true)

let coals: Coal[] = []
let lumps: Lump[] = []
let cracks: Crack[] = []
let embers: Ember[] = []
let sparks: Spark[] = []
let puffs: Puff[] = []
let motes: Mote[] = []
let shims: Shim[] = []

// ── Construcción de la escena ─────────────────────────────────────────────────

function buildScene() {
  coals = []
  lumps = []
  cracks = []
  embers = []
  sparks = []
  puffs = []
  motes = []
  shims = []

  const coalCount = Math.round(clamp(w / 50, 14, 36))
  for (let i = 0; i < coalCount; i++) {
    coals.push({
      x: (i + 0.5) * (w / coalCount) + rand(-w / coalCount / 2.4, w / coalCount / 2.4),
      y: h - rand(10, 26),
      r: rand(18, 48),
      ph1: rand(0, Math.PI * 2),
      ph2: rand(0, Math.PI * 2),
      sp1: rand(0.5, 1.4),
      sp2: rand(1.6, 3.2),
      flash: 0
    })
  }

  // Dos filas de carbones oscuros; los huecos dejan pasar el brillo
  const bigCount = Math.round(clamp(w / 70, 10, 26))
  for (let i = 0; i < bigCount; i++) {
    lumps.push({
      x: (i + 0.5) * (w / bigCount) + rand(-18, 18),
      y: h - rand(0, 9),
      rx: rand(30, 64),
      ry: rand(11, 20)
    })
  }
  const smallCount = Math.round(clamp(w / 95, 7, 18))
  for (let i = 0; i < smallCount; i++) {
    lumps.push({
      x: (i + 0.5) * (w / smallCount) + rand(-26, 26),
      y: h - rand(16, 28),
      rx: rand(18, 42),
      ry: rand(8, 14)
    })
  }

  // Rescoldos: grietas incandescentes sobre los carbones
  for (const lump of lumps) {
    if (Math.random() < 0.55) {
      cracks.push({
        x: lump.x + rand(-lump.rx * 0.6, lump.rx * 0.6),
        y: lump.y - rand(lump.ry * 0.2, lump.ry * 0.85),
        len: rand(3, 10),
        angle: rand(-0.5, 0.5),
        ph: rand(0, Math.PI * 2),
        sp: rand(1.2, 3.4)
      })
    }
  }

  const emberCount = Math.round(clamp(w / 16, 42, 100))
  for (let i = 0; i < emberCount; i++) {
    embers.push(spawnEmber(true))
  }

  for (let i = 0; i < 6; i++) {
    puffs.push(spawnPuff(true))
  }

  const moteCount = Math.round(clamp(w / 55, 14, 30))
  for (let i = 0; i < moteCount; i++) {
    motes.push({
      bx: rand(0, w),
      by: rand(h * 0.05, h * 0.8),
      size: rand(0.8, 2.1),
      ph: rand(0, Math.PI * 2),
      freq: rand(0.08, 0.25),
      ax: rand(10, 34),
      ay: rand(6, 18)
    })
  }

  const sorted = [...coals].sort((a, b) => b.r - a.r)
  for (const coal of sorted.slice(0, 7)) {
    shims.push({
      x: coal.x,
      top: coal.y - rand(110, 190),
      bottom: coal.y - 6,
      width: rand(26, 54),
      amp: rand(3, 8),
      freq: rand(1.4, 2.8),
      ph: rand(0, Math.PI * 2)
    })
  }

  renderLumpLayer()
}

function spawnEmber(scatter = false): Ember {
  const coal = coals[Math.floor(Math.random() * coals.length)]!
  const x = coal.x + rand(-coal.r, coal.r) * 0.8
  const y = scatter ? rand(h * 0.18, h - 12) : coal.y - rand(0, 10)
  const life = rand(4, 9)
  return {
    x,
    y,
    vx: 0,
    vy: -rand(16, 56),
    size: rand(1, 3.2),
    age: scatter ? rand(0, life * 0.8) : 0,
    life,
    drift: rand(0.4, 1.2),
    wamp: rand(4, 16),
    wfreq: rand(0.5, 1.6),
    wph: rand(0, Math.PI * 2),
    fph: rand(0, Math.PI * 2),
    ffreq: rand(3, 9)
  }
}

function spawnPuff(scatter = false): Puff {
  const coal = coals[Math.floor(Math.random() * coals.length)]!
  const life = rand(7, 13)
  return {
    x: coal.x + rand(-20, 20),
    y: coal.y - rand(4, 16),
    r: rand(26, 56),
    vy: rand(13, 26),
    grow: rand(10, 22),
    age: scatter ? rand(0, life) : 0,
    life,
    drift: rand(1.2, 2.4),
    ph: rand(0, Math.PI * 2)
  }
}

/** Pre-renderiza los carbones oscuros (estáticos) en una capa aparte */
function renderLumpLayer() {
  if (!lumpLayer) lumpLayer = document.createElement('canvas')
  lumpLayer.width = Math.max(1, Math.round(w * dpr))
  lumpLayer.height = Math.max(1, Math.round(h * dpr))
  const lctx = lumpLayer.getContext('2d')
  if (!lctx) return
  lctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  lctx.clearRect(0, 0, w, h)
  for (const lump of lumps) {
    const grad = lctx.createLinearGradient(0, lump.y - lump.ry, 0, lump.y + lump.ry)
    grad.addColorStop(0, rgba(palette.lumpTop, 0.96))
    grad.addColorStop(1, rgba(palette.lumpBottom, 1))
    lctx.fillStyle = grad
    lctx.beginPath()
    lctx.ellipse(lump.x, lump.y, lump.rx, lump.ry, 0, 0, Math.PI * 2)
    lctx.fill()
  }
}

// ── Simulación ────────────────────────────────────────────────────────────────

function windAt(t: number) {
  return Math.sin(t * 0.32) * 0.5 + Math.sin(t * 0.13 + 1.7) * 0.8
}

function update(dt: number, t: number) {
  pointerWind *= Math.pow(0.12, dt)
  const wind = windAt(t) * 22 + pointerWind

  for (const coal of coals) {
    if (coal.flash > 0) coal.flash = Math.max(0, coal.flash - dt * 1.9)
  }

  // Un carbón «revienta» a intervalos irregulares
  if (t >= nextPop && coals.length > 0) {
    nextPop = t + rand(1.6, 4.4)
    const coal = coals[Math.floor(Math.random() * coals.length)]!
    coal.flash = 1
    const n = Math.round(rand(9, 17))
    for (let i = 0; i < n; i++) {
      const angle = -Math.PI / 2 + rand(-1, 1)
      const speed = rand(80, 280)
      sparks.push({
        x: coal.x + rand(-6, 6),
        y: coal.y - 4,
        px: coal.x,
        py: coal.y - 4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: rand(0.45, 1.15),
        size: rand(0.8, 2.4)
      })
    }
  }

  for (let i = 0; i < embers.length; i++) {
    const e = embers[i]!
    e.age += dt
    if (e.age >= e.life || e.y < -12) {
      embers[i] = spawnEmber()
      continue
    }
    e.vy = Math.max(e.vy - 14 * dt, -110)
    e.vx = Math.sin(t * e.wfreq + e.wph) * e.wamp
    // Brisa local del puntero
    if (hasPointer) {
      const dx = e.x - pointerX
      const dy = e.y - pointerY
      const dist = Math.hypot(dx, dy)
      if (dist < 160 && dist > 0.5) {
        const push = (1 - dist / 160) * 130
        e.x += (dx / dist) * push * dt
        e.y -= (1 - dist / 160) * 60 * dt
      }
    }
    e.x += (e.vx + wind * e.drift) * dt
    e.y += e.vy * dt
  }

  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]!
    s.age += dt
    if (s.age >= s.life) {
      sparks.splice(i, 1)
      continue
    }
    s.px = s.x
    s.py = s.y
    s.vy += 320 * dt
    s.vx *= Math.pow(0.4, dt)
    s.x += s.vx * dt
    s.y += s.vy * dt
  }

  for (let i = 0; i < puffs.length; i++) {
    const puff = puffs[i]!
    puff.age += dt
    if (puff.age >= puff.life) {
      puffs[i] = spawnPuff()
      continue
    }
    puff.y -= puff.vy * dt
    puff.r += puff.grow * dt
    puff.x += (wind * puff.drift + Math.sin(t * 0.4 + puff.ph) * 6) * dt
  }
}

// ── Dibujo ────────────────────────────────────────────────────────────────────

function draw(t: number) {
  if (!ctx) return
  const p = palette
  ctx.clearRect(0, 0, w, h)

  // Humo (detrás de todo)
  for (const puff of puffs) {
    const k = puff.age / puff.life
    const alpha = Math.sin(Math.PI * k) * p.smokeAlpha
    if (alpha <= 0.002) continue
    const grad = ctx.createRadialGradient(puff.x, puff.y, 0, puff.x, puff.y, puff.r)
    grad.addColorStop(0, rgba(p.smoke, alpha))
    grad.addColorStop(1, rgba(p.smoke, 0))
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2)
    ctx.fill()
  }

  if (p.additive) ctx.globalCompositeOperation = 'lighter'

  // Resplandor del horizonte, latiendo con los carbones
  let avg = 0
  const sampled = Math.min(coals.length, 8)
  for (let i = 0; i < sampled; i++) {
    const coal = coals[i]!
    avg += coalIntensity(coal, t)
  }
  avg = sampled > 0 ? avg / sampled : 0.6
  const horizon = ctx.createRadialGradient(w / 2, h + h * 0.06, 0, w / 2, h + h * 0.06, Math.max(w * 0.72, h * 0.55))
  horizon.addColorStop(0, rgba(p.glowHot, p.horizonAlpha * (0.7 + avg * 0.45)))
  horizon.addColorStop(0.45, rgba(p.glow, p.horizonAlpha * 0.4 * (0.7 + avg * 0.45)))
  horizon.addColorStop(1, rgba(p.glow, 0))
  ctx.fillStyle = horizon
  ctx.fillRect(0, 0, w, h)

  // Brillo individual de cada carbón
  for (const coal of coals) {
    const k = coalIntensity(coal, t)
    const radius = coal.r * (1.5 + coal.flash * 0.9)
    const grad = ctx.createRadialGradient(coal.x, coal.y, 0, coal.x, coal.y, radius)
    grad.addColorStop(0, rgba(p.glowHot, 0.5 * k + coal.flash * 0.45))
    grad.addColorStop(0.5, rgba(p.glow, 0.22 * k))
    grad.addColorStop(1, rgba(p.glow, 0))
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.ellipse(coal.x, coal.y, radius, radius * 0.5, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  // Carbones oscuros encima del brillo (la luz se cuela por los huecos)
  ctx.globalCompositeOperation = 'source-over'
  if (lumpLayer) ctx.drawImage(lumpLayer, 0, 0, w, h)

  if (p.additive) ctx.globalCompositeOperation = 'lighter'

  // Rescoldos incandescentes sobre los carbones
  for (const crack of cracks) {
    const k = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * crack.sp + crack.ph))
    ctx.strokeStyle = rgba(p.emberMid, 0.55 * k)
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(crack.x - Math.cos(crack.angle) * crack.len, crack.y - Math.sin(crack.angle) * crack.len)
    ctx.lineTo(crack.x + Math.cos(crack.angle) * crack.len, crack.y + Math.sin(crack.angle) * crack.len)
    ctx.stroke()
  }

  // Aire caliente que tiembla sobre las brasas
  for (const shim of shims) {
    const offset = Math.sin(t * shim.freq + shim.ph) * shim.amp
    const grad = ctx.createLinearGradient(0, shim.top, 0, shim.bottom)
    grad.addColorStop(0, rgba(p.shimmer, 0))
    grad.addColorStop(1, rgba(p.shimmer, p.shimmerAlpha))
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.ellipse(shim.x + offset, (shim.top + shim.bottom) / 2, shim.width / 2, (shim.bottom - shim.top) / 2, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  // Ascuas
  for (const e of embers) {
    const fadeIn = clamp(e.age / 0.4, 0, 1)
    const fadeOut = clamp((e.life - e.age) / (e.life * 0.3), 0, 1)
    const flicker = 0.55 + 0.45 * Math.sin(t * e.ffreq + e.fph)
    const alpha = fadeIn * fadeOut * flicker
    if (alpha <= 0.01) continue
    const heat = clamp(1 - e.age / e.life, 0, 1)
    ctx.fillStyle = rgba(p.emberDeep, alpha * p.emberHalo)
    ctx.beginPath()
    ctx.arc(e.x, e.y, e.size * 3.1, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = heat > 0.6 ? rgba(p.emberCore, alpha) : rgba(p.emberMid, alpha)
    ctx.beginPath()
    ctx.arc(e.x, e.y, e.size * (0.5 + heat * 0.5), 0, Math.PI * 2)
    ctx.fill()
  }

  // Chispas de los carbones que revientan
  for (const s of sparks) {
    const alpha = clamp(1 - s.age / s.life, 0, 1)
    ctx.strokeStyle = rgba(p.sparkCore, alpha)
    ctx.lineWidth = s.size
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(s.px, s.py)
    ctx.lineTo(s.x, s.y)
    ctx.stroke()
  }

  // Motas doradas a contraluz (solo amanecer / modo claro)
  if (!p.additive) {
    for (const mote of motes) {
      const x = mote.bx + Math.sin(t * mote.freq + mote.ph) * mote.ax
      const y = mote.by + Math.sin(t * mote.freq * 0.7 + mote.ph * 1.3) * mote.ay
      const alpha = 0.10 + 0.14 * (0.5 + 0.5 * Math.sin(t * 0.9 + mote.ph * 2))
      ctx.fillStyle = rgba(p.emberDeep, alpha)
      ctx.beginPath()
      ctx.arc(x, y, mote.size, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  ctx.globalCompositeOperation = 'source-over'
}

function coalIntensity(coal: Coal, t: number) {
  const n = 0.5 + 0.27 * Math.sin(t * coal.sp1 + coal.ph1) + 0.23 * Math.sin(t * coal.sp2 + coal.ph2)
  return clamp(n + coal.flash * 1.1, 0.1, 1.6)
}

// ── Ciclo de vida ─────────────────────────────────────────────────────────────

function frame(now: number) {
  if (!running) return
  const dt = Math.min((now - lastNow) / 1000, 0.05)
  lastNow = now
  const t = (now - t0) / 1000
  update(dt, t)
  draw(t)
  raf = requestAnimationFrame(frame)
}

function start() {
  if (running || reduced) return
  running = true
  lastNow = performance.now()
  raf = requestAnimationFrame(frame)
}

function stop() {
  running = false
  if (raf) cancelAnimationFrame(raf)
  raf = 0
}

function resize() {
  const canvas = canvasRef.value
  if (!canvas || !ctx) return
  w = canvas.clientWidth
  h = canvas.clientHeight
  dpr = Math.min(window.devicePixelRatio || 1, 1.75)
  canvas.width = Math.max(1, Math.round(w * dpr))
  canvas.height = Math.max(1, Math.round(h * dpr))
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  buildScene()
  if (reduced) drawStatic()
}

function drawStatic() {
  update(0.016, 3.7)
  draw(3.7)
}

function onPointerMove(event: PointerEvent) {
  const dx = event.clientX - lastPointerX
  lastPointerX = event.clientX
  pointerX = event.clientX
  pointerY = event.clientY
  hasPointer = true
  pointerWind = clamp(pointerWind + dx * 0.9, -90, 90)
}

function onPointerLeave(event: PointerEvent) {
  // Solo cuando el puntero sale de la ventana, no al cruzar entre elementos
  if (event.relatedTarget !== null) return
  hasPointer = false
  pointerX = -9999
  pointerY = -9999
}

function onVisibility() {
  if (document.hidden) {
    stop()
  } else {
    start()
  }
}

watch(isDark, (dark) => {
  palette = makePalette(dark)
  renderLumpLayer()
  if (reduced) drawStatic()
})

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  ctx = canvas.getContext('2d')
  if (!ctx) return
  palette = makePalette(isDark.value)
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  t0 = performance.now()
  nextPop = 1.2
  resize()
  window.addEventListener('resize', resize)
  if (!reduced) {
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerout', onPointerLeave, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    start()
  }
})

onBeforeUnmount(() => {
  stop()
  window.removeEventListener('resize', resize)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerout', onPointerLeave)
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<template>
  <canvas
    ref="canvasRef"
    class="pointer-events-none fixed inset-0 z-0 h-full w-full"
    aria-hidden="true"
  />
</template>
