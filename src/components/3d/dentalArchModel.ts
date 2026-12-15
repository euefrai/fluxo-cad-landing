import * as THREE from 'three';
import type { ToothKind } from './dentalGeometry';
import { getGingivaTextures } from './dentalStudioEnv';

export interface ArchToothPlacement {
  fdi: number;
  kind: ToothKind;
  mirrorX: boolean;
  arcS: number; // parameter along arch [-1..1]
  halfWidth: number; // world half-MD width along arch
  halfBL: number; // world half-BL thickness
  position: [number, number, number];
  rotationY: number;
  tiltX: number; // natural labial/buccal torque
  scale: [number, number, number];
}

function clamp(v: number, min: number, max: number) {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * True parabolic/catenary human maxillary dental arch centerline (x, z)
 * for normalized arch parameter s in [-1.1, +1.1]:
 *   s = 0 -> midline between 11 and 21 (facing +Z toward viewer)
 *   s < 0 -> Quadrant 1 (Upper Right 11..18, viewer's left, -X)
 *   s > 0 -> Quadrant 2 (Upper Left 21..28, viewer's right, +X)
 */
export function evalMaxillaryArchPoint(s: number): {
  x: number;
  z: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
} {
  const x = 2.48 * Math.sin(s * 1.32) + 0.16 * s;
  const z = 2.28 * Math.cos(s * 1.44) - 0.16 * s * s - 0.34;

  // Analytical derivative d/ds -> tangent vector pointing from right (-X) to left (+X)
  const dx = 2.48 * 1.32 * Math.cos(s * 1.32) + 0.16;
  const dz = -2.28 * 1.44 * Math.sin(s * 1.44) - 0.32 * s;
  const len = Math.hypot(dx, dz) || 1;
  const tx = dx / len;
  const tz = dz / len;

  // Outward buccal/labial normal (at s = 0, tx = 1, tz = 0 -> nx = 0, nz = +1)
  const nx = -tz;
  const nz = tx;

  return { x, z, tx, tz, nx, nz };
}

interface QuadrantToothDef {
  digit: number; // 1..8
  kind: ToothKind;
  mdStep: number; // cumulative arc-length spacing along maxillary arch
  halfWidth: number;
  halfBL: number;
  scale: [number, number, number];
  baseY: number;
  tiltX: number; // buccal/labial inclination (rad)
}

/**
 * Wheeler's Dental Anatomy maxillary arch proportions (central -> 3rd molar):
 * - Central incisors widest & prominent; laterals slightly narrower & 0.5mm shorter incisally;
 * - Canines harmoniously aligned with smile curve (ZERO vampire spikes!);
 * - Premolars wider buccopalatally; 1st molar largest posterior tooth!
 */
const QUADRANT_DEFS: QuadrantToothDef[] = [
  {
    digit: 1,
    kind: 'central_incisor',
    mdStep: 0.59,
    halfWidth: 0.305,
    halfBL: 0.27,
    scale: [0.73, 0.78, 0.74],
    baseY: 0.08,
    tiltX: 0.14,
  },
  {
    digit: 2,
    kind: 'lateral_incisor',
    mdStep: 0.485,
    halfWidth: 0.245,
    halfBL: 0.23,
    scale: [0.73, 0.74, 0.72],
    baseY: 0.035,
    tiltX: 0.12,
  },
  {
    digit: 3,
    kind: 'canine',
    mdStep: 0.545,
    halfWidth: 0.275,
    halfBL: 0.29,
    scale: [0.73, 0.76, 0.74],
    baseY: 0.055,
    tiltX: 0.08,
  },
  {
    digit: 4,
    kind: 'premolar_1',
    mdStep: 0.52,
    halfWidth: 0.265,
    halfBL: 0.34,
    scale: [0.72, 0.74, 0.73],
    baseY: 0.04,
    tiltX: 0.03,
  },
  {
    digit: 5,
    kind: 'premolar_2',
    mdStep: 0.51,
    halfWidth: 0.26,
    halfBL: 0.34,
    scale: [0.71, 0.72, 0.72],
    baseY: 0.03,
    tiltX: 0.02,
  },
  {
    digit: 6,
    kind: 'molar_1',
    mdStep: 0.705,
    halfWidth: 0.355,
    halfBL: 0.41,
    scale: [0.71, 0.74, 0.73],
    baseY: 0.03,
    tiltX: -0.02,
  },
  {
    digit: 7,
    kind: 'molar_2',
    mdStep: 0.65,
    halfWidth: 0.325,
    halfBL: 0.39,
    scale: [0.7, 0.71, 0.71],
    baseY: 0.05,
    tiltX: -0.03,
  },
  {
    digit: 8,
    kind: 'molar_3',
    mdStep: 0.585,
    halfWidth: 0.295,
    halfBL: 0.35,
    scale: [0.68, 0.68, 0.69],
    baseY: 0.07,
    tiltX: -0.04,
  },
];

/**
 * Builds an arc-length lookup table on the positive half of the arch curve
 * so every tooth sits in true interproximal contact with zero overlaps or gaps.
 */
function buildArcLengthTable() {
  const samples = 400;
  const maxS = 1.25;
  const sArr = new Float32Array(samples + 1);
  const lenArr = new Float32Array(samples + 1);

  let prev = evalMaxillaryArchPoint(0);
  let accum = 0;
  for (let i = 1; i <= samples; i++) {
    const s = (i / samples) * maxS;
    const p = evalMaxillaryArchPoint(s);
    accum += Math.hypot(p.x - prev.x, p.z - prev.z);
    sArr[i] = s;
    lenArr[i] = accum;
    prev = p;
  }

  return (targetLen: number): number => {
    const sign = targetLen < 0 ? -1 : 1;
    const absL = Math.abs(targetLen);
    let lo = 0;
    let hi = samples;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (lenArr[mid] < absL) lo = mid + 1;
      else hi = mid;
    }
    const i1 = clamp(lo, 1, samples);
    const i0 = i1 - 1;
    const denom = Math.max(1e-6, lenArr[i1] - lenArr[i0]);
    const frac = clamp((absL - lenArr[i0]) / denom, 0, 1);
    return sign * (sArr[i0] + frac * (sArr[i1] - sArr[i0]));
  };
}

let cachedArchLayout: ArchToothPlacement[] | null = null;

/**
 * Returns all 16 maxillary teeth (18..11 | 21..28) placed with exact interproximal contacts
 * along the anatomical catenary arch curve.
 */
export function getUpperArchPlacements(): ArchToothPlacement[] {
  if (cachedArchLayout) return cachedArchLayout;

  const sFromLen = buildArcLengthTable();
  const q1: ArchToothPlacement[] = [];
  const q2: ArchToothPlacement[] = [];

  let cursorLen = 0.008; // tight natural proximal contact between central incisors 11 & 21

  for (const def of QUADRANT_DEFS) {
    const centerLen = cursorLen + def.mdStep * 0.5;
    cursorLen += def.mdStep;

    // Quadrant 2 (Upper Left: 21..28, positive s)
    const sLeft = sFromLen(centerLen);
    const pLeft = evalMaxillaryArchPoint(sLeft);
    q2.push({
      fdi: 20 + def.digit,
      kind: def.kind,
      mirrorX: false,
      arcS: sLeft,
      halfWidth: def.halfWidth,
      halfBL: def.halfBL,
      position: [pLeft.x, def.baseY, pLeft.z],
      rotationY: Math.atan2(pLeft.nx, pLeft.nz),
      tiltX: def.tiltX,
      scale: def.scale,
    });

    // Quadrant 1 (Upper Right: 11..18, negative s, mirrored anatomically!)
    const sRight = -sLeft;
    const pRight = evalMaxillaryArchPoint(sRight);
    q1.push({
      fdi: 10 + def.digit,
      kind: def.kind,
      mirrorX: true,
      arcS: sRight,
      halfWidth: def.halfWidth,
      halfBL: def.halfBL,
      position: [pRight.x, def.baseY, pRight.z],
      rotationY: Math.atan2(pRight.nx, pRight.nz),
      tiltX: def.tiltX,
      scale: def.scale,
    });
  }

  // Order matches clinical FDI strip: 18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28
  cachedArchLayout = [...q1.reverse(), ...q2];
  return cachedArchLayout;
}

/**
 * Evaluates gingival margin scalloping (parabolic zeniths over teeth + raised triangular
 * interdental papillae between teeth) and alveolar root eminences for any point along the arch.
 */
function evalGingivalSculptAtS(
  s: number,
  placements: ArchToothPlacement[]
): {
  crestLift: number; // higher at interdental papillae, dips into parabolic zenith at tooth center
  rootEminence: number; // buccal alveolar jugum prominence (strongest at canine & central)
  localHalfBL: number;
  sulcusAO: number;
} {
  let closestDistNorm = 10;
  let closestTooth = placements[0];
  let secondDistNorm = 10;

  for (const t of placements) {
    // Approximate spacing in s-space (~0.09..0.15 per tooth)
    const spanS = t.halfWidth * 0.42;
    const d = Math.abs(s - t.arcS) / Math.max(0.04, spanS);
    if (d < closestDistNorm) {
      secondDistNorm = closestDistNorm;
      closestDistNorm = d;
      closestTooth = t;
    } else if (d < secondDistNorm) {
      secondDistNorm = d;
    }
  }

  // Parabolic cervical zenith right over tooth center (d = 0 -> zenith dip; d ~ 1 -> fuller interdental papilla!)
  const papillaFactor = smoothstep(0.16, 0.94, clamp(closestDistNorm, 0, 1.15));
  // Subtle fade out past 3rd molars onto maxillary tuberosity
  const endFade = 1 - smoothstep(1.02, 1.16, Math.abs(s));

  const crestLift = (-0.085 + papillaFactor * 0.255) * endFade;

  // Buccal alveolar root eminence (especially prominent canine eminence #13/#23 & central #11/#21!)
  // Plus subtle superior labial frenum fold right at midline (s ~ 0)
  const digit = closestTooth.fdi % 10;
  const jugumStrength = digit === 3 ? 0.1 : digit === 1 ? 0.072 : digit === 6 ? 0.058 : 0.044;
  const frenumFold = Math.exp(-Math.pow(s / 0.024, 2)) * 0.048;
  const rootEminence = (Math.exp(-closestDistNorm * closestDistNorm * 2.5) * jugumStrength + frenumFold) * endFade;

  // Smooth local buccopalatal width matching anterior (narrower) to molar (wider) ridge
  const absS = Math.abs(s);
  const localHalfBL = 0.29 + 0.14 * smoothstep(0.28, 0.95, absS);

  // Subtle ambient occlusion right at the cervical emergence collar
  const sulcusAO = 0.88 + 0.12 * papillaFactor;

  return { crestLift, rootEminence, localHalfBL, sulcusAO };
}

/**
 * Builds an anatomically sculpted Maxillary Gingiva, Interdental Papillae,
 * Hard Palate Vault with Palatal Rugae, and trimmed clinical lab model base.
 */
export function createSculptedMaxillaryArchGroup(
  placements: ArchToothPlacement[]
): { group: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const gingivaTex = getGingivaTextures();

  const gingivaMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    vertexColors: true,
    map: gingivaTex.map,
    normalMap: gingivaTex.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: gingivaTex.roughnessMap,
    roughness: 0.3,
    metalness: 0.0,
    clearcoat: 0.82,
    clearcoatRoughness: 0.14,
    reflectivity: 0.72,
    sheen: 0.26,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#ffccd4'),
  });
  disposables.push(gingivaMat);

  // =========================================================================
  // 1. SCULPTED GINGIVAL HORSESHOE RIDGE (Buccal mucosa -> Festooned Margin -> Palatal Collar)
  // =========================================================================
  const maxArchS = 1.14;
  const segsU = 192; // along arch
  const segsV = 36; // cross-section from buccal base -> crest -> palatal inner wall -> bottom seal
  const strideV = segsV + 1;
  const vertCount = (segsU + 1) * strideV;

  const pos = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const col = new Float32Array(vertCount * 3);

  // Calibrated clinical dental photography coral-salmon gingiva palette (NOT pastel bubblegum!)
  const cFreeGingiva = new THREE.Color('#df9299'); // healthy pale coral-rose keratinized collar & papillae
  const cAttached = new THREE.Color('#c96e7d'); // stippled salmon-coral attached gingiva
  const cMucosa = new THREE.Color('#a84a5f'); // deeper vascular alveolar mucosa near buccal vestibule
  const cPalateMargin = new THREE.Color('#d27e8d'); // fibrous palatal gingiva
  const cTmp = new THREE.Color();

  const baseYFloor = -0.82;

  for (let iu = 0; iu <= segsU; iu++) {
    const u = iu / segsU;
    const s = -maxArchS + u * (maxArchS * 2);
    const pt = evalMaxillaryArchPoint(s);
    const sculpt = evalGingivalSculptAtS(s, placements);

    // Smooth rounded tuberosity end-cap tapering at very ends of arch
    const endCap = smoothstep(0.0, 0.045, u) * smoothstep(1.0, 0.955, u);
    const endSoft = 0.25 + 0.75 * endCap;

    const ridgeTopY = -0.18 + sculpt.crestLift;
    const bucSpan = sculpt.localHalfBL + 0.18;
    const palSpan = sculpt.localHalfBL + 0.16;

    for (let iv = 0; iv <= segsV; iv++) {
      const v = iv / segsV; // 0 = buccal base -> 0.48 = buccal crest -> 0.62 = palatal crest -> 1.0 = palatal base

      let offsetN = 0; // + = buccal outward, - = palatal inward
      let y = baseYFloor;

      if (v <= 0.42) {
        // Buccal alveolar mucosa -> attached gingiva -> free gingival margin
        const t = v / 0.42; // 0 (bottom skirt) -> 1 (buccal scalloped crest)
        // Slight outward vestibule flare near bottom + smooth buccal root eminence!
        const flare = (1 - smoothstep(0.0, 0.75, t)) * 0.24;
        const rootBump = Math.sin(t * Math.PI) * sculpt.rootEminence * endCap;
        // Free gingival collar rolls snugly inward toward tooth neck
        const collarRoll = smoothstep(0.76, 1.0, t) * 0.14;
        offsetN = (bucSpan + flare + rootBump - collarRoll) * endSoft;
        y = baseYFloor + Math.pow(t, 0.86) * (ridgeTopY - baseYFloor);

        // Mucogingival color transition: deeper vascular mucosa -> attached gingiva -> pale collar
        if (t < 0.45) {
          cTmp.copy(cMucosa).lerp(cAttached, t / 0.45);
        } else {
          cTmp.copy(cAttached).lerp(cFreeGingiva, (t - 0.45) / 0.55);
        }
        // Subtle root-eminence highlight (thin taut mucosa over root bone looks slightly paler!)
        cTmp.offsetHSL(0, -0.02 * (rootBump * 8), 0.025 * (rootBump * 8));
      } else if (v <= 0.62) {
        // Gingival crest & interdental col (snug tissue hugging cervical necks of all teeth)
        const t = (v - 0.42) / 0.2; // 0 = buccal crest -> 1 = palatal crest
        const nStart = (bucSpan - 0.14) * endSoft;
        const nEnd = -(palSpan - 0.14) * endSoft;
        offsetN = nStart + t * (nEnd - nStart);
        // Subtle convex arch across the interdental col, slightly dipped inside socket center
        const colArch = Math.sin(t * Math.PI) * 0.055 * endCap;
        y = ridgeTopY + colArch;

        cTmp.copy(cFreeGingiva).lerp(cPalateMargin, t);
        cTmp.multiplyScalar(sculpt.sulcusAO);
      } else {
        // Palatal gingiva descending smoothly into the vaulted hard palate
        const t = (v - 0.62) / 0.38; // 0 = palatal crest -> 1 = palatal junction / base
        const flarePal = smoothstep(0.0, 1.0, t) * 0.22;
        offsetN = -(palSpan - 0.14 + flarePal) * endSoft;
        y = ridgeTopY - Math.pow(t, 0.85) * (ridgeTopY - (baseYFloor + 0.08));

        cTmp.copy(cPalateMargin).lerp(cAttached, t * 0.55);
      }

      // Close anterior-posterior ends smoothly
      const endDrop = (1 - endCap) * 0.18;
      y = Math.max(baseYFloor, y - endDrop);

      const wx = pt.x + pt.nx * offsetN;
      const wz = pt.z + pt.nz * offsetN;

      const idx = iu * strideV + iv;
      pos[idx * 3] = wx;
      pos[idx * 3 + 1] = y;
      pos[idx * 3 + 2] = wz;

      uvs[idx * 2] = u * 4.5;
      uvs[idx * 2 + 1] = v * 2.0;

      col[idx * 3] = cTmp.r;
      col[idx * 3 + 1] = cTmp.g;
      col[idx * 3 + 2] = cTmp.b;
    }
  }

  const gIndices: number[] = [];
  for (let iu = 0; iu < segsU; iu++) {
    for (let iv = 0; iv < segsV; iv++) {
      const a = iu * strideV + iv;
      const b = a + 1;
      const c = (iu + 1) * strideV + iv;
      const d = c + 1;
      gIndices.push(a, c, b, b, c, d);
    }
  }

  const gingivaGeo = new THREE.BufferGeometry();
  gingivaGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  gingivaGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  gingivaGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  gingivaGeo.setIndex(gIndices);
  gingivaGeo.computeVertexNormals();
  disposables.push(gingivaGeo);

  const gingivaMesh = new THREE.Mesh(gingivaGeo, gingivaMat);
  gingivaMesh.castShadow = true;
  gingivaMesh.receiveShadow = true;
  group.add(gingivaMesh);

  // =========================================================================
  // 2. ANATOMICAL HARD PALATE VAULT WITH PALATAL RUGAE & INCISIVE PAPILLA
  // =========================================================================
  const pSegsU = 44; // front (anterior behind incisors) -> back (posterior palate border)
  const pSegsV = 44; // right palatal rim -> midline raphe -> left palatal rim
  const pStride = pSegsV + 1;
  const pVerts = (pSegsU + 1) * pStride;

  const pPos = new Float32Array(pVerts * 3);
  const pUvs = new Float32Array(pVerts * 2);
  const pCol = new Float32Array(pVerts * 3);

  const cPalateBase = new THREE.Color('#ce7686');
  const cRugaeCrest = new THREE.Color('#e6a3ad');
  const cPalateDeep = new THREE.Color('#b2596c');

  for (let iu = 0; iu <= pSegsU; iu++) {
    const u = iu / pSegsU; // 0 = anterior incisive area -> 1 = posterior palatal border
    // Sample left & right palatal inner rims symmetrically, tucked seamlessly INSIDE palatal gingiva (zero gap!)
    const sAbs = 0.03 + u * (maxArchS * 0.96);
    const pR = evalMaxillaryArchPoint(-sAbs);
    const pL = evalMaxillaryArchPoint(sAbs);

    const rimOffset = 0.18 + 0.08 * smoothstep(0.25, 0.9, sAbs);
    const rx = pR.x - pR.nx * rimOffset;
    const rz = pR.z - pR.nz * rimOffset;
    const lx = pL.x - pL.nx * rimOffset;
    const lz = pL.z - pL.nz * rimOffset;

    for (let iv = 0; iv <= pSegsV; iv++) {
      const v = iv / pSegsV; // 0 = right rim -> 0.5 = midline -> 1 = left rim
      const signedMid = (v - 0.5) * 2; // -1 right .. 0 midline .. +1 left
      const midDist = Math.abs(signedMid);

      const x = rx + (lx - rx) * v;
      const zCurve = Math.sin(v * Math.PI) * 0.14 * (1 - u);
      const z = rz + (lz - rz) * v + zCurve;

      // Concave palatal vault dipping naturally below gingival collar
      const vaultDepth = (1 - midDist * midDist) * (0.28 + 0.16 * smoothstep(0.1, 0.72, u));
      let y = -0.3 - vaultDepth * 0.92;

      // Organic ASYMMETRIC Palatal Rugae (4 staggered curved fleshy folds per side — authentic human anatomy!)
      let rugaeHeight = 0;
      if (u > 0.06 && u < 0.62 && midDist > 0.04 && midDist < 0.9) {
        const sideShift = signedMid > 0 ? 0.024 : 0; // natural subtle left-right anatomical asymmetry!
        const folds: Array<{ u0: number; sweep: number; amp: number; len: number }> = [
          { u0: 0.16 + sideShift * 0.5, sweep: 0.06, amp: 0.068, len: 0.68 },
          { u0: 0.27 + sideShift, sweep: 0.09, amp: 0.078, len: 0.78 },
          { u0: 0.39 + sideShift * 0.7, sweep: 0.11, amp: 0.066, len: 0.72 },
          { u0: 0.5 + sideShift * 0.4, sweep: 0.08, amp: 0.048, len: 0.56 },
        ];
        for (const f of folds) {
          const curveU = f.u0 + f.sweep * Math.pow(midDist, 1.35) + Math.sin(midDist * 9 + f.u0 * 14) * 0.012;
          const distToRidge = Math.abs(u - curveU);
          const spanEnv = smoothstep(0.05, 0.16, midDist) * (1 - smoothstep(f.len - 0.14, f.len, midDist));
          rugaeHeight += Math.exp(-Math.pow(distToRidge / 0.022, 2)) * f.amp * spanEnv;
        }
      }

      // Sculpted teardrop Incisive Papilla directly behind central incisors 11/21
      const incisivePapilla =
        Math.exp(-(Math.pow((u - 0.085) / 0.055, 2) + Math.pow(midDist / 0.14, 2))) * 0.088;

      // Subtle midpalatal raphe ridge along midline
      const raphe =
        Math.exp(-Math.pow(midDist / 0.05, 2)) *
        smoothstep(0.12, 0.25, u) *
        (1 - smoothstep(0.86, 1.0, u)) *
        0.028;

      y += rugaeHeight + incisivePapilla + raphe;

      const postEdge = smoothstep(0.86, 1.0, u);
      y -= postEdge * 0.18;

      const idx = iu * pStride + iv;
      pPos[idx * 3] = x;
      pPos[idx * 3 + 1] = y;
      pPos[idx * 3 + 2] = z;

      pUvs[idx * 2] = v * 3.0;
      pUvs[idx * 2 + 1] = u * 3.0;

      // Paler fibrous pink over rugae & incisive papilla, deeper rosy tint inside palatal vault
      const crestHighlight = clamp((rugaeHeight + incisivePapilla) * 14.5, 0, 1);
      cTmp.copy(cPalateBase).lerp(cPalateDeep, (1 - midDist) * 0.44);
      cTmp.lerp(cRugaeCrest, crestHighlight * 0.85);
      pCol[idx * 3] = cTmp.r;
      pCol[idx * 3 + 1] = cTmp.g;
      pCol[idx * 3 + 2] = cTmp.b;
    }
  }

  const pIndices: number[] = [];
  for (let iu = 0; iu < pSegsU; iu++) {
    for (let iv = 0; iv < pSegsV; iv++) {
      const a = iu * pStride + iv;
      const b = a + 1;
      const c = (iu + 1) * pStride + iv;
      const d = c + 1;
      pIndices.push(a, b, c, b, d, c);
    }
  }

  const palateGeo = new THREE.BufferGeometry();
  palateGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  palateGeo.setAttribute('uv', new THREE.BufferAttribute(pUvs, 2));
  palateGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  palateGeo.setIndex(pIndices);
  palateGeo.computeVertexNormals();
  disposables.push(palateGeo);

  const palateMesh = new THREE.Mesh(palateGeo, gingivaMat);
  palateMesh.receiveShadow = true;
  group.add(palateMesh);

  // =========================================================================
  // 3. CLEANLY TRIMMED 3D-PRINTED DENTAL MODEL BASE (Exocad / SprintRay Aesthetic)
  // Seals the entire underside cleanly so ZERO tooth roots ever poke through!
  // =========================================================================
  const baseOutline: THREE.Vector2[] = [];
  const rimSteps = 72;
  for (let i = 0; i <= rimSteps; i++) {
    const s = -maxArchS + (i / rimSteps) * (maxArchS * 2);
    const pt = evalMaxillaryArchPoint(s);
    const localHalfBL = 0.29 + 0.14 * smoothstep(0.28, 0.95, Math.abs(s));
    const outN = localHalfBL + 0.38;
    // Shape2D lies in XY, then rotated -PI/2 around X -> (x, -z)
    baseOutline.push(new THREE.Vector2(pt.x + pt.nx * outN, -(pt.z + pt.nz * outN)));
  }
  const baseShape = new THREE.Shape(baseOutline);
  baseShape.closePath();

  const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.045,
    bevelThickness: 0.045,
    curveSegments: 32,
  });
  baseGeo.rotateX(-Math.PI / 2);

  // Matte clinical warm dental stone / 3D-printed resin cast base
  const stoneBaseMat = new THREE.MeshPhysicalMaterial({
    color: '#ece8df',
    roughness: 0.56,
    metalness: 0.0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.45,
  });
  disposables.push(baseGeo, stoneBaseMat);

  const baseMesh = new THREE.Mesh(baseGeo, stoneBaseMat);
  baseMesh.position.y = baseYFloor - 0.22;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  return { group, disposables };
}
