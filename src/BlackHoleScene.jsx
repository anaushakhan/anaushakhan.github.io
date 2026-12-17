import { useEffect, useRef, useState } from 'react';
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
const SURFACE_R = 90;
const FUNNEL_DEPTH = 4.5;
const FUNNEL_WIDTH = 2.6;
const CENTRE_Y = -FUNNEL_DEPTH + RS;

const clampN = (x, a, b) => Math.min(b, Math.max(a, x));
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x, a, b) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function rk4(u, v, h) {
  const acc = (uu) => 1.5 * RS * uu * uu - uu;
  const k1u = v; const k1v = acc(u);
  const k2u = v + (h / 2) * k1v; const k2v = acc(u + (h / 2) * k1u);
  const k3u = v + (h / 2) * k2v; const k3v = acc(u + (h / 2) * k2u);
  const k4u = v + h * k3v; const k4v = acc(u + h * k3u);
  return [
    u + (h / 6) * (k1u + 2 * k2u + 2 * k3u + k4u),
    v + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v),
  ];
}

function scatteredPolar(b) {
  const target = 1 / (b * b);
  let lo = 1e-9;
  let hi = 1 / 3;
  for (let i = 0; i < 80; i += 1) {
    const mid = (lo + hi) / 2;
    if (mid * mid - RS * mid ** 3 < target) lo = mid; else hi = mid;
  }
  let u = (lo + hi) / 2;
  let v = 0;
  let phi = 0;
  const half = [[1 / u, 0]];
  for (let i = 0; i < 20000; i += 1) {
    [u, v] = rk4(u, v, 0.004);
    phi += 0.004;
    if (!Number.isFinite(u) || u <= 0) break;
    half.push([1 / u, phi]);
    if (1 / u > R_MAX || phi > 4 * Math.PI) break;
  }
  const incoming = half.slice().reverse().map(([r, p]) => [r, -p]);
  return [...incoming, ...half.slice(1)];
}

function capturedPolar(b, turns = 2) {
  const us = 1 / 3;
  const vs = Math.sqrt(Math.max(0, 1 / (b * b) - us * us + RS * us ** 3));
  const integrate = (h, stop) => {
    let u = us;
    let v = vs;
    let phi = 0;
    const pts = [[1 / u, 0]];
    for (let i = 0; i < 40000; i += 1) {
      [u, v] = rk4(u, v, h);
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

/* Exactly critical: the unperturbed trajectory approaches r=3M only
   asymptotically, and winding count diverges logarithmically with the
   offset from b_c, so no single offset is fully representative. Use a
   perturbed-critical trajectory instead: incoming geodesic from just
   below b_c, three full photon-sphere turns, then the outgoing
   geodesic from just above b_c — a photon perturbed at the sphere. */
function criticalPolar() {
  const integrateFromSphere = (b, sign, h, stop) => {
    const us = 1 / 3;
    const vs = sign * Math.sqrt(Math.max(0, 1 / (b * b) - us * us + RS * us ** 3));
    let u = us;
    let v = vs;
    let phi = 0;
    const pts = [[1 / u, 0]];
    for (let i = 0; i < 40000; i += 1) {
      [u, v] = rk4(u, v, h);
      phi += h;
      if (!Number.isFinite(u) || u <= 0) break;
      pts.push([1 / u, phi]);
      if (stop(u)) break;
    }
    return pts;
  };
  const incoming = integrateFromSphere(BC * 0.995, 1, -0.004, (u) => 1 / u > R_MAX).slice().reverse();
  const circle = [];
  for (let a = 0.03; a <= 3 * 2 * Math.PI; a += 0.03) circle.push([3, a]);
  const outgoing = integrateFromSphere(BC * 1.005, -1, 0.004, (u) => 1 / u > R_MAX)
    .map(([r, p]) => [r, p + 3 * 2 * Math.PI]);
  return { polar: [...incoming, ...circle, ...outgoing.slice(1)], captured: false };
}

/* Unified featured photon: captured geodesic below b_c, scattered above,
   spliced perturbed-critical trajectory at exactly b_c. */
function featuredPolar(ratio) {
  if (Math.abs(ratio - 1) < 0.005) return criticalPolar();
  if (ratio < 1) return capturedPolar(BC * ratio);
  return { polar: scatteredPolar(BC * ratio), captured: false };
}

function describeFate(ratio) {
  const { polar, captured } = featuredPolar(ratio);
  if (captured) return { captured: true, deflection: null };
  const pts = polar.map(([r, phi]) => [r * Math.cos(phi), r * Math.sin(phi)]);
  const dirIn = [pts[3][0] - pts[0][0], pts[3][1] - pts[0][1]];
  const last = pts.length - 1;
  const dirOut = [pts[last][0] - pts[last - 3][0], pts[last][1] - pts[last - 3][1]];
  const dot = (dirIn[0] * dirOut[0] + dirIn[1] * dirOut[1])
    / (Math.hypot(...dirIn) * Math.hypot(...dirOut));
  return { captured: false, deflection: (Math.acos(Math.min(1, Math.max(-1, dot))) * 180) / Math.PI };
}

/* Localized funnel dent in an otherwise flat plane: deepest at the
   horizon throat, rising to y=0 far away (like the reference image). */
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
    return new THREE.Vector3(rx, surfaceY(r) + 0.1, rz);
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

const properDistance = (r) => Math.sqrt(RS * Math.max(0, r - RS))
  + RS * Math.acosh(Math.sqrt(r / RS));

function radiusAtProper(l) {
  let lo = RS + 1e-6;
  let hi = 80;
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (properDistance(mid) < l) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,230,180,0.85)');
  grad.addColorStop(0.6, 'rgba(255,190,90,0.25)');
  grad.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

const DISK_VERTEX = `
  varying vec2 vXY;
  varying vec3 vWorld;
  void main() {
    vXY = position.xy;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const DISK_FRAGMENT = `
  varying vec2 vXY;
  varying vec3 vWorld;
  uniform float uTime;
  uniform float uGlow;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i += 1) {
      v += a * noise(p);
      p *= 2.1;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float r = length(vXY);
    float ang = atan(vXY.y, vXY.x);
    float rot = uTime * 1.35 / pow(r, 1.5);
    float ca = cos(rot);
    float sa = sin(rot);
    vec2 p = mat2(ca, -sa, sa, ca) * vXY;
    p += vec2(log(r) * 2.6);
    float n = fbm(p * 1.7 + vec2(uTime * 0.12, 0.0));
    float bands = 0.65 + 0.35 * sin(ang * 9.0 - uTime * 2.2 / pow(r, 1.2) + n * 10.0);
    float side = normalize(vWorld.xz).x;
    float doppler = 1.0 + 0.55 * side;
    vec3 tint = mix(vec3(1.0, 0.72, 0.55), vec3(0.72, 0.9, 1.3), smoothstep(-1.0, 1.0, side));
    float hot = clamp(pow(2.5 / r, 2.4), 0.0, 1.6);
    vec3 col = mix(vec3(0.05, 0.28, 0.48), vec3(0.75, 0.93, 1.0), hot);
    float a = smoothstep(2.1, 2.5, r) * (1.0 - smoothstep(3.9, 4.65, r));
    float bright = (0.35 + 1.15 * n * bands) * doppler * uGlow;
    gl_FragColor = vec4(col * bright * a * 0.5, a * 0.75);
  }
`;

const RIM_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * normal;
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const RIM_FRAGMENT = `
  varying vec3 vNormal;
  varying vec3 vView;
  uniform float uGlow;
  void main() {
    float f = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 3.0);
    gl_FragColor = vec4(vec3(0.45, 0.8, 1.0) * f * uGlow * 1.05, f * uGlow);
  }
`;

export default function BlackHoleScene() {
  const mountRef = useRef(null);
  const metricRef = useRef(null);
  const rebuildRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [bRatio, setBRatio] = useState(0.92);
  const fate = describeFate(bRatio);
  const isCritical = Math.abs(bRatio - 1) <= 0.005;
  const fateText = isCritical
    ? 'Critical impact parameter — the photon-sphere orbit is unstable: any slight perturbation makes it fall in or escape'
    : fate.captured
      ? 'Captured — the photon falls through the event horizon'
      : `Scattered — deflected by about ${Math.round(fate.deflection)}° and escapes to infinity`;
  const handleBChange = (event) => {
    const value = parseFloat(event.target.value);
    setBRatio(value);
    if (rebuildRef.current) rebuildRef.current(value);
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 800);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.3, 0.5, 0.5);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    /* --- Flamm surface (solid, lit) + wire grid (equal proper-distance rings) --- */
    scene.add(new THREE.AmbientLight(0x8899bb, 0.55));
    const keyLight = new THREE.DirectionalLight(0xcfe4ff, 1.5);
    keyLight.position.set(8, 18, 6);
    scene.add(keyLight);
    const ringRadii = [];
    {
      let r = RS;
      while (r < SURFACE_R) {
        const slope = (FUNNEL_DEPTH / FUNNEL_WIDTH) * Math.exp(-(r - RS) / FUNNEL_WIDTH);
        r += 1.15 / Math.sqrt(1 + slope * slope);
        ringRadii.push(Math.min(r, SURFACE_R));
      }
    }
    const spokes = 48;
    const surfacePoint = (r, phi) => new THREE.Vector3(
      r * Math.cos(phi), surfaceY(r), r * Math.sin(phi),
    );

    {
      const positions = [];
      const indices = [];
      const radii = [RS, ...ringRadii.filter((r) => r < SURFACE_R), SURFACE_R];
      radii.forEach((r) => {
        for (let k = 0; k <= spokes; k += 1) {
          const phi = (k / spokes) * Math.PI * 2;
          const p = surfacePoint(r, phi);
          positions.push(p.x, p.y, p.z);
        }
      });
      const cols = spokes + 1;
      for (let i = 0; i < radii.length - 1; i += 1) {
        for (let k = 0; k < spokes; k += 1) {
          const a = i * cols + k;
          const b = a + cols;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({
          color: 0x0d2138, roughness: 0.95, metalness: 0,
          transparent: true, opacity: 0.97, side: THREE.DoubleSide,
        }),
      );
      scene.add(mesh);
    }

    {
      const pos = [];
      const col = [];
      const pushSeg = (p1, p2, c) => {
        pos.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
        col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      };
      const fade = (r) => 0.3 + 0.45 * Math.exp(-r / 18);
      const base = new THREE.Color(0x8fb8dd);
      ringRadii.forEach((r) => {
        if (r > SURFACE_R) return;
        const c = base.clone().multiplyScalar(fade(r));
        const seg = 128;
        let prev = surfacePoint(r, 0);
        for (let k = 1; k <= seg; k += 1) {
          const phi = (k / seg) * Math.PI * 2;
          const p = surfacePoint(r, phi);
          pushSeg(prev, p, c);
          prev = p;
        }
      });
      for (let k = 0; k < 24; k += 1) {
        const phi = (k / 24) * Math.PI * 2;
        let prev = surfacePoint(RS, phi);
        for (let r = RS + 0.6; r <= SURFACE_R; r += 3) {
          const p = surfacePoint(r, phi);
          pushSeg(prev, p, base.clone().multiplyScalar(fade(r) * 0.75));
          prev = p;
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const lines = new THREE.LineSegments(
        geo,
        new THREE.LineBasicMaterial({
          vertexColors: true, transparent: true, opacity: 0.55,
          blending: THREE.AdditiveBlending, depthWrite: false,
        }),
      );
      lines.renderOrder = 1;
      scene.add(lines);
    }

    /* --- Horizon sphere + fresnel rim --- */
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(RS, 64, 48),
      new THREE.MeshBasicMaterial({ color: 0x01040a }),
    );
    sphere.position.y = CENTRE_Y;
    scene.add(sphere);

    const rimUniforms = { uGlow: { value: 0.5 } };
    const rim = new THREE.Mesh(
      new THREE.SphereGeometry(RS * 1.12, 48, 32),
      new THREE.ShaderMaterial({
        vertexShader: RIM_VERTEX,
        fragmentShader: RIM_FRAGMENT,
        uniforms: rimUniforms,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.BackSide,
      }),
    );
    rim.renderOrder = 3;
    rim.position.y = CENTRE_Y;
    scene.add(rim);

    /* --- Accretion disk (shader) --- */
    const diskUniforms = { uTime: { value: 0 }, uGlow: { value: 0.6 } };
    const diskGeo = new THREE.RingGeometry(2.08, 4.65, 180, 1);
    {
      const p = diskGeo.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        const r = Math.hypot(p.getX(i), p.getY(i));
        p.setZ(i, surfaceY(r) - CENTRE_Y);
      }
    }
    const disk = new THREE.Mesh(
      diskGeo,
      new THREE.ShaderMaterial({
        vertexShader: DISK_VERTEX,
        fragmentShader: DISK_FRAGMENT,
        uniforms: diskUniforms,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    disk.rotation.x = -Math.PI / 2;
    disk.position.y = CENTRE_Y;
    disk.renderOrder = 2;
    scene.add(disk);

    /* --- Photon sphere ring --- */
    const photonRingMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc, transparent: true, opacity: 0.3,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const photonRing = new THREE.Mesh(
      new THREE.TorusGeometry(3, 0.032, 8, 160),
      photonRingMat,
    );
    photonRing.rotation.x = Math.PI / 2;
    photonRing.position.y = surfaceY(3) + 0.1;
    photonRing.renderOrder = 4;
    scene.add(photonRing);

    /* --- Dust particles orbiting in the disk plane (Keplerian) --- */
    const P_COUNT = 380;
    const pPos = new Float32Array(P_COUNT * 3);
    const pRadius = new Float32Array(P_COUNT);
    const pAngle = new Float32Array(P_COUNT);
    for (let i = 0; i < P_COUNT; i += 1) {
      pRadius[i] = 2.3 + Math.pow(Math.random(), 1.6) * 3.4;
      pAngle[i] = Math.random() * Math.PI * 2;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const dust = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        color: 0x9fd8f5, size: 0.09, sizeAttenuation: true,
        transparent: true, opacity: 0.5,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    );
    dust.renderOrder = 2;
    scene.add(dust);

    /* --- Stars --- */
    {
      const count = 420;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i += 1) {
        const dir = new THREE.Vector3(
          Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1,
        ).normalize().multiplyScalar(320 + Math.random() * 80);
        pos.set([dir.x, dir.y, dir.z], i * 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      scene.add(new THREE.Points(
        geo,
        new THREE.PointsMaterial({
          color: 0xcfe4ff, size: 1.4, sizeAttenuation: false,
          transparent: true, opacity: 0.7, depthWrite: false,
        }),
      ));
    }

    /* --- Photon rays as additive tubes with glowing heads --- */
    const tex = glowTexture();
    const makeRay = (points, tubular = 420) => {
      const curve = new THREE.CatmullRomCurve3(points);
      const geo = new THREE.TubeGeometry(curve, tubular, 0.07, 8, false);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffc766, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 5;
      mesh.frustumCulled = false;
      scene.add(mesh);
      const head = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex, color: 0xffd27a, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      head.scale.set(1.35, 1.35, 1);
      head.renderOrder = 6;
      scene.add(head);
      return {
        curve, geo, mat, head, mesh,
        totalLen: curve.getLength(),
        indexPerSeg: 8 * 6,
        tubular,
      };
    };

    const planeR = (p) => Math.hypot(p.x, p.z);
    const spacedA = spacedCurve(polarToScene(scatteredPolar(BC * 1.35)));
    const rayA = makeRay(spacedA);

    // Arc-length boundaries on the extended paths. Timing starts where the
    // path crosses r=30 (offscreen on every aspect), so photons enter the
    // frame from outside instead of materialising inside it.
    const cumA = arcLengths(spacedA);
    const aEntryIdx = spacedA.findIndex((p) => planeR(p) <= 30);
    let aExitIdx = spacedA.length - 1;
    while (aExitIdx > aEntryIdx && planeR(spacedA[aExitIdx]) > 30) aExitIdx -= 1;
    rayA.entryDist = cumA[Math.max(0, aEntryIdx)];
    rayA.exitDist = cumA[aExitIdx];
    rayA.timedLen = Math.max(1, rayA.exitDist - rayA.entryDist);

    const buildFeatured = (ratio) => {
      const { polar, captured } = featuredPolar(ratio);
      const spaced = spacedCurve(polarToScene(polar));
      const ray = makeRay(spaced);
      const cum = arcLengths(spaced);
      const entryIdx = spaced.findIndex((p) => planeR(p) <= 30);
      ray.entryDist = cum[Math.max(0, entryIdx)];
      let sphereIdx = spaced.findIndex((p) => planeR(p) <= 3.02);
      if (sphereIdx < 0) {
        sphereIdx = 0;
        let best = Infinity;
        spaced.forEach((p, i) => {
          const rr = planeR(p);
          if (rr < best) { best = rr; sphereIdx = i; }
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
    let loopDur = Math.max(
      9.5,
      timing.start + timing.incoming + timing.linger + 2.0,
    );

    rebuildRef.current = (ratio) => {
      const old = rayB;
      featured = buildFeatured(ratio);
      rayB = featured.ray;
      sphereDist = featured.sphereDist;
      timing = featured.timing;
      loopDur = Math.max(9.5, timing.start + timing.incoming + timing.linger + 2.0);
      scene.remove(old.mesh, old.head);
      old.geo.dispose();
      old.mat.dispose();
      old.head.material.dispose();
      startTime = performance.now();
      lastNow = startTime;
      if (reduceMotion) draw(timing.start + timing.incoming + timing.linger / 2, 0.016);
    };

    const setRayProgress = (ray, dist, opacity) => {
      const u = clamp01(dist / ray.totalLen);
      const segs = Math.floor(u * ray.tubular);
      ray.geo.setDrawRange(0, segs * ray.indexPerSeg);
      const headPos = ray.curve.getPointAt(u);
      const projected = headPos.clone().project(camera);
      const edge = Math.max(Math.abs(projected.x), Math.abs(projected.y));
      const edgeFade = projected.z > 1 ? 0 : 1 - smooth(edge, 1.0, 1.12);
      const finalOpacity = opacity * edgeFade;
      ray.mat.opacity = finalOpacity;
      ray.head.material.opacity = finalOpacity;
      if (finalOpacity > 0.01) {
        ray.head.position.copy(headPos);
        const pulse = 1.05 + 0.14 * Math.sin(performance.now() * 0.012);
        ray.head.scale.set(pulse, pulse, 1);
      }
    };

    let camDist = 25;
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camDist = camera.aspect >= 1.15 ? 31 : camera.aspect >= 0.85 ? 37 : 44;
      camera.updateProjectionMatrix();
    };

    let raf = 0;
    let startTime = performance.now();
    let diskTime = 0;
    let lastNow = performance.now();

    const draw = (t, dt) => {
      diskTime += dt;
      diskUniforms.uTime.value = diskTime;

      // Featured photon progress first: horizon glow and the metric text
      // are coupled to its actual distance from the photon sphere (r = 3).
      const tSphere = timing.start + timing.incoming;
      const tEnd = tSphere + timing.linger;
      let distB = rayB.entryDist;
      let opacityB = 0;
      if (t >= timing.start && t < tSphere) {
        distB = rayB.entryDist + (sphereDist - rayB.entryDist) * ((t - timing.start) / timing.incoming);
        opacityB = smooth(t, timing.start, timing.start + 0.6);
      } else if (t >= tSphere && t < tEnd) {
        const f = (t - tSphere) / timing.linger;
        distB = sphereDist + (rayB.totalLen - sphereDist) * f;
        opacityB = timing.captured
          ? 1 - 0.85 * smooth(f, 0.45, 1)
          : 1 - 0.9 * smooth(f, 0.82, 1);
      }
      let glowEnv = 0;
      if (opacityB > 0) {
        const hp = rayB.curve.getPointAt(clamp01(distB / rayB.totalLen));
        const rHead = Math.hypot(hp.x, hp.z);
        glowEnv = clamp01(1 - Math.abs(rHead - 3) / 2.8);
      }
      const glow = 0.42 + 0.3 * glowEnv;
      diskUniforms.uGlow.value = glow;
      rimUniforms.uGlow.value = 0.2 + 0.35 * glowEnv;
      photonRingMat.opacity = 0.12 + 0.38 * glowEnv;

      // Scattered reference ray.
      const pA = clamp01((t - rayATiming.start) / rayATiming.dur);
      const aOpacity = smooth(pA, 0, 0.05) * (1 - smooth(pA, 0.94, 1)) * 0.95;
      setRayProgress(rayA, rayA.entryDist + pA * rayA.timedLen, t > rayATiming.start ? aOpacity : 0);

      setRayProgress(rayB, distB, opacityB);

      // Keplerian dust: angular speed ~ r^-1.5, slow inward drift.
      for (let i = 0; i < P_COUNT; i += 1) {
        pAngle[i] += (dt * 2.4) / Math.pow(pRadius[i], 1.5);
        pRadius[i] -= dt * 0.03;
        if (pRadius[i] < 2.25) pRadius[i] = 5.4;
        const r = pRadius[i];
        const a = pAngle[i];
        pPos[i * 3] = r * Math.cos(a);
        pPos[i * 3 + 1] = surfaceY(r) + 0.06 + Math.sin(i * 12.9898) * 0.04;
        pPos[i * 3 + 2] = r * Math.sin(a);
      }
      pGeo.attributes.position.needsUpdate = true;

      // Camera: fixed inclination, gentle idle drift unless reduced motion.
      const drift = reduceMotion ? 0 : Math.sin(diskTime * 0.11) * 0.045;
      const az = 0.5 + drift;
      const el = 0.48;
      camera.position.set(
        Math.cos(el) * Math.sin(az) * camDist,
        Math.sin(el) * camDist - 1.2,
        Math.cos(el) * Math.cos(az) * camDist,
      );
      camera.lookAt(0, -2.2, 0);

      // Metric pop-up (DOM overlay, style-only updates).
      const textAlpha = clamp01((glowEnv - 0.3) / 0.55);
      if (metricRef.current) {
        metricRef.current.style.opacity = textAlpha.toFixed(3);
        metricRef.current.style.transform = `translateY(${((1 - textAlpha) * 8).toFixed(1)}px)`;
      }

      composer.render();
    };

    resize();
    if (!reduceMotion) {
      const loop = (now) => {
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        draw(((now - startTime) / 1000) % loopDur, dt);
        raf = window.requestAnimationFrame(loop);
      };
      raf = window.requestAnimationFrame(loop);
    } else {
      draw(timing.start + timing.incoming + timing.linger / 2, 2.5);
    }

    const observer = new ResizeObserver(() => {
      resize();
      if (reduceMotion) draw(timing.start + timing.incoming + timing.linger / 2, 0.016);
    });
    observer.observe(mount);

    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
        }
      });
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reduceMotion]);

  return (
    <div className="bh-scene" ref={mountRef} role="img" aria-label="3D animation of two golden light rays approaching a black hole: one bends around it and escapes, the other orbits the photon sphere while the event horizon brightens and the Schwarzschild metric appears">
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
  );
}
