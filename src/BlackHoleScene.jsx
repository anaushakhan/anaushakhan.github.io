import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { useReducedMotion } from 'framer-motion';
import katex from 'katex';
import 'katex/dist/katex.min.css';

const METRIC_TEX = String.raw`ds^2 = -\left(1-\frac{r_s}{r}\right)c^2\,dt^2 + \left(1-\frac{r_s}{r}\right)^{-1}dr^2 + r^2\left(d\theta^2 + \sin^2\theta\,d\varphi^2\right)`;
const METRIC_HTML = katex.renderToString(METRIC_TEX, { throwOnError: false });

/* Schwarzschild photon paths in geometric units (M = 1, r_s = 2,
   photon sphere r = 3, critical impact parameter b_c = 3*sqrt(3)).
   Null geodesics integrated from (du/dphi)^2 = 1/b^2 - u^2 + r_s u^3. */

const RS = 2;
const BC = 3 * Math.sqrt(3);
const R_MAX = 60;
const SURFACE_R = 115;
const FUNNEL_DEPTH = 3.8;
const FUNNEL_WIDTH = 2.8;
const CENTRE_Y = -FUNNEL_DEPTH + RS;

const clampN = (x, a, b) => Math.min(b, Math.max(a, x));
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smoothStepVal = (x, a, b) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* RK4 step writing into a caller-owned scratch array (no per-step allocation);
   arithmetic order is identical to the previous allocating version. */
function rk4(u, v, h, out) {
  const k1u = v;
  const k1v = 1.5 * RS * u * u - u;
  const k2u = v + (h / 2) * k1v;
  const u2 = u + (h / 2) * k1u;
  const k2v = 1.5 * RS * u2 * u2 - u2;
  const k3u = v + (h / 2) * k2v;
  const u3 = u + (h / 2) * k2u;
  const k3v = 1.5 * RS * u3 * u3 - u3;
  const k4u = v + h * k3v;
  const u4 = u + h * k3u;
  const k4v = 1.5 * RS * u4 * u4 - u4;
  out[0] = u + (h / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
  out[1] = v + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  return out;
}

function scatteredPolar(b) {
  const target = 1 / (b * b);
  let lo = 1e-9;
  let hi = 1 / 3;
  for (let i = 0; i < 80; i += 1) {
    const mid = (lo + hi) / 2;
    if (mid * mid - RS * mid ** 3 < target) lo = mid;
    else hi = mid;
  }
  let u = (lo + hi) / 2;
  let v = 0;
  let phi = 0;
  const half = [[1 / u, 0]];
  const state = new Float64Array(2);
  for (let i = 0; i < 20000; i += 1) {
    rk4(u, v, 0.004, state);
    u = state[0];
    v = state[1];
    phi += 0.004;
    if (!Number.isFinite(u) || u <= 0) break;
    half.push([1 / u, phi]);
    if (1 / u > R_MAX || phi > 4 * Math.PI) break;
  }
  const incoming = half.slice().reverse().map(([r, p]) => [r, -p]);
  return [...incoming, ...half.slice(1)];
}

function capturedPolar(b) {
  const us = 1 / 3;
  const vs = Math.sqrt(Math.max(0, 1 / (b * b) - us * us + RS * us ** 3));
  const integrate = (h, stop) => {
    let u = us;
    let v = vs;
    let phi = 0;
    const pts = [[1 / u, 0]];
    const state = new Float64Array(2);
    for (let i = 0; i < 40000; i += 1) {
      rk4(u, v, h, state);
      u = state[0];
      v = state[1];
      phi += h;
      if (!Number.isFinite(u) || u <= 0) break;
      pts.push([1 / u, phi]);
      if (stop(u)) break;
    }
    return pts;
  };
  const inward = integrate(0.004, (u) => u >= 0.53);
  const outward = integrate(-0.004, (u) => 1 / u > R_MAX);
  const incoming = outward.slice().reverse();
  return { polar: [...incoming, ...inward.slice(1)], captured: true };
}

function criticalPolar() {
  const integrateFromSphere = (b, sign, h, stop) => {
    const us = 1 / 3;
    const vs = sign * Math.sqrt(Math.max(0, 1 / (b * b) - us * us + RS * us ** 3));
    let u = us;
    let v = vs;
    let phi = 0;
    const pts = [[1 / u, 0]];
    const state = new Float64Array(2);
    for (let i = 0; i < 40000; i += 1) {
      rk4(u, v, h, state);
      u = state[0];
      v = state[1];
      phi += h;
      if (!Number.isFinite(u) || u <= 0) break;
      pts.push([1 / u, phi]);
      if (stop(u)) break;
    }
    return pts;
  };
  const incoming = integrateFromSphere(BC * 0.995, 1, -0.004, (u) => 1 / u > R_MAX)
    .slice()
    .reverse();
  const circle = [];
  for (let a = 0.03; a <= 3 * 2 * Math.PI; a += 0.03) circle.push([3, a]);
  const outgoing = integrateFromSphere(BC * 1.005, -1, 0.004, (u) => 1 / u > R_MAX)
    .map(([r, p]) => [r, p + 3 * 2 * Math.PI]);
  return { polar: [...incoming, ...circle, ...outgoing.slice(1)], captured: false };
}

function featuredPolar(ratio) {
  if (Math.abs(ratio - 1) < 0.005) return criticalPolar();
  if (ratio < 1) return capturedPolar(BC * ratio);
  return { polar: scatteredPolar(BC * ratio), captured: false };
}

function fateFromPolar(polar, captured) {
  if (captured) return { captured: true, deflection: null };
  const pts = polar.map(([r, phi]) => [r * Math.cos(phi), r * Math.sin(phi)]);
  const dirIn = [pts[3][0] - pts[0][0], pts[3][1] - pts[0][1]];
  const last = pts.length - 1;
  const dirOut = [pts[last][0] - pts[last - 3][0], pts[last][1] - pts[last - 3][1]];
  const dot = (dirIn[0] * dirOut[0] + dirIn[1] * dirOut[1])
    / (Math.hypot(...dirIn) * Math.hypot(...dirOut));
  return {
    captured: false,
    deflection: (Math.acos(Math.min(1, Math.max(-1, dot))) * 180) / Math.PI,
  };
}

/* Per-impact-parameter cache: the slider has 61 discrete values, and each
   geodesic integration + fate + spaced curve is computed only on first use.
   This eliminates the duplicate integration (fate text + geometry) that ran
   on every slider tick. */
const featuredCache = new Map();
function getFeaturedData(ratio) {
  const key = ratio.toFixed(2);
  let entry = featuredCache.get(key);
  if (!entry) {
    const { polar, captured } = featuredPolar(ratio);
    entry = { polar, captured, fate: fateFromPolar(polar, captured), spaced: null };
    if (featuredCache.size >= 80) featuredCache.delete(featuredCache.keys().next().value);
    featuredCache.set(key, entry);
  }
  return entry;
}
function getSpaced(ratio) {
  const entry = getFeaturedData(ratio);
  if (!entry.spaced) entry.spaced = spacedCurve(polarToScene(entry.polar));
  return entry.spaced;
}

const surfaceY = (r) => -FUNNEL_DEPTH * Math.exp(-Math.max(0, r - RS) / FUNNEL_WIDTH);

function polarToScene(polar) {
  const pts = polar.map(([r, phi]) => [r * Math.cos(phi), r * Math.sin(phi)]);
  const startAngle = Math.atan2(pts[0][1], pts[0][0]);
  const delta = Math.PI - startAngle;
  const c = Math.cos(delta);
  const s = Math.sin(delta);
  return pts.map(([x, y], i) => {
    const r = polar[i][0];
    const rx = x * c - y * s;
    const rz = x * s + y * c;
    return new THREE.Vector3(rx, surfaceY(r), rz);
  });
}

function spacedCurve(planePoints) {
  const curve = new THREE.CatmullRomCurve3(planePoints);
  return curve.getSpacedPoints(720);
}

function arcLengths(points) {
  const cum = [0];
  for (let i = 1; i < points.length; i += 1) {
    cum.push(cum[i - 1] + points[i].distanceTo(points[i - 1]));
  }
  return cum;
}

/* Full-screen Schwarzschild ray-marcher:
   Integrates d^2 x / d lambda^2 = -(3/2) r_s |x x v|^2 / r^5 * x
   to render the shadow and lensed stars. */
const LENSING_VERTEX = `
  varying vec2 vNdc;
  void main() {
    vNdc = position.xy;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

const LENSING_FRAGMENT = `
  precision highp float;

  varying vec2 vNdc;

  uniform vec3 uCamPos;
  uniform vec3 uCamRight;
  uniform vec3 uCamUp;
  uniform vec3 uCamForward;
  uniform vec3 uBhCenter;
  uniform float uTanHalfFov;
  uniform float uAspect;
  uniform float uTime;
  uniform float uGlow;

  const float RS = 2.0;
  const float R_PHOTON = 3.0;

  float hash31(vec3 p) {
    p = fract(p * vec3(443.8975, 397.2973, 491.1871));
    p += dot(p, p.yxz + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  vec3 hash33(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm2(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i += 1) {
      val += amp * noise2(p);
      p = p * 2.07 + vec2(13.1, 7.7);
      amp *= 0.5;
    }
    return val;
  }

  float starLayer(vec3 dir, float scale, float threshold, float sizeScale) {
    vec3 p = dir * scale;
    vec3 cell = floor(p);
    vec3 fracP = fract(p) - 0.5;
    float rnd = hash31(cell);
    if (rnd < threshold) return 0.0;
    vec3 jitter = (hash33(cell) - 0.5) * 0.55;
    float dist = length(fracP - jitter);
    float radius = mix(0.05, 0.14, fract(rnd * 37.0)) * sizeScale;
    float core = exp(-dist * dist / max(1e-4, radius * radius));
    return core * smoothstep(threshold, 1.0, rnd);
  }

  vec3 sampleBackground(vec3 dir, float lensingMag) {
    vec3 baseSky = vec3(0.001, 0.003, 0.008);

    float s1 = starLayer(dir, 95.0, 0.968, 1.0);
    float s2 = starLayer(dir, 165.0, 0.978, 0.85);
    float s3 = starLayer(dir, 52.0, 0.985, 1.25);

    vec3 starWarm = vec3(1.0, 0.86, 0.66);
    vec3 starCool = vec3(0.76, 0.90, 1.0);
    float tintPick = hash31(floor(dir * 95.0));
    vec3 stars = (s1 * mix(starCool, starWarm, tintPick) + s2 * starCool * 0.7 + s3 * starWarm * 1.15);
    return baseSky + stars * lensingMag;
  }

  void main() {
    vec3 rayDir = normalize(
      uCamForward
      + vNdc.x * uAspect * uTanHalfFov * uCamRight
      + vNdc.y * uTanHalfFov * uCamUp
    );

    vec3 pos = uCamPos - uBhCenter;
    vec3 vel = rayDir;
    vec3 angMom = cross(pos, vel);
    float l2 = dot(angMom, angMom);

    float minR = length(pos);
    bool captured = false;

    for (int i = 0; i < 136; i += 1) {
      float r2 = dot(pos, pos);
      float r = sqrt(r2);
      minR = min(minR, r);

      if (r <= RS * 1.02) {
        captured = true;
        break;
      }
      if (r > 56.0 && dot(pos, vel) > 0.0) {
        break;
      }

      float dt = clamp(r * 0.085, 0.055, 1.45);
      float r5 = r2 * r2 * r;
      vec3 acc0 = -1.5 * RS * l2 * pos / max(r5, 1e-5);

      vec3 midPos = pos + vel * (0.5 * dt);
      float mr2 = dot(midPos, midPos);
      float mr5 = mr2 * mr2 * sqrt(mr2);
      vec3 accMid = -1.5 * RS * l2 * midPos / max(mr5, 1e-5);

      vec3 nextPos = pos + vel * dt + 0.5 * acc0 * dt * dt;
      vec3 nextVel = vel + accMid * dt;

      pos = nextPos;
      vel = nextVel;
    }

    vec3 outDir = normalize(vel);
    float lensingMag = 1.0 + 1.65 * exp(-max(0.0, minR - R_PHOTON) * 0.42);
    vec3 skyCol = captured ? vec3(0.002, 0.005, 0.012) : sampleBackground(outDir, lensingMag);

    vec3 finalCol = skyCol;

    /* Deep pitch-black shadow core for captured rays */
    if (captured) {
      finalCol = vec3(0.001, 0.003, 0.008);
    }

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

/* Spacetime fabric vertex shader: combines Schwarzschild funnel throat
   with smooth, localized cursor-mass gravitational well + radial pinch. */
const FABRIC_VERTEX = `
  uniform float uRs;
  uniform float uFunnelDepth;
  uniform float uFunnelWidth;
  uniform vec2 uMouseXZ;
  uniform float uMouseMass;
  uniform float uMouseStrength;

  varying float vRadius;
  varying float vMouseWell;

  void main() {
    vec2 xz = position.xz;
    float r = length(xz);
    float yBh = -uFunnelDepth * exp(-max(0.0, r - uRs) / uFunnelWidth);

    vec2 delta = xz - uMouseXZ;
    float d2 = dot(delta, delta);
    float eps = 2.2;
    float wellRadius = 7.8;
    float horizonGuard = smoothstep(uRs * 1.8, uRs * 3.8, length(uMouseXZ))
      * smoothstep(uRs * 1.5, uRs * 3.2, r);
    float envelope = exp(-d2 / (wellRadius * wellRadius)) * uMouseStrength * horizonGuard;
    float yMouse = -uMouseMass * (eps / sqrt(d2 + eps * eps)) * envelope;

    /* Subtle tangential/radial space contraction toward the cursor mass */
    vec2 pinchedXZ = xz - delta * (0.145 * envelope);

    vRadius = r;
    vMouseWell = clamp(-yMouse / max(0.001, uMouseMass), 0.0, 1.0);

    vec3 displaced = vec3(pinchedXZ.x, yBh + yMouse, pinchedXZ.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

/* Photon tubes use the same fabric deformation field as the grid (cursor
   well + pinch), preserving each vertex's height above the funnel surface,
   so rays ride the deformed mesh and bend toward the cursor mass ahead. */
const PHOTON_VERTEX = `
  uniform float uRs;
  uniform float uFunnelDepth;
  uniform float uFunnelWidth;
  uniform vec2 uMouseXZ;
  uniform float uMouseMass;
  uniform float uMouseStrength;

  attribute float aEdge;

  varying float vRadius;
  varying float vMouseWell;
  varying float vEdge;

  void main() {
    vec2 xz = position.xz;
    float r = length(xz);

    vec2 delta = xz - uMouseXZ;
    float d2 = dot(delta, delta);
    float eps = 2.2;
    float wellRadius = 7.8;
    float horizonGuard = smoothstep(uRs * 1.8, uRs * 3.8, length(uMouseXZ))
      * smoothstep(uRs * 1.5, uRs * 3.2, r);
    float envelope = exp(-d2 / (wellRadius * wellRadius)) * uMouseStrength * horizonGuard;
    float yMouse = -uMouseMass * (eps / sqrt(d2 + eps * eps)) * envelope;

    /* Subtle tangential/radial space contraction toward the cursor mass */
    vec2 pinchedXZ = xz - delta * (0.145 * envelope);

    vRadius = r;
    vMouseWell = clamp(-yMouse / max(0.001, uMouseMass), 0.0, 1.0);
    vEdge = aEdge;

    vec3 displaced = vec3(pinchedXZ.x, position.y + yMouse, pinchedXZ.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

/* Head disc vertices are deformed in JS (deformPoint), so its vertex shader
   is the identity transform; varyings match PHOTON_FRAGMENT declarations. */
const HEAD_VERTEX = `
  attribute float aEdge;
  varying float vRadius;
  varying float vMouseWell;
  varying float vEdge;
  void main() {
    vRadius = 0.0;
    vMouseWell = 0.0;
    vEdge = aEdge;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PHOTON_FRAGMENT = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vRadius;
  varying float vMouseWell;
  varying float vEdge;

  void main() {
    float edgeFade = 1.0 - smoothstep(0.45, 1.0, abs(vEdge));
    float alpha = uOpacity * (0.18 + 0.82 * edgeFade);
    vec3 col = uColor * (0.75 + 0.45 * edgeFade);
    gl_FragColor = vec4(col, alpha);
  }
`;

const FABRIC_GRID_FRAGMENT = `
  uniform float uGlow;
  varying float vRadius;
  varying float vMouseWell;

  void main() {
    float innerFade = smoothstep(5.1, 7.8, vRadius);
    float outerFade = 1.0 - smoothstep(32.0, 92.0, vRadius);
    float radialIntensity = 0.20 + 0.36 * exp(-vRadius / 19.0);
    vec3 baseLine = vec3(0.54, 0.71, 0.87);
    vec3 massTint = vec3(0.88, 0.72, 0.46);
    vec3 col = mix(baseLine, massTint, vMouseWell * 0.75) * (radialIntensity + 0.48 * vMouseWell + 0.06 * uGlow);
    float alpha = (0.26 + 0.44 * vMouseWell) * innerFade * outerFade;
    gl_FragColor = vec4(col, alpha);
  }
`;

export default function BlackHoleScene() {
  const mountRef = useRef(null);
  const metricRef = useRef(null);
  const rebuildRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [bRatio, setBRatio] = useState(0.92);
  const fate = useMemo(() => getFeaturedData(bRatio).fate, [bRatio]);
  const rebuildRafRef = useRef(0);
  const pendingRatioRef = useRef(null);
  const builtRatioRef = useRef(0.92);
  const isCritical = Math.abs(bRatio - 1) <= 0.005;
  const fateText = isCritical
    ? 'Critical impact parameter — the photon-sphere orbit is unstable: any slight perturbation makes it fall in or escape'
    : fate.captured
      ? 'Captured — the photon falls through the event horizon'
      : `Scattered — deflected by about ${Math.round(fate.deflection)}° and escapes to infinity`;

  /* Slider state (readout/fate text) updates instantly; the expensive
     geometry rebuild is coalesced to at most once per animation frame and
     skipped when the requested ratio is already built. */
  const handleBChange = (event) => {
    const value = parseFloat(event.target.value);
    setBRatio(value);
    pendingRatioRef.current = value;
    if (rebuildRafRef.current) return;
    rebuildRafRef.current = requestAnimationFrame(() => {
      rebuildRafRef.current = 0;
      const ratio = pendingRatioRef.current;
      if (ratio !== null && ratio !== builtRatioRef.current && rebuildRef.current) {
        builtRatioRef.current = ratio;
        rebuildRef.current(ratio);
      }
    });
  };

  useEffect(() => () => {
    if (rebuildRafRef.current) cancelAnimationFrame(rebuildRafRef.current);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 800);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.36, 0.55, 0.58);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    /* --- 1. Full-screen ray-marched relativistic black hole & lensed stars --- */
    const lensingUniforms = {
      uCamPos: { value: new THREE.Vector3() },
      uCamRight: { value: new THREE.Vector3(1, 0, 0) },
      uCamUp: { value: new THREE.Vector3(0, 1, 0) },
      uCamForward: { value: new THREE.Vector3(0, 0, -1) },
      uBhCenter: { value: new THREE.Vector3(0, CENTRE_Y, 0) },
      uTanHalfFov: { value: Math.tan(THREE.MathUtils.degToRad(17.5)) },
      uAspect: { value: 1 },
      uTime: { value: 0 },
      uGlow: { value: 0.5 },
    };
    const lensingQuad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: LENSING_VERTEX,
        fragmentShader: LENSING_FRAGMENT,
        uniforms: lensingUniforms,
        depthTest: false,
        depthWrite: false,
      }),
    );
    lensingQuad.frustumCulled = false;
    lensingQuad.renderOrder = -10;
    scene.add(lensingQuad);

    /* --- 2. Translucent 3D spacetime fabric & coordinate grid (with cursor mass) --- */
    const fabricUniforms = {
      uRs: { value: RS },
      uFunnelDepth: { value: FUNNEL_DEPTH },
      uFunnelWidth: { value: FUNNEL_WIDTH },
      uMouseXZ: { value: new THREE.Vector2(14, 14) },
      uMouseMass: { value: 2.25 },
      uMouseStrength: { value: 0 },
      uGlow: { value: 0.5 },
    };

    const ringRadii = [];
    {
      let r = RS;
      while (r < SURFACE_R) {
        const slope = (FUNNEL_DEPTH / FUNNEL_WIDTH) * Math.exp(-(r - RS) / FUNNEL_WIDTH);
        r += 1.3 / Math.sqrt(1 + slope * slope);
        ringRadii.push(Math.min(r, SURFACE_R));
      }
    }

    {
      const pos = [];
      const pushSeg = (x1, z1, x2, z2) => {
        pos.push(x1, 0, z1, x2, 0, z2);
      };
      const ringSegs = 128;
      ringRadii.forEach((r) => {
        if (r > SURFACE_R) return;
        let px = r;
        let pz = 0;
        for (let k = 1; k <= ringSegs; k += 1) {
          const phi = (k / ringSegs) * Math.PI * 2;
          const nx = r * Math.cos(phi);
          const nz = r * Math.sin(phi);
          pushSeg(px, pz, nx, nz);
          px = nx;
          pz = nz;
        }
      });
      for (let k = 0; k < 28; k += 1) {
        const phi = (k / 28) * Math.PI * 2;
        const c = Math.cos(phi);
        const s = Math.sin(phi);
        let prevR = RS;
        for (let r = RS + 0.8; r <= SURFACE_R; r += 1.4) {
          pushSeg(prevR * c, prevR * s, r * c, r * s);
          prevR = r;
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const lines = new THREE.LineSegments(
        geo,
        new THREE.ShaderMaterial({
          vertexShader: FABRIC_VERTEX,
          fragmentShader: FABRIC_GRID_FRAGMENT,
          uniforms: fabricUniforms,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      lines.renderOrder = 1;
      scene.add(lines);
    }

    /* --- 3. Depth occlusion sphere at event horizon so far-side rays hide behind it --- */
    const occluder = new THREE.Mesh(
      new THREE.SphereGeometry(RS * 0.98, 48, 32),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true }),
    );
    occluder.position.y = CENTRE_Y;
    occluder.renderOrder = 2;
    scene.add(occluder);

    /* --- 4. Photon rays (RK4 Schwarzschild null geodesics) ---
       Rendered as flat ribbons lying flush on the deformed fabric surface
       (per-vertex surfaceY + shader well), with a wider dark contact ribbon
       beneath to ground the trail, and a surface-aligned disc head. */
    const photonUniforms = (color) => ({
      uRs: fabricUniforms.uRs,
      uFunnelDepth: fabricUniforms.uFunnelDepth,
      uFunnelWidth: fabricUniforms.uFunnelWidth,
      uMouseXZ: fabricUniforms.uMouseXZ,
      uMouseMass: fabricUniforms.uMouseMass,
      uMouseStrength: fabricUniforms.uMouseStrength,
      uColor: { value: color },
      uOpacity: { value: 0 },
    });
    const makeRibbon = (points, halfWidth, yOffset) => {
      const n = points.length;
      const positions = new Float32Array(n * 2 * 3);
      const edges = new Float32Array(n * 2);
      const indices = [];
      for (let i = 0; i < n; i += 1) {
        const p = points[i];
        const pPrev = points[Math.max(0, i - 1)];
        const pNext = points[Math.min(n - 1, i + 1)];
        let tx = pNext.x - pPrev.x;
        let tz = pNext.z - pPrev.z;
        const tl = Math.hypot(tx, tz) || 1;
        tx /= tl;
        tz /= tl;
        const t = i / (n - 1);
        const taper = Math.max(0.12, smoothStepVal(t, 0, 0.05) * (1 - smoothStepVal(t, 0.95, 1)));
        const hw = halfWidth * taper;
        const px = -tz;
        const pz = tx;
        const lx = p.x + px * hw;
        const lz = p.z + pz * hw;
        const rx = p.x - px * hw;
        const rz = p.z - pz * hw;
        positions.set([lx, surfaceY(Math.hypot(lx, lz)) + yOffset, lz], i * 6);
        positions.set([rx, surfaceY(Math.hypot(rx, rz)) + yOffset, rz], i * 6 + 3);
        edges[i * 2] = -1;
        edges[i * 2 + 1] = 1;
        if (i < n - 1) {
          const a = i * 2;
          indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('aEdge', new THREE.BufferAttribute(edges, 1));
      geo.setIndex(indices);
      return geo;
    };
    const makeRay = (points) => {
      const curve = new THREE.CatmullRomCurve3(points);
      const geo = makeRibbon(points, 0.085, 0);
      const underGeo = makeRibbon(points, 0.19, -0.03);
      const mat = new THREE.ShaderMaterial({
        vertexShader: PHOTON_VERTEX,
        fragmentShader: PHOTON_FRAGMENT,
        uniforms: photonUniforms(new THREE.Color(0xffc766)),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const underMat = new THREE.ShaderMaterial({
        vertexShader: PHOTON_VERTEX,
        fragmentShader: PHOTON_FRAGMENT,
        uniforms: photonUniforms(new THREE.Color(0x05080f)),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 0;
      mesh.frustumCulled = false;
      scene.add(mesh);
      const underMesh = new THREE.Mesh(underGeo, underMat);
      underMesh.renderOrder = -1;
      underMesh.frustumCulled = false;
      scene.add(underMesh);
      const headGeo = new THREE.CircleGeometry(0.16, 20);
      headGeo.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(headGeo.attributes.position.count), 1));
      const headMat = new THREE.ShaderMaterial({
        vertexShader: HEAD_VERTEX,
        fragmentShader: PHOTON_FRAGMENT,
        uniforms: photonUniforms(new THREE.Color(2.0, 1.45, 0.75)),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const headMesh = new THREE.Mesh(headGeo, headMat);
      headMesh.renderOrder = 2;
      headMesh.frustumCulled = false;
      scene.add(headMesh);
      const headLocal = headGeo.attributes.position.array.slice();
      return {
        curve,
        geo,
        underGeo,
        mat,
        underMat,
        headGeo,
        headMat,
        mesh,
        underMesh,
        headMesh,
        headLocal,
        totalLen: curve.getLength(),
        indexPerSeg: 6,
        tubular: points.length - 1,
      };
    };

    const planeR = (p) => Math.hypot(p.x, p.z);
    const spacedA = spacedCurve(polarToScene(scatteredPolar(BC * 1.35)));
    const rayA = makeRay(spacedA);
    const cumA = arcLengths(spacedA);
    const aEntryIdx = spacedA.findIndex((p) => planeR(p) <= 34);
    let aExitIdx = spacedA.length - 1;
    while (aExitIdx > aEntryIdx && planeR(spacedA[aExitIdx]) > 34) aExitIdx -= 1;
    rayA.entryDist = cumA[Math.max(0, aEntryIdx)];
    rayA.exitDist = cumA[aExitIdx];
    rayA.timedLen = Math.max(1, rayA.exitDist - rayA.entryDist);

    const buildFeatured = (ratio) => {
      const { captured } = getFeaturedData(ratio);
      const spaced = getSpaced(ratio);
      const ray = makeRay(spaced);
      const cum = arcLengths(spaced);
      const entryIdx = spaced.findIndex((p) => planeR(p) <= 34);
      ray.entryDist = cum[Math.max(0, entryIdx)];
      let sphereIdx = spaced.findIndex((p) => planeR(p) <= 3.02);
      if (sphereIdx < 0) {
        sphereIdx = 0;
        let best = Infinity;
        spaced.forEach((p, i) => {
          const rr = planeR(p);
          if (rr < best) {
            best = rr;
            sphereIdx = i;
          }
        });
      }
      const sDist = cum[sphereIdx];
      const fTiming = {
        start: 0.3,
        incoming: clampN((sDist - ray.entryDist) / 7, 1.6, 4.0),
        linger: clampN((ray.totalLen - sDist) / 9, 1.2, 7.0),
        captured,
      };
      return { ray, sphereDist: sDist, timing: fTiming };
    };

    let featured = buildFeatured(0.92);
    let rayB = featured.ray;
    let sphereDist = featured.sphereDist;
    let timing = featured.timing;
    const rayATiming = { start: 0.3, dur: clampN(rayA.timedLen / 7.5, 3.5, 9) };
    let loopDur = Math.max(9.5, timing.start + timing.incoming + timing.linger + 2.0);

    /* Warm the per-ratio cache during idle time (one slider value per idle
       callback, nearest to the current ratio first) so later slider drags
       never pay the geodesic integration cost synchronously. */
    let warmCancelled = false;
    const warmValues = Array.from({ length: 61 }, (_, i) => 0.7 + i * 0.01)
      .sort((a, b) => Math.abs(a - 0.92) - Math.abs(b - 0.92));
    let warmIdx = 0;
    const warmStep = () => {
      if (warmCancelled || warmIdx >= warmValues.length) return;
      const v = warmValues[warmIdx];
      warmIdx += 1;
      getFeaturedData(v);
      getSpaced(v);
      if (warmIdx < warmValues.length) {
        if ('requestIdleCallback' in window) window.requestIdleCallback(warmStep, { timeout: 4000 });
        else window.setTimeout(warmStep, 50);
      }
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(warmStep, { timeout: 4000 });
    else window.setTimeout(warmStep, 50);

    rebuildRef.current = (ratio) => {
      const old = rayB;
      featured = buildFeatured(ratio);
      rayB = featured.ray;
      sphereDist = featured.sphereDist;
      timing = featured.timing;
      loopDur = Math.max(9.5, timing.start + timing.incoming + timing.linger + 2.0);
      scene.remove(old.mesh, old.underMesh, old.headMesh);
      old.geo.dispose();
      old.underGeo.dispose();
      old.headGeo.dispose();
      old.mat.dispose();
      old.underMat.dispose();
      old.headMat.dispose();
      startTime = performance.now();
      lastNow = startTime;
      if (reduceMotion) draw(timing.start + timing.incoming + timing.linger / 2, 0.016);
    };

    /* JS replica of the PHOTON_VERTEX deformation, for sprite heads.
       All scratch vectors are reused every frame (zero allocation). */
    const tmpDeform = new THREE.Vector3();
    const tmpHead = new THREE.Vector3();
    const tmpTan = new THREE.Vector3();
    const tmpProject = new THREE.Vector3();
    const deformPoint = (p, out) => {
      const mx = fabricUniforms.uMouseXZ.value.x;
      const mz = fabricUniforms.uMouseXZ.value.y;
      const mass = fabricUniforms.uMouseMass.value;
      const strength = fabricUniforms.uMouseStrength.value;
      const r = Math.hypot(p.x, p.z);
      const dx = p.x - mx;
      const dz = p.z - mz;
      const d2 = dx * dx + dz * dz;
      const eps = 2.2;
      const horizonGuard = smoothStepVal(Math.hypot(mx, mz), RS * 1.8, RS * 3.8)
        * smoothStepVal(r, RS * 1.5, RS * 3.2);
      const envelope = Math.exp(-d2 / (7.8 * 7.8)) * strength * horizonGuard;
      const yMouse = -mass * (eps / Math.sqrt(d2 + eps * eps)) * envelope;
      const pinch = 0.145 * envelope;
      out.set(p.x - dx * pinch, p.y + yMouse, p.z - dz * pinch);
      return out;
    };

    const setRayProgress = (ray, dist, opacity) => {
      const u = clamp01(dist / ray.totalLen);
      const segs = Math.floor(u * ray.tubular);
      ray.geo.setDrawRange(0, segs * ray.indexPerSeg);
      ray.underGeo.setDrawRange(0, segs * ray.indexPerSeg);
      const headPos = ray.curve.getPointAt(u, tmpHead);
      const projected = tmpProject.copy(headPos).project(camera);
      const edge = Math.max(Math.abs(projected.x), Math.abs(projected.y));
      const edgeFade = projected.z > 1 ? 0 : 1 - smoothStepVal(edge, 1.0, 1.12);
      const finalOpacity = opacity * edgeFade;
      ray.mat.uniforms.uOpacity.value = finalOpacity;
      ray.underMat.uniforms.uOpacity.value = finalOpacity * 0.55;
      ray.headMat.uniforms.uOpacity.value = finalOpacity * 0.9;
      if (finalOpacity > 0.01) {
        /* Surface-aligned head disc: lay the circle's local XY offsets along
           the curve tangent/perpendicular in the XZ plane, seat each vertex
           on the funnel surface, then apply the shared deform field. */
        const tan = ray.curve.getTangentAt(u, tmpTan);
        let tx = tan.x;
        let tz = tan.z;
        const tl = Math.hypot(tx, tz) || 1;
        tx /= tl;
        tz /= tl;
        const px = -tz;
        const pz = tx;
        const posAttr = ray.headGeo.attributes.position;
        const arr = posAttr.array;
        const loc = ray.headLocal;
        const tmpV = tmpDeform;
        for (let i = 0; i < posAttr.count; i += 1) {
          const lx = loc[i * 3];
          const ly = loc[i * 3 + 1];
          const wx = headPos.x + tx * lx + px * ly;
          const wz = headPos.z + tz * lx + pz * ly;
          tmpV.set(wx, surfaceY(Math.hypot(wx, wz)), wz);
          deformPoint(tmpV, tmpV);
          arr[i * 3] = tmpV.x;
          arr[i * 3 + 1] = tmpV.y;
          arr[i * 3 + 2] = tmpV.z;
        }
        posAttr.needsUpdate = true;
      }
    };

    /* --- 7. Pointer interaction: cursor acts as a subtle test mass on space fabric --- */
    const heroHost = mount.closest('.hero') || mount;
    const pointerNdc = new THREE.Vector2(0, 0);
    const targetMouseNdc = new THREE.Vector2(0, 0);
    const currentMouseNdc = new THREE.Vector2(0, 0);
    const targetMouseXZ = new THREE.Vector2(14, 14);
    const currentMouseXZ = new THREE.Vector2(14, 14);
    let targetMouseStrength = 0;
    let currentMouseStrength = 0;
    const raycaster = new THREE.Raycaster();
    const fabricPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const planeHit = new THREE.Vector3();

    /* Cached mount rect: refreshed on resize and whenever scroll changes,
       avoiding a layout read on every pointermove event. */
    let rectCache = null;
    let rectScrollY = -1;
    const onPointerMove = (e) => {
      if (reduceMotion || e.pointerType === 'touch') return;
      const sy = window.scrollY;
      if (!rectCache || sy !== rectScrollY) {
        rectCache = mount.getBoundingClientRect();
        rectScrollY = sy;
      }
      const rect = rectCache;
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointerNdc.set(clampN(nx, -1, 1), clampN(ny, -1, 1));
      targetMouseNdc.copy(pointerNdc);
      targetMouseStrength = 1;
    };

    const onPointerLeave = () => {
      targetMouseStrength = 0;
      targetMouseNdc.set(0, 0);
    };

    heroHost.addEventListener('pointermove', onPointerMove, { passive: true });
    heroHost.addEventListener('pointerleave', onPointerLeave, { passive: true });

    let camDist = 36;
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h);
      composer.setSize(w, h);
      rectCache = mount.getBoundingClientRect();
      rectScrollY = window.scrollY;
      camera.aspect = w / h;
      camDist = camera.aspect >= 1.25 ? 36 : camera.aspect >= 0.85 ? 42 : 52;
      camera.updateProjectionMatrix();
      lensingUniforms.uAspect.value = camera.aspect;
      lensingUniforms.uTanHalfFov.value = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    };

    const camRight = new THREE.Vector3();
    const camUp = new THREE.Vector3();
    const camForward = new THREE.Vector3();
    let lastMetricStyle = '';

    let raf = 0;
    let startTime = performance.now();
    let elapsedTime = 0;
    let lastNow = performance.now();

    const draw = (t, dt) => {
      elapsedTime += dt;
      lensingUniforms.uTime.value = elapsedTime;

      const tSphere = timing.start + timing.incoming;
      const tEnd = tSphere + timing.linger;
      let distB = rayB.entryDist;
      let opacityB = 0;
      if (t >= timing.start && t < tSphere) {
        distB = rayB.entryDist + (sphereDist - rayB.entryDist) * ((t - timing.start) / timing.incoming);
        opacityB = smoothStepVal(t, timing.start, timing.start + 0.6);
      } else if (t >= tSphere && t < tEnd) {
        const f = (t - tSphere) / timing.linger;
        distB = sphereDist + (rayB.totalLen - sphereDist) * f;
        opacityB = timing.captured
          ? 1 - 0.85 * smoothStepVal(f, 0.45, 1)
          : 1 - 0.9 * smoothStepVal(f, 0.82, 1);
      }

      let glowEnv = 0;
      if (opacityB > 0) {
        const hp = deformPoint(rayB.curve.getPointAt(clamp01(distB / rayB.totalLen), tmpDeform), tmpDeform);
        const rHead = Math.hypot(hp.x, hp.z);
        glowEnv = clamp01(1 - Math.abs(rHead - 3) / 2.8);
      }
      const glow = 0.42 + 0.36 * glowEnv;
      lensingUniforms.uGlow.value = glow;
      fabricUniforms.uGlow.value = glow;

      const pA = clamp01((t - rayATiming.start) / rayATiming.dur);
      const aOpacity = smoothStepVal(pA, 0, 0.05) * (1 - smoothStepVal(pA, 0.94, 1)) * 0.92;
      setRayProgress(rayA, rayA.entryDist + pA * rayA.timedLen, t > rayATiming.start ? aOpacity : 0);
      setRayProgress(rayB, distB, opacityB);

      /* Smooth camera framing + subtle pointer tilt */
      const damp = 1 - Math.exp(-dt * 5.5);
      currentMouseNdc.lerp(targetMouseNdc, damp);
      currentMouseStrength += (targetMouseStrength - currentMouseStrength) * damp;

      const drift = reduceMotion ? 0 : Math.sin(elapsedTime * 0.1) * 0.038;
      const az = 0.46 + drift + (reduceMotion ? 0 : currentMouseNdc.x * 0.032);
      const el = 0.34 + (reduceMotion ? 0 : currentMouseNdc.y * 0.024);

      camera.position.set(
        Math.cos(el) * Math.sin(az) * camDist,
        Math.sin(el) * camDist + CENTRE_Y,
        Math.cos(el) * Math.cos(az) * camDist,
      );
      camera.lookAt(0, CENTRE_Y - 0.15, 0);
      camera.updateMatrixWorld();

      /* Project cursor onto the y = 0 fabric plane for cursor-mass gravity well */
      if (!reduceMotion && currentMouseStrength > 0.002) {
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(fabricPlane, planeHit)) {
          const hitR = Math.hypot(planeHit.x, planeHit.z);
          if (hitR < SURFACE_R * 0.75) {
            targetMouseXZ.set(planeHit.x, planeHit.z);
          }
        }
      }
      currentMouseXZ.lerp(targetMouseXZ, 1 - Math.exp(-dt * 8.5));
      fabricUniforms.uMouseXZ.value.copy(currentMouseXZ);
      fabricUniforms.uMouseStrength.value = reduceMotion ? 0 : currentMouseStrength;

      /* Sync camera basis uniforms to full-screen ray-marching shader */
      camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
      camUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
      camForward.setFromMatrixColumn(camera.matrixWorld, 2).multiplyScalar(-1).normalize();
      lensingUniforms.uCamPos.value.copy(camera.position);
      lensingUniforms.uCamRight.value.copy(camRight);
      lensingUniforms.uCamUp.value.copy(camUp);
      lensingUniforms.uCamForward.value.copy(camForward);

      const textAlpha = clamp01((glowEnv - 0.3) / 0.55);
      if (metricRef.current) {
        const op = textAlpha.toFixed(3);
        const ty = ((1 - textAlpha) * 8).toFixed(1);
        const styleKey = op + '|' + ty;
        if (styleKey !== lastMetricStyle) {
          lastMetricStyle = styleKey;
          metricRef.current.style.opacity = op;
          metricRef.current.style.transform = `translateY(${ty}px)`;
        }
      }

      composer.render();
    };

    resize();
    /* Pause the render loop while the hero is off-screen (no visual change
       when visible); resume shifts the clock so the loop phase continues. */
    let rafRunning = false;
    let pausedAt = 0;
    const loop = (now) => {
      if (!rafRunning) return;
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      draw(((now - startTime) / 1000) % loopDur, dt);
      if (rafRunning) raf = window.requestAnimationFrame(loop);
    };
    const startLoop = () => {
      if (reduceMotion || rafRunning) return;
      rafRunning = true;
      lastNow = performance.now();
      raf = window.requestAnimationFrame(loop);
    };
    const stopLoop = () => {
      rafRunning = false;
      cancelAnimationFrame(raf);
    };
    let visibilityObserver = null;
    if (!reduceMotion) {
      startLoop();
      if ('IntersectionObserver' in window) {
        visibilityObserver = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              if (pausedAt) {
                const now = performance.now();
                startTime += now - pausedAt;
                lastNow = now;
                pausedAt = 0;
              }
              startLoop();
            } else if (!pausedAt) {
              pausedAt = performance.now();
              stopLoop();
            }
          }
        }, { threshold: 0.02 });
        visibilityObserver.observe(mount);
      }
    } else {
      draw(timing.start + timing.incoming + timing.linger / 2, 2.5);
    }

    const observer = new ResizeObserver(() => {
      resize();
      if (reduceMotion) draw(timing.start + timing.incoming + timing.linger / 2, 0.016);
    });
    observer.observe(mount);

    return () => {
      warmCancelled = true;
      visibilityObserver?.disconnect();
      stopLoop();
      observer.disconnect();
      heroHost.removeEventListener('pointermove', onPointerMove);
      heroHost.removeEventListener('pointerleave', onPointerLeave);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reduceMotion]);

  return (
    <div
      className="bh-scene"
      ref={mountRef}
      role="img"
      aria-label="Full-width relativistic Schwarzschild black hole with lensed starfield, interactive spacetime fabric responding to cursor mass, and golden null-geodesic light rays"
    >
      <div className="wrap bh-hud">
        <div className="bh-metric" ref={metricRef} aria-hidden="true">
          <p className="bh-metric-eq" dangerouslySetInnerHTML={{ __html: METRIC_HTML }} />
          <p className="bh-metric-sub">Event horizon — the point of no return</p>
        </div>
        <div className="bh-controls">
          <div className="bh-controls-row">
            <label htmlFor="bh-impact">Impact parameter</label>
            <output htmlFor="bh-impact">
              b = {bRatio.toFixed(2)} b<sub>c</sub>
            </output>
          </div>
          <input
            id="bh-impact"
            type="range"
            min="0.7"
            max="1.3"
            step="0.01"
            value={bRatio}
            onChange={handleBChange}
            aria-describedby="bh-fate"
          />
          <div className="bh-controls-scale" aria-hidden="true">
            <span>0.70 b<sub>c</sub></span>
            <span>b<sub>c</sub> = 3√3 M</span>
            <span>1.30 b<sub>c</sub></span>
          </div>
          <p className="bh-fate" id="bh-fate">{fateText}</p>
        </div>
      </div>
    </div>
  );
}
