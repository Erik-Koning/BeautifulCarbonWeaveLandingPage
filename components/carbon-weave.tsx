'use client'

import { useEffect, useRef } from 'react'
import { WEAVE_TUNING, type WeaveTuning } from '@/components/weave-tuning'

/**
 * Procedural 2/2-twill carbon-fiber weave, rendered as a single full-screen
 * WebGL fragment shader (no deps, one draw call). Grayscale at rest; the
 * cursor makes nearby tow "tiles" swell toward the viewer (per-tile scale +
 * local lens magnification + specular + a shadow ring) and reveals iridescent
 * colour on the lifted faces and in the seams between them.
 *
 * Three display modes, crossfaded smoothly on toggle:
 *   light — full contrast and colour
 *   calm  — flattened weave so foreground text reads easier
 *   dark  — a different light technique entirely: the weave stays visible as
 *           dark charcoal, faces never brighten, and the cursor makes ember
 *           light pool in the seams and stream up out of them as rays
 */

export type WeaveMode = 'light' | 'calm' | 'dark'

const MODE_PARAMS: Record<
  WeaveMode,
  { contrast: number; lift: number; color: number; dark: number }
> = {
  light: { contrast: 1, lift: 1, color: 1, dark: 0 },
  calm: { contrast: 0.4, lift: 0.75, color: 0.6, dark: 0 },
  dark: { contrast: 0.95, lift: 0.4, color: 0.4, dark: 1 },
}

const VERT = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const FRAG = `
precision highp float;

uniform vec2  u_res;      // buffer size, px
uniform float u_time;     // seconds
uniform vec2  u_mouse;    // buffer px, top-left origin
uniform float u_strength; // 0..1 cursor presence
uniform vec3  u_bg;       // page background, sRGB 0..1
uniform float u_cell;     // px per weave cell (dpr-scaled)
uniform float u_contrast; // weave tone contrast multiplier
uniform float u_lift;     // 3D protrusion multiplier
uniform float u_color;    // colour-reveal vividness multiplier
uniform float u_dark;     // 0 = face-lit light modes, 1 = seam-lit dark mode

// Live-tunable parameters (see components/weave-tuning.tsx)
uniform float u_radius;   // warp radius, fraction of viewport min side
uniform float u_liftArea; // protrusion field radius, x warp radius
uniform float u_glowArea; // glow/colour field radius, x warp radius
uniform float u_ambient;  // dark: resting weave visibility
uniform float u_seamStr;  // dark: seam glow strength
uniform float u_seamTint; // dark: 0 = white seams, 1 = full iridescence
uniform float u_spreadR;  // dark: glow influence radius, x warp radius
uniform float u_haloStr;  // dark: circular cursor glow strength
uniform float u_haloRad;  // dark: circular cursor glow radius, x warp radius
uniform float u_rayStr;   // dark: streak brightness
uniform float u_rayFade;  // dark: per-step streak fade
uniform float u_raySpread;// dark: streak feather cone width
uniform float u_rayJitter;// dark: streak direction wobble
uniform float u_rayAngle; // dark: directional beam angle, radians (90deg = up)
uniform float u_rayTilt;  // dark: 0 = radial burst (z-aligned), 1 = full beam
uniform float u_rayLen;   // dark: streak length/height multiplier

// Directional tow lighting (anisotropic carbon-fiber reflection)
uniform float u_lightAngle; // idle light direction, radians
uniform float u_lightMix;   // cursor takeover as light source, 0..1
uniform float u_litBaseH;   // horizontal tows: base level offset
uniform float u_litBaseV;   // vertical tows: base level offset
uniform float u_proxH;      // horizontal tows: cursor-proximity lightness
uniform float u_proxV;      // vertical tows: cursor-proximity lightness
uniform float u_gradIntH;   // horizontal: lengthwise gradient intensity
uniform float u_gradIntV;   // vertical: lengthwise gradient intensity
uniform float u_gradMidH;   // horizontal: middle-shade position
uniform float u_gradMidV;   // vertical: middle-shade position
uniform vec3  u_gradH;      // horizontal shades: light end / middle / far end
uniform vec3  u_gradV;      // vertical shades: light end / middle / far end

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

// Three-stop gradient: piecewise-linear through (0, s.x) (mid, s.y) (1, s.z)
float grad3(vec3 s, float mid, float x) {
  return x < mid
    ? mix(s.x, s.y, x / max(mid, 1e-3))
    : mix(s.y, s.z, (x - mid) / max(1.0 - mid, 1e-3));
}

// Smooth value noise — spatially coherent, for jitter that must not read
// as per-pixel grain
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
             f.y);
}

vec3 spectral(float t) {
  return 0.55 + 0.45 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}

// Seam openness of the undistorted weave at buffer position p — used by the
// dark-mode ray march to find where light escapes between the tows. Kept
// deliberately soft so the streaks it feeds blur into one another.
float weaveGap(vec2 p) {
  vec2 g = p / u_cell;
  vec2 id = floor(g);
  float t4 = mod(id.x - id.y, 4.0);
  float warpTop = step(t4, 1.5);
  vec2 f = fract(g);
  float across = mix(f.y, f.x, warpTop);
  float hc = pow(sin(3.14159 * across), 0.65);
  return pow(1.0 - hc, 1.8);
}

void main() {
  vec2 frag = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);

  // Two cursor influence fields with independently tunable areas: rp drives
  // the 3D protrusion (lens, tile lift, shadow ring), rg drives the glow
  // (colour reveal, contrast opening, dark-mode light gating)
  float r    = min(u_res.x, u_res.y) * u_radius;
  float rp   = r * u_liftArea;
  float rg   = r * u_glowArea;
  vec2  toM  = frag - u_mouse;
  float d    = length(toM);
  float inflP = exp(-(d * d) / (rp * rp)) * u_strength;
  float inflG = exp(-(d * d) / (rg * rg)) * u_strength;

  // Lens bulge: the weave nearest the cursor magnifies, reading as a dome
  // rising toward the screen.
  vec2 p = u_mouse + toM * (1.0 - 0.16 * inflP * u_lift);

  vec2 g  = p / u_cell;
  vec2 id = floor(g);

  // Per-tile lift, driven by the tile centre so each tow segment moves as one
  vec2  cellCenter = (id + 0.5) * u_cell;
  float dc   = length(cellCenter - u_mouse);
  float lift = exp(-(dc * dc) / (rp * rp * 0.8)) * u_strength * u_lift;

  // A rising tile's face magnifies; seams crack open between neighbours
  vec2 f = fract(g);
  f = 0.5 + (f - 0.5) * (1.0 - 0.28 * lift);

  // 2/2 twill: which tow lies on top in this cell (the diagonal rib pattern)
  float t4      = mod(id.x - id.y, 4.0);
  float warpTop = step(t4, 1.5); // 1 -> vertical tow on top

  float across = mix(f.y, f.x, warpTop);
  float along  = mix(f.x, f.y, warpTop);
  float towId  = mix(id.y, id.x, warpTop);

  // Rounded tow cross-section — the curved face of each "tile"
  float hc = pow(sin(3.14159 * across), 0.65);

  // Crimp: the tow dips where it dives under the crossing tow. uLen is the
  // 0..1 position along the visible two-cell tow segment.
  float span  = mix(t4 - 2.0, 1.0 - t4, warpTop);
  float uLen  = clamp((span + along) * 0.5, 0.0, 1.0);
  float crimp = 0.86 + 0.14 * sin(3.14159 * uLen);

  // Fibre striations along the tow, plus a faint filament sparkle
  float fib     = 0.5 + 0.5 * sin((across + hash(vec2(towId, warpTop)) * 3.1) * 40.0);
  float sparkle = hash(vec2(floor(across * 22.0) + towId * 13.7,
                            floor(along * 4.0) + warpTop * 57.0));

  float shade = (0.30 + 0.70 * hc) * crimp;
  shade *= 0.90 + 0.07 * fib + 0.06 * sparkle;

  // Directional tow lighting: carbon fiber's anisotropic reflection. The
  // idle light sits at u_lightAngle; while hovering, the cursor becomes a
  // point light. Horizontal tows use a light-aware gradient anchored to the
  // lit end; vertical tows use their own gradient class — a positional
  // top / middle / bottom ramp along the segment.
  vec2 Lidle = vec2(cos(u_lightAngle), -sin(u_lightAngle));
  vec2 Lcur  = -toM / max(d, 1e-3);
  vec2 L     = normalize(mix(Lidle, Lcur, u_strength * u_lightMix) + 1e-4);
  // horizontal tows flip their ramp with the light's x component; vertical
  // tows with its y component (lit from the top by default, flipping when
  // the cursor light moves below), each scaled by axis alignment
  float flipH = smoothstep(-0.25, 0.25, L.x);
  float flipV = smoothstep(-0.25, 0.25, L.y);
  float gH = grad3(u_gradH, u_gradMidH, mix(uLen, 1.0 - uLen, flipH));
  float gV = grad3(u_gradV, u_gradMidV, mix(uLen, 1.0 - uLen, flipV));
  shade += mix(u_litBaseH, u_litBaseV, warpTop) * hc;
  // proximity light: tow faces brighten as the cursor nears, per orientation,
  // sized by the glow field
  shade += mix(u_proxH, u_proxV, warpTop) * inflG * hc;
  shade += mix((gH - 0.5) * 2.0 * u_gradIntH * abs(L.x),
               (gV - 0.5) * 2.0 * u_gradIntV * abs(L.y), warpTop) * hc;

  // Idle life: a slow diagonal sheen sweeping the weave
  float band  = (frag.x + frag.y) / (u_res.x + u_res.y);
  float sheen = pow(0.5 + 0.5 * cos((band - u_time * 0.018) * 12.0), 6.0);
  shade += sheen * hc * mix(0.030, 0.055, warpTop);

  // Cursor 3D response: lifted tiles brighten and catch a hard specular,
  // while a soft shadow ring hugs the base of the bulge for depth. In dark
  // mode the faces stay unlit — all cursor light moves into the seams.
  float lm = 1.0 - u_dark;
  float ring = exp(-pow(d - rp * 0.9, 2.0) / pow(rp * 0.45, 2.0)) * u_strength * u_lift;
  shade += lift * hc * 0.35 * lm;
  shade -= ring * (1.0 - hc) * 0.30 * lm;
  shade -= ring * 0.07 * lm;

  float spec = pow(max(hc, 0.0), 8.0) * lift;

  // Compose the grayscale weave over the page background; contrast opens up
  // under the cursor, and the whole range flattens toward the mid tone in
  // calm mode
  float lo = mix(0.845, 0.70, inflG);
  float hi = mix(0.26, 0.44, inflG);
  float tone = lo + hi * clamp(shade, 0.0, 1.35);
  float mid  = lo + 0.62 * hi;
  tone = mid + (tone - mid) * u_contrast;
  vec3 col = u_bg * tone;

  // Colour reveal: iridescence on the lifted faces, glow between the tiles.
  // u_color desaturates and dims the reveal for the darker modes.
  float hue = across * 0.30 + (id.x + id.y) * 0.021 + warpTop * 0.5 + u_time * 0.012;
  vec3  iriRaw = spectral(hue);
  vec3  iri = mix(vec3(dot(iriRaw, vec3(0.299, 0.587, 0.114))), iriRaw, 0.35 + 0.65 * u_color)
      * (0.35 + 0.65 * u_color);
  float gap  = pow(1.0 - hc, 3.0);
  float cAmt = 0.30 + 0.70 * u_color;

  col += iri * gap * inflG * 0.60 * cAmt * lm;
  col  = mix(col, iri * (0.35 + 0.75 * shade), inflG * 0.45 * cAmt * lm);
  col += mix(vec3(1.0), iri, 0.6) * spec * 0.55 * (0.4 + 0.6 * u_color) * lm;

  // ---- Dark mode: seam-lit technique --------------------------------------
  // The weave stays visible as charcoal everywhere; under the cursor the
  // faces dim slightly while a soft off-white glow rises out of the seams
  // and spreads evenly in all directions (ring-blurred, so no streaking).
  col += vec3(shade) * u_ambient * u_dark * (1.0 - 0.55 * inflG);

  if (u_dark > 0.01 && u_strength > 0.01) {
    // wider influence than the light modes, for a broad soft spill
    float rw = rg * u_spreadR;
    float inflW = exp(-(d * d) / (rw * rw)) * u_strength;

    // near-white light pooling in the seams, with only a tint of colour.
    // The wide falloff bleeds it up the tile edges — no sampled bloom rings,
    // which echoed the seams as double lines across each tile face.
    vec3 seamCol = mix(vec3(0.92, 0.93, 0.95), iriRaw, u_seamTint);
    float gapW = pow(1.0 - hc, 1.4);
    col += seamCol * gapW * inflW * u_seamStr * u_dark;

    // Streak travel direction: u_rayTilt blends from a pure radial burst
    // (0 — reads as a light on the z axis pointing out of the screen)
    // toward a uniform beam at u_rayAngle (1 — e.g. 90deg = rising straight
    // up the page). Mid values tilt the burst off the z axis.
    vec3 glow = vec3(0.86, 0.88, 0.92);
    vec2 outw = toM / max(d, 1e-3);
    vec2 beam = vec2(cos(u_rayAngle), -sin(u_rayAngle));
    // The radial share of the direction fades out approaching the cursor:
    // outw spins per-pixel at the origin, and any radial component there
    // knots the marches into a visible artifact at the exact cursor point.
    float radialW = (1.0 - u_rayTilt) * smoothstep(0.0, r * 0.3, d);
    vec2 sd0 = -normalize(mix(beam, outw, radialW) + 1e-4);
    vec2 pp = vec2(-sd0.y, sd0.x);
    vec2 sd = normalize(sd0 + pp * (vnoise(frag / (u_cell * 1.5)) - 0.5) * u_rayJitter);
    float rays = 0.0;
    for (int i = 1; i <= 8; i++) {
      vec2 sp = frag + sd * (u_cell * 0.8 * u_rayLen) * float(i);
      vec2 sm = sp - u_mouse;
      float sInfl = exp(-dot(sm, sm) / (rw * rw)) * u_strength;
      float srcVar = 0.75 + 0.25 * hash(floor(sp / u_cell));
      // widening lateral taps: a cone blur, so each streak feathers out and
      // merges with its neighbours as it rises
      float spread = u_cell * (0.3 + 0.12 * float(i)) * u_raySpread;
      float g = weaveGap(sp)
              + weaveGap(sp + pp * spread)
              + weaveGap(sp - pp * spread);
      rays += (g / 3.0) * sInfl * srcVar * exp(-float(i) * u_rayFade);
    }
    // the centre fade is only needed near pure-radial, where direction is
    // undefined at the cursor; a directional beam stays defined everywhere
    float centreFade = mix(smoothstep(0.0, r * 0.12, d), 1.0, u_rayTilt);
    col += glow * rays * u_rayStr * centreFade * u_dark;

    // the circular cursor glow itself: deliberately tighter than the seam
    // and streak influence
    float rh = rg * u_haloRad;
    float halo = exp(-(d * d) / (rh * rh)) * u_strength;
    col += glow * halo * u_haloStr * u_dark;
  }

  gl_FragColor = vec4(col, 1.0);
}
`

/** Resolve any CSS color (incl. oklch) to sRGB via a 1px 2D canvas. */
function resolveColor(css: string): [number, number, number] {
  const fallback: [number, number, number] = [0.949, 0.945, 0.925]
  try {
    const c = document.createElement('canvas')
    c.width = c.height = 1
    const ctx = c.getContext('2d')
    if (!ctx) return fallback
    ctx.fillStyle = css
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return [r / 255, g / 255, b / 255]
  } catch {
    return fallback
  }
}

function pageBg(): [number, number, number] {
  // Read the theme variable, not body's backgroundColor: the body color is
  // CSS-transitioned on theme flips, so it would report a stale mid-fade value
  const cs = getComputedStyle(document.body)
  const themeVar = cs.getPropertyValue('--background').trim()
  return resolveColor(themeVar || cs.backgroundColor)
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, src)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

export function CarbonWeave({ mode = 'light' }: { mode?: WeaveMode }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const retargetRef = useRef<((m: WeaveMode) => void) | null>(null)

  useEffect(() => {
    retargetRef.current?.(mode)
  }, [mode])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const coarse = window.matchMedia('(pointer: coarse)').matches

    const gl = canvas.getContext('webgl', {
      alpha: false,
      depth: false,
      stencil: false,
      antialias: false,
      powerPreference: 'low-power',
    })
    if (!gl) return // dot-grid fallback stays visible

    const vs = compile(gl, gl.VERTEX_SHADER, VERT)
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
    if (!vs || !fs) return
    const prog = gl.createProgram()
    if (!prog) return
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    )
    const loc = gl.getAttribLocation(prog, 'a_pos')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    const U = {
      res: gl.getUniformLocation(prog, 'u_res'),
      time: gl.getUniformLocation(prog, 'u_time'),
      mouse: gl.getUniformLocation(prog, 'u_mouse'),
      strength: gl.getUniformLocation(prog, 'u_strength'),
      bg: gl.getUniformLocation(prog, 'u_bg'),
      cell: gl.getUniformLocation(prog, 'u_cell'),
      contrast: gl.getUniformLocation(prog, 'u_contrast'),
      lift: gl.getUniformLocation(prog, 'u_lift'),
      color: gl.getUniformLocation(prog, 'u_color'),
      dark: gl.getUniformLocation(prog, 'u_dark'),
      radius: gl.getUniformLocation(prog, 'u_radius'),
      liftArea: gl.getUniformLocation(prog, 'u_liftArea'),
      glowArea: gl.getUniformLocation(prog, 'u_glowArea'),
      ambient: gl.getUniformLocation(prog, 'u_ambient'),
      seamStr: gl.getUniformLocation(prog, 'u_seamStr'),
      seamTint: gl.getUniformLocation(prog, 'u_seamTint'),
      spreadR: gl.getUniformLocation(prog, 'u_spreadR'),
      haloStr: gl.getUniformLocation(prog, 'u_haloStr'),
      haloRad: gl.getUniformLocation(prog, 'u_haloRad'),
      rayStr: gl.getUniformLocation(prog, 'u_rayStr'),
      rayFade: gl.getUniformLocation(prog, 'u_rayFade'),
      raySpread: gl.getUniformLocation(prog, 'u_raySpread'),
      rayJitter: gl.getUniformLocation(prog, 'u_rayJitter'),
      rayAngle: gl.getUniformLocation(prog, 'u_rayAngle'),
      rayTilt: gl.getUniformLocation(prog, 'u_rayTilt'),
      rayLen: gl.getUniformLocation(prog, 'u_rayLen'),
      lightAngle: gl.getUniformLocation(prog, 'u_lightAngle'),
      lightMix: gl.getUniformLocation(prog, 'u_lightMix'),
      litBaseH: gl.getUniformLocation(prog, 'u_litBaseH'),
      litBaseV: gl.getUniformLocation(prog, 'u_litBaseV'),
      proxH: gl.getUniformLocation(prog, 'u_proxH'),
      proxV: gl.getUniformLocation(prog, 'u_proxV'),
      gradIntH: gl.getUniformLocation(prog, 'u_gradIntH'),
      gradIntV: gl.getUniformLocation(prog, 'u_gradIntV'),
      gradMidH: gl.getUniformLocation(prog, 'u_gradMidH'),
      gradMidV: gl.getUniformLocation(prog, 'u_gradMidV'),
      gradH: gl.getUniformLocation(prog, 'u_gradH'),
      gradV: gl.getUniformLocation(prog, 'u_gradV'),
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    // Light/dark tuning profiles, blended with the same easing as the mode
    // crossfade and re-read every frame so slider changes are live
    const blended: WeaveTuning = { ...WEAVE_TUNING.light }
    const blendTuning = (b: number) => {
      const L = WEAVE_TUNING.light
      const D = WEAVE_TUNING.dark
      for (const k in L) {
        const key = k as keyof WeaveTuning
        blended[key] = L[key] + (D[key] - L[key]) * b
      }
      return blended
    }

    const applyTuning = (T: WeaveTuning) => {
      gl.uniform1f(U.cell, T.cell * dpr)
      gl.uniform1f(U.radius, T.radius)
      gl.uniform1f(U.liftArea, T.liftArea)
      gl.uniform1f(U.glowArea, T.glowArea)
      gl.uniform1f(U.ambient, T.ambient)
      gl.uniform1f(U.seamStr, T.seamStr)
      gl.uniform1f(U.seamTint, T.seamTint)
      gl.uniform1f(U.spreadR, T.spreadR)
      gl.uniform1f(U.haloStr, T.haloStr)
      gl.uniform1f(U.haloRad, T.haloRad)
      gl.uniform1f(U.rayStr, T.rayStr)
      gl.uniform1f(U.rayFade, T.rayFade)
      gl.uniform1f(U.raySpread, T.raySpread)
      gl.uniform1f(U.rayJitter, T.rayJitter)
      gl.uniform1f(U.rayAngle, (T.rayAngle * Math.PI) / 180)
      gl.uniform1f(U.rayTilt, T.rayTilt)
      gl.uniform1f(U.rayLen, T.rayLen)
      gl.uniform1f(U.lightAngle, (T.lightAngle * Math.PI) / 180)
      gl.uniform1f(U.lightMix, T.lightMix)
      gl.uniform1f(U.litBaseH, T.baseH)
      gl.uniform1f(U.litBaseV, T.baseV)
      gl.uniform1f(U.proxH, T.proxH)
      gl.uniform1f(U.proxV, T.proxV)
      gl.uniform1f(U.gradIntH, T.gradIntH)
      gl.uniform1f(U.gradIntV, T.gradIntV)
      gl.uniform1f(U.gradMidH, T.gradMidH)
      gl.uniform1f(U.gradMidV, T.gradMidV)
      gl.uniform3f(U.gradH, T.gradH0, T.gradH1, T.gradH2)
      gl.uniform3f(U.gradV, T.gradV0, T.gradV1, T.gradV2)
    }
    applyTuning(blendTuning(MODE_PARAMS[mode].dark))

    // Mode parameters, eased toward `target` every frame for a smooth
    // crossfade when the toggle changes
    const target = { ...MODE_PARAMS[mode], bg: pageBg() }
    const cur = { ...target, bg: [...target.bg] as [number, number, number] }

    const applyModeUniforms = () => {
      gl.uniform3f(U.bg, cur.bg[0], cur.bg[1], cur.bg[2])
      gl.uniform1f(U.contrast, cur.contrast)
      gl.uniform1f(U.lift, cur.lift * blended.lift)
      gl.uniform1f(U.color, cur.color * blended.color)
      gl.uniform1f(U.dark, cur.dark)
    }
    applyModeUniforms()

    let w = 0
    let h = 0
    const resize = () => {
      const cw = canvas.clientWidth
      const ch = canvas.clientHeight
      if (!cw || !ch) return
      w = Math.round(cw * dpr)
      h = Math.round(ch * dpr)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, w, h)
      gl.uniform2f(U.res, w, h)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    // Smoothed cursor state (buffer px, top-left origin)
    let mx = -1e5
    let my = -1e5
    let tx = -1e5
    let ty = -1e5
    let strength = 0
    let targetStrength = 0
    let hasPointer = false

    const onMove = (e: PointerEvent) => {
      // While the pointer is inside the tuning card, park the weave's focus
      // at a fixed showcase point (7.2/10 from the left, 3.3/5 up from the
      // bottom) so the effect stays visible while sliders are being dragged
      if ((e.target as Element | null)?.closest?.('#weave-tuning-card')) {
        tx = w * 0.72
        ty = h * 0.34
        targetStrength = 1
        if (!hasPointer) {
          hasPointer = true
          mx = tx
          my = ty
        }
        return
      }
      const rect = canvas.getBoundingClientRect()
      tx = (e.clientX - rect.left) * dpr
      ty = (e.clientY - rect.top) * dpr
      const inside =
        e.clientY > rect.top - 80 &&
        e.clientY < rect.bottom + 80 &&
        e.clientX > rect.left - 80 &&
        e.clientX < rect.right + 80
      targetStrength = inside ? 1 : 0
      if (!hasPointer) {
        hasPointer = true
        mx = tx
        my = ty
      }
    }
    const onLeave = () => {
      targetStrength = 0
    }

    if (!reduced && !coarse) {
      window.addEventListener('pointermove', onMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', onLeave)
    }

    const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3)

    retargetRef.current = (m) => {
      const p = MODE_PARAMS[m]
      target.contrast = p.contrast
      target.lift = p.lift
      target.color = p.color
      target.dark = p.dark
      target.bg = pageBg() // caller flips the html class before rendering
      if (reduced) {
        cur.contrast = p.contrast
        cur.lift = p.lift
        cur.color = p.color
        cur.dark = p.dark
        cur.bg = [...target.bg]
        applyTuning(blendTuning(cur.dark))
        applyModeUniforms()
        draw()
      }
    }

    let raf = 0
    let last = performance.now()
    const start = last

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      const t = (now - start) / 1000

      if (coarse && !reduced) {
        // No hover on touch devices — drift the focal point instead
        tx = w * (0.5 + 0.36 * Math.sin(t * 0.23))
        ty = h * (0.45 + 0.32 * Math.sin(t * 0.17 + 1.7))
        targetStrength = 0.55
        if (!hasPointer) {
          hasPointer = true
          mx = tx
          my = ty
        }
      }

      const kp = 1 - Math.exp(-dt * 8)
      const ks = 1 - Math.exp(-dt * 4)
      const km = 1 - Math.exp(-dt * 6)
      mx += (tx - mx) * kp
      my += (ty - my) * kp
      strength += (targetStrength - strength) * ks
      cur.contrast += (target.contrast - cur.contrast) * km
      cur.lift += (target.lift - cur.lift) * km
      cur.color += (target.color - cur.color) * km
      cur.dark += (target.dark - cur.dark) * km
      for (let i = 0; i < 3; i++) cur.bg[i] += (target.bg[i] - cur.bg[i]) * km

      applyTuning(blendTuning(cur.dark))
      applyModeUniforms()
      gl.uniform1f(U.time, t)
      gl.uniform2f(U.mouse, mx, my)
      gl.uniform1f(U.strength, strength)
      draw()

      raf = requestAnimationFrame(frame)
    }

    // First frame, then fade the canvas in over the CSS dot-grid
    gl.uniform1f(U.time, 0)
    gl.uniform2f(U.mouse, mx, my)
    gl.uniform1f(U.strength, 0)
    draw()
    canvas.style.opacity = '1'

    if (!reduced) raf = requestAnimationFrame(frame)

    const onVisibility = () => {
      if (reduced) return
      if (document.hidden) {
        cancelAnimationFrame(raf)
      } else {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      retargetRef.current = null
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- init once; mode changes flow through retargetRef
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700"
    />
  )
}
