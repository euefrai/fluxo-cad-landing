import * as THREE from 'three';
import {
  getEnamelTextures,
  getMachinedMetalTextures,
  getTitaniumSlaTextures,
} from './dentalStudioEnv';

export type ToothKind =
  | 'central_incisor'
  | 'lateral_incisor'
  | 'canine'
  | 'premolar_1'
  | 'premolar_2'
  | 'molar_1'
  | 'molar_2'
  | 'molar_3'
  | 'molar'
  | 'premolar'
  | 'incisor';

export type CadMaterialMode = 'zirconia' | 'emax' | 'wireframe' | 'heatmap';

export interface VitaShadeSpec {
  label: string;
  hex: string;
  bodyHex: string;
  cervicalHex: string;
  opalescentHex: string;
  incisalHaloHex: string;
  fissureHex: string;
  subHex: string;
}

/**
 * Calibrated VITA Classical + Bleach shade palette with authentic 4-zone stratification:
 * warm cervical dentin -> natural body -> cool bluish-grey opalescent enamel -> crisp bright incisal halo
 * + subtle warm honey-ochre fissure depth shading.
 */
export const VITA_SHADE_COLORS: Record<string, VitaShadeSpec> = {
  BL1: {
    label: 'BL1',
    hex: '#F6F7FB',
    bodyHex: '#F3F4F8',
    cervicalHex: '#E4DFD4',
    opalescentHex: '#DFEAFA',
    incisalHaloHex: '#FAFBFD',
    fissureHex: '#C5BBA8',
    subHex: '#E4EAF4',
  },
  A1: {
    label: 'A1',
    hex: '#F3EEE1',
    bodyHex: '#EFE7D6',
    cervicalHex: '#D8BE95',
    opalescentHex: '#DCE5EC',
    incisalHaloHex: '#F6F2E8',
    fissureHex: '#B29268',
    subHex: '#E4D8C1',
  },
  A2: {
    label: 'A2',
    hex: '#EDE2CB',
    bodyHex: '#E8D9BA',
    cervicalHex: '#C8A372',
    opalescentHex: '#D7DFE4',
    incisalHaloHex: '#F1E9D8',
    fissureHex: '#9C784B',
    subHex: '#D8C29F',
  },
  B2: {
    label: 'B2',
    hex: '#EAE0C4',
    bodyHex: '#E4D5B0',
    cervicalHex: '#C2A36B',
    opalescentHex: '#D8DFDF',
    incisalHaloHex: '#EFE8D4',
    fissureHex: '#977C49',
    subHex: '#D2BE93',
  },
};

function clamp(v: number, min: number, max: number) {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Distance from point (px, pz) to line segment (ax, az)-(bx, bz).
 */
function distToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-8) return Math.hypot(px - ax, pz - az);
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / lenSq, 0, 1);
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

/**
 * Computes smooth vertex normals on a periodic (segsU + 1) x (segsV + 1) grid
 * and welds normals cleanly across the u = 0 / u = segsU seam so specular
 * reflections wrap 360° with ZERO vertical crease artifact.
 */
function computeSeamlessGridNormals(
  geo: THREE.BufferGeometry,
  segsU: number,
  segsV: number
) {
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;
  const stride = segsU + 1;
  const n0 = new THREE.Vector3();
  const n1 = new THREE.Vector3();

  for (let iv = 0; iv <= segsV; iv++) {
    const i0 = iv * stride;
    const i1 = iv * stride + segsU;
    n0.fromBufferAttribute(norm, i0);
    n1.fromBufferAttribute(norm, i1);
    n0.add(n1).normalize();
    norm.setXYZ(i0, n0.x, n0.y, n0.z);
    norm.setXYZ(i1, n0.x, n0.y, n0.z);
  }
  norm.needsUpdate = true;
}

/**
 * Evaluates clinically accurate Exocad-style Occlusal Contact / Thickness RGB.
 */
function evalHeatmapColor(out: THREE.Color, heat: number) {
  const h = clamp(heat, 0, 1);
  if (h < 0.28) {
    // Deep blue -> cyan (generous clearance / axial wall)
    const t = h / 0.28;
    out.setRGB(0.06, 0.32 + t * 0.48, 0.88 + t * 0.08);
  } else if (h < 0.56) {
    // Cyan -> clinical emerald green (ideal occlusal thickness)
    const t = (h - 0.28) / 0.28;
    out.setRGB(0.06 + t * 0.12, 0.8 + t * 0.06, 0.96 - t * 0.62);
  } else if (h < 0.8) {
    // Emerald -> golden yellow (approaching occlusal contact)
    const t = (h - 0.56) / 0.24;
    out.setRGB(0.18 + t * 0.78, 0.86 - t * 0.04, 0.34 - t * 0.28);
  } else {
    // Golden yellow -> crisp crimson-red centric occlusal stop!
    const t = (h - 0.8) / 0.2;
    out.setRGB(0.96, 0.82 - t * 0.69, 0.06 + t * 0.04);
  }
}

/**
 * Maps legacy ToothKind aliases to canonical Wheeler anatomical tooth classes.
 */
function resolveCanonicalKind(kind: ToothKind) {
  if (kind === 'molar') return 'molar_1';
  if (kind === 'premolar') return 'premolar_1';
  if (kind === 'incisor') return 'central_incisor';
  return kind;
}

interface CrownBuildOptions {
  mirrorX?: boolean;
  implantEmergence?: boolean;
  highRes?: boolean;
  vitaShade?: string;
}

/**
 * Updates baked natural multilayer VITA ceramic colors (with authentic cervical chroma,
 * cool bluish-grey opalescence band, bright incisal/cuspal halo, and warm fissure staining)
 * or clinical occlusal heatmap directly on a crown geometry without rebuilding its mesh.
 */
export function applyCrownVertexShading(
  geo: THREE.BufferGeometry,
  mode: CadMaterialMode,
  vitaShade: string,
  options: { canineWarmth?: boolean } = {}
) {
  const colorAttr = geo.attributes.color as THREE.BufferAttribute | undefined;
  const metaAttr = geo.attributes.aDentalMeta as THREE.BufferAttribute | undefined;
  if (!colorAttr || !metaAttr) return;

  const shade = VITA_SHADE_COLORS[vitaShade] || VITA_SHADE_COLORS.A2;
  const cCervical = new THREE.Color(shade.cervicalHex);
  const cBody = new THREE.Color(shade.bodyHex);
  const cOpalescent = new THREE.Color(shade.opalescentHex);
  const cHalo = new THREE.Color(shade.incisalHaloHex);
  const cFissure = new THREE.Color(shade.fissureHex);

  // Real human canines are naturally ~1/2 shade warmer/richer in chroma than central incisors!
  if (options.canineWarmth) {
    cBody.lerp(cCervical, 0.24);
    cCervical.offsetHSL(0, 0.04, -0.025);
  }

  const tmp = new THREE.Color();
  const opalStrength = mode === 'emax' ? 0.68 : 0.46;

  for (let i = 0; i < colorAttr.count; i++) {
    // aDentalMeta = (hNorm [0..1], grooveDepth [0..1], occlusalHeat [0..1], ao [0..1])
    const hNorm = metaAttr.getX(i);
    const groove = metaAttr.getY(i);
    const heat = metaAttr.getZ(i);
    const ao = metaAttr.getW(i);

    if (mode === 'heatmap') {
      evalHeatmapColor(tmp, heat);
    } else {
      // 4-Zone Stratified Ceramic Optical Profile:
      // 1) Warm deeper cervical third (thin enamel over richer dentin chroma)
      // 2) Natural VITA dentin body middle third
      // 3) Subtle cool translucent opalescent band right beneath cusp/incisal crest
      // 4) Crisp bright opalescent incisal / cuspal ridge halo!
      if (hNorm < 0.38) {
        const t = smoothstep(0.02, 0.38, hNorm);
        tmp.copy(cCervical).lerp(cBody, t);
      } else {
        tmp.copy(cBody);
        const opalBand =
          smoothstep(0.62, 0.84, hNorm) * (1 - smoothstep(0.9, 0.99, hNorm) * 0.65);
        tmp.lerp(cOpalescent, opalBand * opalStrength);
        const haloEdge = smoothstep(0.91, 1.0, hNorm);
        tmp.lerp(cHalo, haloEdge * 0.58);
      }

      // Subtle warm amber-brown fissure/groove depth characterization
      if (groove > 0.01) {
        tmp.lerp(cFissure, clamp(groove * 0.84, 0, 0.82));
      }

      // Soft baked micro-ambient occlusion in cervical sulcus, interproximal & pits
      tmp.multiplyScalar(0.78 + 0.22 * ao);
    }

    colorAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  colorAttr.needsUpdate = true;
}

/**
 * Generates an anatomically accurate maxillary tooth crown based on Wheeler's Dental Anatomy.
 *
 * Canonical orientation (Quadrant 2 / Upper Left; mirrored via `mirrorX` for Quadrant 1 / Upper Right):
 *   -X = Mesial, +X = Distal
 *   +Z = Buccal / Labial, -Z = Palatal / Lingual
 *   +Y = Occlusal / Incisal, -Y = Cervical margin
 */
export function createAnatomicalCrownGeometry(
  kind: ToothKind = 'molar_1',
  options: CrownBuildOptions = {}
): THREE.BufferGeometry {
  const canonical = resolveCanonicalKind(kind);
  const mirror = Boolean(options.mirrorX);
  const implantEmergence = Boolean(options.implantEmergence);
  const highRes = Boolean(options.highRes);
  const vitaShade = options.vitaShade || 'A2';

  const isAnterior =
    canonical === 'central_incisor' ||
    canonical === 'lateral_incisor' ||
    canonical === 'canine';

  const segsU = highRes ? 112 : isAnterior ? 56 : 72;
  const segsV = highRes ? 68 : isAnterior ? 40 : 48;

  const vertCount = (segsU + 1) * (segsV + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  // Per-vertex anatomical metadata: (hNorm, grooveDepth, heat, ao)
  const dentalMeta = new Float32Array(vertCount * 4);

  const stride = segsU + 1;

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV; // 0 = cervical base -> 1 = occlusal center / incisal blade

    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta); // -1 = mesial, +1 = distal
      const sinT = Math.sin(theta); // +1 = buccal/labial, -1 = palatal/lingual

      let x = 0;
      let y = 0;
      let z = 0;
      let hNorm = v;
      let grooveDepth = 0;
      let heat = 0.25;
      let ao = 1.0;

      if (isAnterior) {
        // =========================================================================
        // ANTERIOR TEETH (Central Incisor, Lateral Incisor, Canine)
        // Smooth lofted blade — closes labiolingually into a crisp incisal edge
        // instead of collapsing to a pinched sphere pole!
        // =========================================================================
        const isCentral = canonical === 'central_incisor';
        const isLateral = canonical === 'lateral_incisor';
        const isCanine = canonical === 'canine';

        // Real Wheeler millimeter ratios (normalized ~1.0 = 10mm)
        const halfMD = isCentral ? 0.44 : isLateral ? 0.34 : 0.39;
        const crownH = isCentral ? 1.04 : isLateral ? 0.91 : 1.01;
        const halfBL = isCentral ? 0.35 : isLateral ? 0.3 : 0.41;

        const baseCapEnd = 0.08;
        const wallEnd = 0.86;

        let h = 0; // 0 at cervical CEJ -> 1 at incisal blade crest
        let bladeClose = 0; // 0 on axial wall -> 1 at incisal centerline
        let rootSink = 0;

        if (v < baseCapEnd) {
          const t = v / baseCapEnd; // 0 (bottom center) -> 1 (CEJ collar)
          h = 0;
          rootSink = 1 - t;
        } else if (v <= wallEnd) {
          h = (v - baseCapEnd) / (wallEnd - baseCapEnd);
        } else {
          h = 1;
          bladeClose = (v - wallEnd) / (1 - wallEnd);
        }

        // Mesiodistal width envelope along height h (narrower at neck, full contact width in incisal third)
        const cervicalNarrow = 0.72 + 0.28 * smoothstep(0, 0.56, h);
        // Subtle natural asymmetry: mesial outline is straighter, distal is more convex/rounded
        const isDistal = cosT > 0;
        let cornerRound = 1.0;
        if (isCentral) {
          // Sharp mesioincisal angle, softly rounded distoincisal corner
          cornerRound = isDistal
            ? 1 - 0.14 * Math.pow(smoothstep(0.68, 1.0, h), 1.8)
            : 1 - 0.045 * Math.pow(smoothstep(0.84, 1.0, h), 2.0);
        } else if (isLateral) {
          cornerRound = isDistal
            ? 1 - 0.24 * Math.pow(smoothstep(0.58, 1.0, h), 1.65)
            : 1 - 0.09 * Math.pow(smoothstep(0.76, 1.0, h), 1.8);
        } else {
          // Canine tapers gently above proximal contacts toward a natural rounded cusp ridge (NOT a spike!)
          const taperStart = isDistal ? 0.56 : 0.66;
          cornerRound = 1 - (isDistal ? 0.26 : 0.18) * Math.pow(smoothstep(taperStart, 1.0, h), 1.35);
        }

        // Subtle palatal narrowing (real incisors/canines are narrower palatally than labially!)
        const palatalNarrow = sinT < 0 ? 1 - 0.16 * (-sinT) * (1 - 0.35 * h) : 1.0;

        // Slightly squared-ovoid labial cross-section so teeth sit cleanly beside neighbors
        const mdShape = Math.sign(cosT) * Math.pow(Math.abs(cosT), 0.88);
        x = mdShape * halfMD * cervicalNarrow * cornerRound * palatalNarrow;

        // Base cap pulls smoothly inward to seal cervical root collar
        if (rootSink > 0) {
          const pull = 1 - 0.92 * Math.pow(rootSink, 1.4);
          x *= pull;
        }

        // Normalized mesiodistal coordinate [-1..1] along the face
        const nx = clamp(x / Math.max(0.05, halfMD), -1, 1);

        // Labiolingual thickness envelope along h
        let zLabial = 0;
        let zPalatal = 0;
        if (isCanine) {
          // Strong smooth labial bulge + convex cervical cingulum, tapering to rounded cusp blade
          const labialBulge = 0.72 + 0.3 * Math.sin(h * Math.PI * 0.72) - 0.58 * Math.pow(h, 1.75);
          // Prominent smooth vertical canine labial ridge slightly mesial of center
          const canineRidge = 0.22 * Math.exp(-Math.pow((nx + 0.07) / 0.44, 2)) * (1 - 0.45 * h * h);
          zLabial = halfBL * (labialBulge + canineRidge);

          const cingulum = 0.86 * Math.exp(-Math.pow((h - 0.22) / 0.24, 2));
          const lingualRidge = 0.16 * Math.exp(-Math.pow((nx + 0.05) / 0.36, 2)) * smoothstep(0.25, 0.85, h);
          const marginalRidges = 0.14 * Math.pow(Math.abs(nx), 2.0) * smoothstep(0.25, 0.9, h);
          zPalatal = -halfBL * Math.max(0.11, 0.24 + cingulum * 0.62 + lingualRidge + marginalRidges - 0.22 * h);
        } else {
          // Central & lateral incisor: authentic labial convexity with 3 clear developmental lobes
          // & distinct mesial/distal labial line angles (catches crisp twin macro softbox catchlights!)
          const labialCurve = 0.68 + 0.26 * Math.sin(h * Math.PI * 0.68) - 0.56 * Math.pow(h, 1.7);
          const lobeM = Math.exp(-Math.pow((nx + 0.58) / 0.24, 2));
          const lobeC = Math.exp(-Math.pow(nx / 0.26, 2));
          const lobeD = Math.exp(-Math.pow((nx - 0.58) / 0.24, 2));
          const devLobes = 0.082 * (lobeM * 1.05 + 0.9 * lobeC + lobeD) * smoothstep(0.14, 0.86, h);
          const facialArch = -0.11 * nx * nx;
          zLabial = halfBL * (labialCurve + devLobes + facialArch);

          // Pronounced palatal cingulum in cervical third + concave lingual fossa + marginal ridges!
          const cingulum = 0.88 * Math.exp(-Math.pow((h - 0.2) / 0.23, 2)) * (1 - 0.32 * nx * nx);
          const lingualFossa =
            0.24 *
            Math.exp(-Math.pow(nx / 0.52, 2)) *
            smoothstep(0.32, 0.58, h) *
            (1 - 0.45 * smoothstep(0.84, 1.0, h));
          const marginalRidge = 0.16 * smoothstep(0.45, 0.92, Math.abs(nx)) * smoothstep(0.25, 0.88, h);
          const basePal = 0.24 + cingulum * 0.65 - lingualFossa + marginalRidge - 0.18 * h;
          zPalatal = -halfBL * clamp(basePal, 0.08, 0.98);
        }

        // Interpolate smoothly between labial and palatal contours around perimeter
        const zCenter = (zLabial + zPalatal) * 0.5 + halfBL * 0.06 * h;
        const zSpan = sinT >= 0 ? zLabial - zCenter : zCenter - zPalatal;
        const roundPow = Math.sign(sinT) * Math.pow(Math.abs(sinT), 0.92);
        z = zCenter + roundPow * zSpan;

        if (bladeClose > 0) {
          // Smooth rounded chiseled incisal edge closure (closes Z while preserving X!)
          const zFactor = Math.cos(bladeClose * Math.PI * 0.5);
          z = zCenter + (z - zCenter) * zFactor;
        }
        if (rootSink > 0) {
          const pull = 1 - 0.92 * Math.pow(rootSink, 1.4);
          z = zCenter + (z - zCenter) * pull;
        }

        // Natural parabolic CEJ cervical line (higher cervically on facial/palatal, dipping on proximal)
        const cejY = -0.52 * crownH + 0.09 * crownH * (cosT * cosT);

        // Anatomically accurate incisal edge profile Y_top(nx)
        let topY = 0.5 * crownH;
        if (isCentral) {
          // Broad, crisp, gently arched incisal edge with subtle distal rounding
          topY -= crownH * (0.018 * nx * nx + 0.036 * Math.pow(Math.max(0, nx), 2.4));
        } else if (isLateral) {
          // Soft graceful incisal curve, rounded distoincisal corner
          topY -= crownH * (0.032 * nx * nx + 0.075 * Math.pow(Math.max(0, nx), 2.1));
        } else {
          // CANINE: Harmonious natural pentagonal cusp slopes — shorter mesial slope, longer distal slope
          // Tip sits smoothly at crownH * 0.5 (level with central incisor!), ZERO vampire spike!
          const tipX = -0.09;
          const dTip = nx - tipX;
          const slopeMag = dTip < 0 ? 0.145 : 0.21;
          // Hyperbolic smooth tip rounding so apex is an organic functional cusp tip
          const smoothDist = Math.sqrt(dTip * dTip + 0.048) - Math.sqrt(0.048);
          topY -= crownH * slopeMag * smoothDist;
        }

        if (rootSink > 0) {
          y = cejY - 0.24 * crownH * rootSink;
        } else {
          y = cejY + h * (topY - cejY) + 0.022 * crownH * Math.sin(bladeClose * Math.PI * 0.5);
        }

        // Slight natural lingual inclination of labial crown face (labial torque)
        z -= (h - 0.4) * halfBL * 0.1;

        hNorm = clamp(h * 0.92 + bladeClose * 0.08, 0, 1);
        // Subtle developmental lobe micro-shading on labial face + palatal fossa shading
        const palFossaShade =
          sinT < -0.2 ? Math.exp(-Math.pow(nx / 0.52, 2)) * smoothstep(0.32, 0.78, h) * 0.22 : 0;
        grooveDepth = palFossaShade;
        ao = 0.88 + 0.12 * smoothstep(0, 0.35, h);
        // Occlusal/incisal guidance contact sits along palatal incisal third & incisal edge
        const incisalContact =
          smoothstep(0.68, 0.98, hNorm) * (sinT < 0.2 ? 0.75 : 0.45) * (1 - 0.35 * nx * nx);
        heat = clamp(0.16 + incisalContact * 0.78, 0.08, 0.96);
      } else {
        // =========================================================================
        // POSTERIOR TEETH (Premolars 14/15/24/25 & Molars 16/17/18/26/27/28)
        // High-precision axial convergence + sculpted multi-cusp occlusal heightfield
        // with triangular ridges, oblique ridge, developmental grooves & Cusp of Carabelli!
        // =========================================================================
        const isPm1 = canonical === 'premolar_1';
        const isPm2 = canonical === 'premolar_2';
        const isPremolar = isPm1 || isPm2;
        const isM1 = canonical === 'molar_1';
        const isM2 = canonical === 'molar_2';
        const isM3 = canonical === 'molar_3';

        // Real Wheeler ratios (authentic broad maxillary molar: MD 10.5mm x BL 11.2mm x H 7.5mm!)
        const halfMD = isPremolar ? 0.38 : isM1 ? 0.56 : isM2 ? 0.5 : 0.45;
        const halfBL = isPremolar ? 0.49 : isM1 ? 0.6 : isM2 ? 0.57 : 0.5;
        const crownH = isPremolar ? 0.8 : isM1 ? 0.72 : isM2 ? 0.67 : 0.62;

        const baseCapEnd = implantEmergence ? 0.14 : 0.08;
        const wallEnd = 0.62;

        let h = 0; // 0 = CEJ -> 1 = cusp ridge perimeter
        let occR = 1; // 1 = perimeter -> 0 = central pit
        let rootSink = 0;

        if (v < baseCapEnd) {
          const t = v / baseCapEnd;
          h = 0;
          rootSink = 1 - t;
        } else if (v <= wallEnd) {
          h = (v - baseCapEnd) / (wallEnd - baseCapEnd);
          occR = 1;
        } else {
          h = 1;
          occR = 1 - (v - wallEnd) / (1 - wallEnd);
        }

        // Cross-sectional anatomical perimeter radius R(theta)
        let perimX = cosT;
        let perimZ = sinT;

        if (isPremolar) {
          // Ovoid-hexagonal premolar cross section, slightly narrower palatally
          const palTap = sinT < 0 ? 1 - 0.13 * (-sinT) : 1.0;
          const hex = 1 + 0.055 * Math.cos(4 * theta);
          perimX = cosT * hex * palTap;
          perimZ = sinT * (1 + 0.04 * Math.cos(2 * theta));
          // Subtle mesial developmental concavity (canine fossa) on 1st premolar cervical third
          if (isPm1 && cosT < -0.4 && h < 0.55) {
            perimX += 0.06 * smoothstep(-0.4, -0.95, cosT) * (1 - h / 0.55);
          }
        } else {
          // Authentic maxillary molar rounded-rhomboidal outline!
          // Acute MB (-x,+z) & DP (+x,-z) corners, obtuse DB (+x,+z) & MP (-x,-z) corners!
          const squircle = 1 + 0.095 * Math.cos(4 * theta);
          const rhomboid = isM3 ? 0.04 : isM2 ? 0.095 : 0.075;
          // (-cosT * sinT) is positive in MB (-x,+z) and DP (+x,-z) quadrants!
          const rhombFactor = 1 + rhomboid * (-cosT * sinT * 2);
          // Slight distal-palatal taper on 2nd/3rd molars (heart-shaped tendency)
          const dpTaper =
            cosT > 0 && sinT < 0
              ? 1 - (isM3 ? 0.22 : isM2 ? 0.13 : 0.045) * (cosT * -sinT)
              : 1.0;

          perimX = cosT * squircle * rhombFactor * dpTaper;
          perimZ = sinT * squircle * rhombFactor * dpTaper;

          // Distinct buccal & palatal developmental axial grooves separating MB/DB and MP/DP lobes
          // (kills any smooth "balloon" contour on molar axial walls!)
          const buccalAxGroove =
            sinT > 0.3
              ? Math.exp(-Math.pow((cosT - 0.03) / 0.16, 2)) * sinT * 0.088 * smoothstep(0.16, 0.92, h)
              : 0;
          const palAxGroove =
            sinT < -0.3
              ? Math.exp(-Math.pow((cosT - 0.14) / 0.17, 2)) * (-sinT) * 0.078 * smoothstep(0.2, 0.92, h)
              : 0;

          perimZ -= buccalAxGroove;
          perimZ += palAxGroove;

          // CUSP OF CARABELLI — authentic 5th tubercle on mesiopalatal axial wall of maxillary 1st molar #16!
          if (isM1 && cosT < 0 && sinT < 0) {
            const carabelliAng = Math.exp(-Math.pow((cosT + 0.62) / 0.3, 2) - Math.pow((sinT + 0.72) / 0.3, 2));
            const carabelliH = Math.exp(-Math.pow((h - 0.58) / 0.2, 2));
            const carabelliBump = 0.115 * carabelliAng * carabelliH;
            perimX -= carabelliBump * 0.6;
            perimZ -= carabelliBump * 0.8;
          }
        }

        // Axial wall emergence profile (broad anatomical molar silhouette — NOT pear-shaped!):
        // Smooth concave-to-convex emergence from Ti-Base collar -> broad contour -> gentle occlusal taper!
        let axialScale = 1.0;
        if (implantEmergence) {
          const collarToContour = smoothstep(0.0, 0.48, h);
          const occlusalConverge = smoothstep(0.52, 1.0, h);
          axialScale = 0.62 + 0.41 * Math.pow(collarToContour, 0.82) - 0.13 * Math.pow(occlusalConverge, 1.35);
        } else {
          const contourPos = sinT > 0 ? 0.4 : 0.5;
          const up = smoothstep(0, contourPos, h);
          const down = smoothstep(contourPos, 1.0, h);
          axialScale = 0.76 + 0.27 * up - 0.13 * Math.pow(down, 1.3);
        }

        // Final normalized occlusal coordinates (ox, oz) inside [-1, 1]
        const ox = perimX * occR;
        const oz = perimZ * occR;

        x = ox * halfMD * axialScale;
        z = oz * halfBL * axialScale;

        // Seal cervical underside (for implant crown: crisp horizontal seating bevel + internal recess)
        if (rootSink > 0) {
          if (implantEmergence) {
            // Crisp chamfer finish line then taper cleanly inward to match Ti-Base chimney bore
            const pull = 1 - 0.58 * smoothstep(0, 1, rootSink);
            x *= pull;
            z *= pull;
          } else {
            const pull = 1 - 0.85 * Math.pow(rootSink, 1.3);
            x *= pull;
            z *= pull;
          }
        }

        // =========================================================================
        // OCCLUSAL ANATOMICAL HEIGHTFIELD (Cusps, Triangular Ridges, Oblique Ridge,
        // Marginal Ridges, Central/Triangular Fossae & Sharp Developmental Grooves)
        // =========================================================================
        let occElevation = 0;
        let occGroove = 0;
        let occContact = 0;

        const blendOcc = v > wallEnd ? 1.0 : smoothstep(0.76, 1.0, h);

        if (blendOcc > 0.001) {
          if (isPremolar) {
            // Buccal cusp (taller on 1st premolar) + Palatal cusp (shifted slightly mesially!)
            const bCusp = Math.exp(-(ox * ox * 2.4 + Math.pow(oz - 0.62, 2) * 4.2)) * (isPm1 ? 0.27 : 0.23);
            const pCusp =
              Math.exp(-(Math.pow(ox + 0.08, 2) * 2.6 + Math.pow(oz + 0.58, 2) * 4.4)) *
              (isPm1 ? 0.21 : 0.22);

            // Buccal & palatal triangular ridges descending toward central groove
            const bRidge =
              Math.exp(-Math.pow(ox / 0.28, 2)) *
              smoothstep(0.06, 0.56, oz) *
              (1 - smoothstep(0.56, 0.95, oz)) *
              0.085;
            const pRidge =
              Math.exp(-Math.pow((ox + 0.07) / 0.28, 2)) *
              smoothstep(-0.06, -0.52, oz) *
              (1 - smoothstep(-0.52, -0.92, oz)) *
              0.075;

            // Mesial & distal marginal ridges
            const mRidge = Math.exp(-Math.pow((ox + 0.76) / 0.2, 2)) * Math.exp(-oz * oz * 2.4) * 0.12;
            const dRidge = Math.exp(-Math.pow((ox - 0.76) / 0.2, 2)) * Math.exp(-oz * oz * 2.4) * 0.11;

            // Crisp central developmental groove + mesial & distal triangular pits
            const dCentral = distToSegment(ox, oz, -0.54, -0.02, 0.54, -0.02);
            const centralGroove = Math.exp(-Math.pow(dCentral / 0.11, 2)) * 0.145;
            const mPit = Math.exp(-(Math.pow(ox + 0.48, 2) + Math.pow(oz + 0.02, 2)) * 18) * 0.08;
            const dPit = Math.exp(-(Math.pow(ox - 0.48, 2) + Math.pow(oz + 0.02, 2)) * 18) * 0.075;
            const fossaBowl = Math.exp(-(ox * ox * 1.9 + oz * oz * 3.8)) * 0.12;

            occGroove = clamp((centralGroove + mPit + dPit) * 5.2, 0, 1);
            occElevation = bCusp + pCusp + bRidge + pRidge + mRidge + dRidge - fossaBowl - centralGroove - mPit - dPit;

            // Centric occlusal stops on palatal cusp tip & marginal ridges
            const stop1 = Math.exp(-(Math.pow(ox + 0.08, 2) + Math.pow(oz + 0.52, 2)) * 24);
            const stop2 = Math.exp(-(Math.pow(ox + 0.68, 2) + Math.pow(oz, 2)) * 24);
            const stop3 = Math.exp(-(Math.pow(ox - 0.68, 2) + Math.pow(oz, 2)) * 24);
            occContact = clamp(0.28 + (bCusp + pCusp) * 1.65 + (stop1 + stop2 * 0.8 + stop3 * 0.8) * 0.55, 0, 1);
          } else {
            // MAXILLARY MOLAR (1st Molar #16 / 2nd / 3rd) — Sculpted Wheeler 4-cusp + Oblique Ridge anatomy!
            const mpCusp = Math.exp(-(Math.pow(ox + 0.44, 2) * 2.5 + Math.pow(oz + 0.52, 2) * 2.9)) * 0.34;
            const mbCusp = Math.exp(-(Math.pow(ox + 0.52, 2) * 2.8 + Math.pow(oz - 0.54, 2) * 3.1)) * 0.31;
            const dbCusp = Math.exp(-(Math.pow(ox - 0.49, 2) * 3.1 + Math.pow(oz - 0.5, 2) * 3.3)) * 0.28;
            const dpScale = isM3 ? 0.12 : isM2 ? 0.18 : 0.24;
            const dpCusp = Math.exp(-(Math.pow(ox - 0.49, 2) * 3.5 + Math.pow(oz + 0.48, 2) * 3.6)) * dpScale;

            // Triangular ridges descending from each cusp peak toward the central fossa
            const rMB = Math.exp(-Math.pow(distToSegment(ox, oz, -0.5, 0.52, -0.14, 0.12) / 0.18, 2)) * 0.1;
            const rDB = Math.exp(-Math.pow(distToSegment(ox, oz, 0.48, 0.48, 0.14, 0.1) / 0.17, 2)) * 0.09;
            const rMP = Math.exp(-Math.pow(distToSegment(ox, oz, -0.42, -0.5, -0.06, -0.1) / 0.2, 2)) * 0.11;
            const rDP = Math.exp(-Math.pow(distToSegment(ox, oz, 0.48, -0.46, 0.22, -0.22) / 0.16, 2)) * (isM3 ? 0.035 : 0.075);

            // OBLIQUE RIDGE — unmistakable anatomical landmark of Maxillary 1st Molar (MP -> DB)!
            const dOblique = distToSegment(ox, oz, -0.38, -0.46, 0.44, 0.44);
            const obliqueRidge = Math.exp(-Math.pow(dOblique / 0.19, 2)) * (isM3 ? 0.06 : 0.145);

            // Mesial & Distal Marginal Ridges enclosing the occlusal table
            const mMarginal = Math.exp(-Math.pow((ox + 0.84) / 0.17, 2)) * Math.exp(-oz * oz * 2.1) * 0.155;
            const dMarginal = Math.exp(-Math.pow((ox - 0.82) / 0.17, 2)) * Math.exp(-oz * oz * 2.3) * 0.135;

            // Deep Central fossa + Mesial & Distal triangular fossae
            const centralFossa = Math.exp(-(Math.pow(ox + 0.1, 2) * 3.6 + Math.pow(oz - 0.02, 2) * 4.2)) * 0.22;
            const mesialFossa = Math.exp(-(Math.pow(ox + 0.58, 2) * 8.0 + Math.pow(oz - 0.02, 2) * 7.0)) * 0.115;
            const distalFossa = Math.exp(-(Math.pow(ox - 0.48, 2) * 9.0 + Math.pow(oz + 0.12, 2) * 8.0)) * 0.105;

            // Sharp V-profile developmental grooves (Central, Buccal, Distal Oblique, Palatal)
            const gCentral = Math.exp(-Math.pow(distToSegment(ox, oz, -0.64, 0.03, 0.1, -0.02) / 0.076, 2)) * 0.16;
            const gBuccal = Math.exp(-Math.pow(distToSegment(ox, oz, -0.06, 0.02, 0.02, 0.9) / 0.072, 2)) * 0.145;
            const gDistOblique = Math.exp(-Math.pow(distToSegment(ox, oz, 0.12, -0.18, 0.64, 0.02) / 0.072, 2)) * 0.14;
            const gPalatal = Math.exp(-Math.pow(distToSegment(ox, oz, 0.16, -0.16, 0.16, -0.9) / 0.072, 2)) * 0.135;
            // Delicate supplemental secondary grooves for hyper-realistic lab wax-up detail
            const gSupp1 = Math.exp(-Math.pow(distToSegment(ox, oz, -0.52, 0.04, -0.64, 0.36) / 0.06, 2)) * 0.06;
            const gSupp2 = Math.exp(-Math.pow(distToSegment(ox, oz, -0.52, 0.04, -0.62, -0.32) / 0.06, 2)) * 0.06;

            const totalGroove = gCentral + gBuccal + gDistOblique + gPalatal + gSupp1 + gSupp2;
            const totalFossa = centralFossa + mesialFossa + distalFossa;

            occGroove = clamp((totalGroove * 5.8 + totalFossa * 2.5) * smoothstep(0.05, 0.4, 1 - occR * 0.65), 0, 1);
            occElevation =
              mpCusp +
              mbCusp +
              dbCusp +
              dpCusp +
              rMB +
              rDB +
              rMP +
              rDP +
              obliqueRidge +
              mMarginal +
              dMarginal -
              totalFossa -
              totalGroove;

            // Authentic tripod centric occlusal stops (functional MP cusp inner incline, central fossa, marginal ridges)
            const stopMP = Math.exp(-(Math.pow(ox + 0.32, 2) + Math.pow(oz + 0.38, 2)) * 22);
            const stopMB = Math.exp(-(Math.pow(ox + 0.38, 2) + Math.pow(oz - 0.38, 2)) * 24);
            const stopObl = Math.exp(-(Math.pow(ox - 0.18, 2) + Math.pow(oz - 0.18, 2)) * 26);
            const stopMR = Math.exp(-(Math.pow(ox + 0.74, 2) + Math.pow(oz - 0.02, 2)) * 28);
            const stopDP = Math.exp(-(Math.pow(ox - 0.36, 2) + Math.pow(oz + 0.34, 2)) * 26);
            occContact = clamp(
              0.24 +
                (mpCusp + mbCusp + dbCusp + dpCusp) * 1.35 +
                (stopMP + stopMB * 0.92 + stopObl * 0.88 + stopMR * 0.82 + stopDP * 0.72) * 0.52 -
                totalGroove * 1.4,
              0.08,
              0.99
            );
          }
        }

        // Smooth natural CEJ line + occlusal height
        const cejY = -0.48 * crownH + (implantEmergence ? 0 : 0.045 * crownH * cosT * cosT);
        const topBaseY = 0.34 * crownH;

        if (rootSink > 0) {
          y = implantEmergence
            ? cejY - 0.06 * crownH * smoothstep(0, 0.4, rootSink) + 0.08 * crownH * smoothstep(0.45, 1, rootSink)
            : cejY - 0.2 * crownH * rootSink;
        } else if (v <= wallEnd) {
          y = cejY + h * (topBaseY - cejY) + blendOcc * occElevation * crownH * 0.85;
        } else {
          // Smooth gentle dome onto occlusal surface
          const tableDrop = 0.05 * crownH * Math.pow(1 - occR, 1.4);
          y = topBaseY - tableDrop + occElevation * crownH;
        }

        hNorm = clamp(v <= wallEnd ? h * 0.8 : 0.8 + (1 - occR) * 0.2, 0, 1);
        // Cusp tips sit high on hNorm -> catch pearlescent enamel highlight!
        if (occElevation > 0.08) {
          hNorm = clamp(hNorm + occElevation * 0.65, 0, 1);
        }
        grooveDepth = blendOcc * occGroove;
        ao = clamp(0.84 + 0.16 * smoothstep(0, 0.32, h) - grooveDepth * 0.14, 0.68, 1.0);
        heat = v > wallEnd ? occContact : clamp(0.14 + h * 0.26 + blendOcc * occContact * 0.3, 0.08, 0.95);
      }

      if (mirror) {
        x = -x;
      }

      const idx = iv * stride + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;

      dentalMeta[idx * 4] = hNorm;
      dentalMeta[idx * 4 + 1] = grooveDepth;
      dentalMeta[idx * 4 + 2] = heat;
      dentalMeta[idx * 4 + 3] = ao;
    }
  }

  // Build watertight triangle index buffer (flipping winding if mirrored!)
  const indices: number[] = [];
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      if (!mirror) {
        indices.push(a, c, b);
        indices.push(b, c, d);
      } else {
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aDentalMeta', new THREE.BufferAttribute(dentalMeta, 4));
  geo.setIndex(indices);

  computeSeamlessGridNormals(geo, segsU, segsV);
  applyCrownVertexShading(geo, 'zirconia', vitaShade);

  return geo;
}

/**
 * Seamless analytical LatheGeometry builder.
 * Eliminates the classic Three.js LatheGeometry vertical dark seam artifact on shiny metals,
 * while preserving crisp CNC machined chamfers where consecutive profile points share radius/y.
 */
function createSeamlessLatheGeometry(
  profile: Array<{ r: number; y: number; sharp?: boolean }>,
  segments = 64
): THREE.BufferGeometry {
  // Expand sharp corners into split rings so CNC bevels stay razor sharp while curved collars stay glassy smooth
  const rings: Array<{ r: number; y: number; nr: number; ny: number }> = [];

  for (let i = 0; i < profile.length; i++) {
    const cur = profile[i];
    const prev = i > 0 ? profile[i - 1] : null;
    const next = i < profile.length - 1 ? profile[i + 1] : null;

    const segNormal = (a: { r: number; y: number }, b: { r: number; y: number }) => {
      const dr = b.r - a.r;
      const dy = b.y - a.y;
      const len = Math.hypot(dr, dy) || 1;
      // Outward right-hand normal for bottom-to-top profile
      return { nr: dy / len, ny: -dr / len };
    };

    if (cur.sharp && prev && next) {
      const n1 = segNormal(prev, cur);
      const n2 = segNormal(cur, next);
      rings.push({ r: cur.r, y: cur.y, nr: n1.nr, ny: n1.ny });
      rings.push({ r: cur.r, y: cur.y, nr: n2.nr, ny: n2.ny });
    } else if (prev && next) {
      const n1 = segNormal(prev, cur);
      const n2 = segNormal(cur, next);
      const nr = n1.nr + n2.nr;
      const ny = n1.ny + n2.ny;
      const len = Math.hypot(nr, ny) || 1;
      rings.push({ r: cur.r, y: cur.y, nr: nr / len, ny: ny / len });
    } else if (next) {
      const n = segNormal(cur, next);
      rings.push({ r: cur.r, y: cur.y, nr: n.nr, ny: n.ny });
    } else if (prev) {
      const n = segNormal(prev, cur);
      rings.push({ r: cur.r, y: cur.y, nr: n.nr, ny: n.ny });
    }
  }

  const rowCount = rings.length;
  const stride = segments + 1;
  const positions = new Float32Array(rowCount * stride * 3);
  const normals = new Float32Array(rowCount * stride * 3);
  const uvs = new Float32Array(rowCount * stride * 2);

  for (let ir = 0; ir < rowCount; ir++) {
    const ring = rings[ir];
    const v = ir / Math.max(1, rowCount - 1);
    for (let iu = 0; iu <= segments; iu++) {
      const u = iu / segments;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const idx = ir * stride + iu;

      positions[idx * 3] = ring.r * ca;
      positions[idx * 3 + 1] = ring.y;
      positions[idx * 3 + 2] = ring.r * sa;

      normals[idx * 3] = ring.nr * ca;
      normals[idx * 3 + 1] = ring.ny;
      normals[idx * 3 + 2] = ring.nr * sa;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  const indices: number[] = [];
  for (let ir = 0; ir < rowCount - 1; ir++) {
    for (let iu = 0; iu < segments; iu++) {
      const a = ir * stride + iu;
      const b = a + 1;
      const c = (ir + 1) * stride + iu;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Precision CNC-machined Champagne-Gold Anodized Ti-Base Abutment (Straumann Variobase / Medentika style).
 * Zero vertical seam artifact, concave transmucosal gingival collar, crisp cementation shelf,
 * micro-retention bonding grooves, anti-rotational hex base & hollow screw channel.
 */
export function createTiBaseGeometry(): THREE.BufferGeometry {
  const profile: Array<{ r: number; y: number; sharp?: boolean }> = [
    // Lower conical Morse-taper engagement base
    { r: 0.14, y: -0.34, sharp: true },
    { r: 0.23, y: -0.34, sharp: true },
    { r: 0.28, y: -0.15, sharp: true },
    // Concave polished gingival emergence collar (soft-tissue friendly profile)
    { r: 0.31, y: -0.1, sharp: true },
    { r: 0.36, y: -0.05 },
    { r: 0.42, y: 0.01 },
    { r: 0.47, y: 0.07 },
    { r: 0.485, y: 0.12, sharp: true },
    // Crisp horizontal crown cementation shoulder (finish line shelf!)
    { r: 0.46, y: 0.145, sharp: true },
    { r: 0.345, y: 0.15, sharp: true },
    // Bonding chimney with 3 CNC micro-retention grooves
    { r: 0.342, y: 0.24, sharp: true },
    { r: 0.318, y: 0.255, sharp: true },
    { r: 0.342, y: 0.27, sharp: true },
    { r: 0.34, y: 0.35, sharp: true },
    { r: 0.316, y: 0.365, sharp: true },
    { r: 0.34, y: 0.38, sharp: true },
    { r: 0.338, y: 0.46, sharp: true },
    { r: 0.314, y: 0.475, sharp: true },
    { r: 0.336, y: 0.49, sharp: true },
    // Beveled occlusal chimney rim
    { r: 0.332, y: 0.59, sharp: true },
    { r: 0.3, y: 0.63, sharp: true },
    { r: 0.185, y: 0.63, sharp: true },
    // Internal hollow prosthetic screw channel
    { r: 0.175, y: 0.59, sharp: true },
    { r: 0.175, y: 0.02, sharp: true },
    { r: 0.12, y: -0.04, sharp: true },
    { r: 0.12, y: -0.34, sharp: true },
  ];

  return createSeamlessLatheGeometry(profile, 72);
}

/**
 * Generates a continuous helical threaded dental implant body (Straumann BLT / Neodent Grand Morse style)
 * with reverse-buttress self-tapping threads, 3 apical helical bone-cutting flutes, and atraumatic apex.
 */
function createHelicalImplantBodyGeometry(): THREE.BufferGeometry {
  const segsU = 96;
  const segsV = 160;
  const stride = segsU + 1;
  const vertCount = (segsU + 1) * (segsV + 1);

  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  const yBottom = -1.62;
  const yTop = -0.14;
  const totalH = yTop - yBottom;
  const numTurns = 8.5;

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV; // 0 = apex center -> 1 = coronal SLA junction
    const y = yBottom + v * totalH;

    // Rounded atraumatic apex -> conical root-form core
    let rCore: number;
    if (v < 0.06) {
      const t = v / 0.06;
      rCore = 0.01 + 0.2 * Math.sin(t * Math.PI * 0.5);
    } else {
      const t = (v - 0.06) / 0.94;
      rCore = 0.21 + 0.145 * Math.pow(t, 0.85);
    }

    // Thread envelope fades smoothly at apex and at coronal machined junction
    const threadEnv = smoothstep(0.065, 0.16, v) * (1 - smoothstep(0.9, 0.99, v));
    // Apical self-tapping bone-cutting flutes on lower 38% of fixture
    const fluteEnv = smoothstep(0.08, 0.15, v) * (1 - smoothstep(0.32, 0.44, v));

    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU;
      const theta = u * Math.PI * 2;

      // Continuous spiral thread phase (true helical screw — NOT stacked flat rings!)
      const rawPhase = ((v * numTurns - u) % 1 + 1) % 1;

      // Asymmetric reverse-buttress profile (sharp coronal load-bearing shelf + sloped apical flank)
      let threadProfile = 0;
      if (rawPhase < 0.22) {
        // Steep load-bearing coronal flank
        threadProfile = smoothstep(0.0, 0.22, rawPhase);
      } else if (rawPhase < 0.34) {
        // Precision flattened micro-crest
        threadProfile = 1.0;
      } else if (rawPhase < 0.72) {
        // Sloped apical self-tapping flank
        threadProfile = 1.0 - smoothstep(0.34, 0.72, rawPhase);
      } else {
        // Smooth concave inter-thread root valley
        threadProfile = 0;
      }

      const threadDepth = (0.048 + 0.014 * (1 - v)) * threadEnv;
      let r = rCore + threadProfile * threadDepth;

      // 3 helical apical bone-cutting flutes carved sharply into the apical threads
      if (fluteEnv > 0.001) {
        const flutePhase = Math.cos(3 * (theta + v * 2.2));
        const fluteCut = smoothstep(0.58, 0.97, flutePhase) * fluteEnv;
        r -= fluteCut * 0.078;
      }

      const idx = iv * stride + iu;
      positions[idx * 3] = Math.cos(theta) * r;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = Math.sin(theta) * r;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  const indices: number[] = [];
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  computeSeamlessGridNormals(geo, segsU, segsV);
  return geo;
}

/**
 * Complete CNC Champagne-Gold Anodized Ti-Base Abutment Assembly:
 * - Seamless concave transmucosal collar + horizontal cementation shelf + 3 retention grooves
 * - Visible 6-flat anti-rotational internal hex connection at bottom cone (Straumann / Neodent style)
 * - Precision laser-etched indexing flat & dark internal prosthetic screw bore!
 */
export function createTiBaseGroup(overrideMat?: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const tiMat = overrideMat || buildTiBaseMaterial();

  const mainMesh = new THREE.Mesh(createTiBaseGeometry(), tiMat);
  mainMesh.castShadow = true;
  mainMesh.receiveShadow = true;
  group.add(mainMesh);

  // Machined 6-flat anti-rotational prosthetic hex engagement lobes at bottom Morse cone
  const hexMat = new THREE.MeshPhysicalMaterial({
    color: '#c29c59',
    metalness: 0.94,
    roughness: 0.16,
    clearcoat: 0.35,
  });
  const antiRotHex = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.225, 0.15, 6), hexMat);
  antiRotHex.position.y = -0.25;
  group.add(antiRotHex);

  // Subtle dark machined internal screw channel shadow
  const boreMat = new THREE.MeshStandardMaterial({
    color: '#23201b',
    metalness: 0.75,
    roughness: 0.5,
  });
  const boreInner = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.45, 24, 1, true), boreMat);
  boreInner.position.y = 0.36;
  group.add(boreInner);

  return group;
}

/**
 * Medical-Grade Titanium Dental Implant Fixture:
 * - Acid-etched SLA sandblasted helical threaded root-form body + 3 deep apical cutting flutes
 * - Bright polished CNC machined micro-threaded cervical collar + platform-switching bevel
 * - Recessed internal Morse-taper / hex connection socket
 */
export function createImplantFixtureGroup(overrideMat?: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const slaTex = getTitaniumSlaTextures();
  const machTex = getMachinedMetalTextures();

  const slaMat =
    overrideMat ||
    new THREE.MeshPhysicalMaterial({
      color: '#8f9aa3',
      metalness: 0.84,
      roughness: 0.52,
      normalMap: slaTex.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: slaTex.roughnessMap,
      clearcoat: 0.06,
    });

  const machinedNeckMat = new THREE.MeshPhysicalMaterial({
    color: '#d2dbe0',
    metalness: 0.96,
    roughness: 0.14,
    bumpMap: machTex.bumpMap,
    bumpScale: 0.002,
    roughnessMap: machTex.roughnessMap,
    clearcoat: 0.38,
    clearcoatRoughness: 0.12,
  });

  const internalBoreMat = new THREE.MeshStandardMaterial({
    color: '#252e34',
    metalness: 0.8,
    roughness: 0.45,
  });

  // 1. SLA Helical Threaded Body
  const bodyGeo = createHelicalImplantBodyGeometry();
  const bodyMesh = new THREE.Mesh(bodyGeo, slaMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // 2. Machined Coronal Micro-Threaded Collar + Platform Switching Bevel
  const neckProfile: Array<{ r: number; y: number; sharp?: boolean }> = [
    { r: 0.355, y: -0.155, sharp: true },
    { r: 0.382, y: -0.14, sharp: true },
    { r: 0.398, y: -0.115 },
    { r: 0.384, y: -0.095 },
    { r: 0.402, y: -0.075 },
    { r: 0.388, y: -0.055 },
    { r: 0.406, y: -0.032 },
    { r: 0.41, y: 0.015, sharp: true },
    // Precision platform-switching coronal bevel
    { r: 0.365, y: 0.055, sharp: true },
    { r: 0.255, y: 0.055, sharp: true },
    // Conical Morse taper socket wall
    { r: 0.21, y: -0.16, sharp: true },
  ];
  const neckGeo = createSeamlessLatheGeometry(neckProfile, 72);
  const neckMesh = new THREE.Mesh(neckGeo, machinedNeckMat);
  neckMesh.castShadow = true;
  neckMesh.receiveShadow = true;
  group.add(neckMesh);

  // 3. Dark internal anti-rotational hex recess floor
  const boreCap = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.18, 0.06, 6), internalBoreMat);
  boreCap.position.y = -0.15;
  group.add(boreCap);

  return group;
}

/**
 * Precision CNC-machined Prosthetic Retention Screw (Anodized Grade 5 Titanium)
 * with tapered seating cone, recessed 6-lobe star/hex drive socket, and continuous helical M1.6 threads.
 */
export function createProstheticScrewGroup(): THREE.Group {
  const group = new THREE.Group();
  const machTex = getMachinedMetalTextures();

  const screwMat = new THREE.MeshPhysicalMaterial({
    color: '#c8a35a',
    metalness: 0.94,
    roughness: 0.18,
    bumpMap: machTex.bumpMap,
    bumpScale: 0.002,
    clearcoat: 0.38,
    clearcoatRoughness: 0.12,
  });

  const socketMat = new THREE.MeshStandardMaterial({
    color: '#3c3120',
    metalness: 0.82,
    roughness: 0.42,
  });

  // Head + seating bevel + polished shank (seamless lathe!)
  const headShankProfile: Array<{ r: number; y: number; sharp?: boolean }> = [
    { r: 0.005, y: -0.44, sharp: true },
    { r: 0.068, y: -0.42, sharp: true },
    { r: 0.078, y: -0.12, sharp: true },
    { r: 0.088, y: 0.09, sharp: true },
    // Conical prosthetic seating bevel
    { r: 0.145, y: 0.17, sharp: true },
    { r: 0.155, y: 0.29, sharp: true },
    { r: 0.142, y: 0.31, sharp: true },
    { r: 0.088, y: 0.31, sharp: true },
    { r: 0.082, y: 0.19, sharp: true },
    { r: 0.005, y: 0.19, sharp: true },
  ];
  const bodyMesh = new THREE.Mesh(createSeamlessLatheGeometry(headShankProfile, 48), screwMat);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  // Recessed internal hex drive socket shadow
  const hexDrive = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.09, 6), socketMat);
  hexDrive.position.y = 0.23;
  group.add(hexDrive);

  // Continuous helical M1.6 micro-threads on lower shaft
  const segsU = 48;
  const segsV = 64;
  const stride = segsU + 1;
  const pos = new Float32Array((segsU + 1) * (segsV + 1) * 3);
  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV;
    const y = -0.41 + v * 0.28;
    const env = smoothstep(0, 0.12, v) * (1 - smoothstep(0.88, 1, v));
    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU;
      const a = u * Math.PI * 2;
      const ph = ((v * 7.5 - u) % 1 + 1) % 1;
      const ridge = 1 - Math.abs(ph * 2 - 1);
      const r = 0.076 + Math.pow(ridge, 1.4) * 0.024 * env;
      const idx = iv * stride + iu;
      pos[idx * 3] = Math.cos(a) * r;
      pos[idx * 3 + 1] = y;
      pos[idx * 3 + 2] = Math.sin(a) * r;
    }
  }
  const idxArr: number[] = [];
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      idxArr.push(a, c, b, b, c, d);
    }
  }
  const threadGeo = new THREE.BufferGeometry();
  threadGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  threadGeo.setIndex(idxArr);
  computeSeamlessGridNormals(threadGeo, segsU, segsV);
  const threadMesh = new THREE.Mesh(threadGeo, screwMat);
  group.add(threadMesh);

  return group;
}

/**
 * Creates a champagne-gold CNC anodized Ti-Base material with micro-turned lathe finish.
 */
export function buildTiBaseMaterial(): THREE.MeshPhysicalMaterial {
  const machTex = getMachinedMetalTextures();
  return new THREE.MeshPhysicalMaterial({
    color: '#d2ae6d',
    metalness: 0.92,
    roughness: 0.2,
    bumpMap: machTex.bumpMap,
    bumpScale: 0.0022,
    roughnessMap: machTex.roughnessMap,
    clearcoat: 0.32,
    clearcoatRoughness: 0.14,
  });
}

/**
 * Builds physically calibrated ceramic / Exocad CAD crown materials.
 * Uses vertex colors for multilayer cervical-body-incisal stratification and
 * procedural enamel perikymata bump/roughness maps for authentic porcelain luster!
 */
export function buildCrownMaterial(
  mode: CadMaterialMode,
  vitaShade: string
): THREE.MeshPhysicalMaterial {
  const shade = VITA_SHADE_COLORS[vitaShade] || VITA_SHADE_COLORS.A2;
  const enamelTex = getEnamelTextures();

  if (mode === 'wireframe') {
    return new THREE.MeshPhysicalMaterial({
      color: '#0D5C63',
      emissive: '#094146',
      emissiveIntensity: 0.14,
      wireframe: true,
      roughness: 0.35,
      metalness: 0.1,
    });
  }

  if (mode === 'heatmap') {
    return new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.3,
      metalness: 0.02,
      clearcoat: 0.55,
      clearcoatRoughness: 0.2,
    });
  }

  if (mode === 'emax') {
    // IPS e.max Lithium Disilicate: deep glazed translucency, high vitreous gloss, opalescent sheen
    return new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.11,
      metalness: 0.0,
      normalMap: enamelTex.normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: enamelTex.roughnessMap,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      ior: 1.56,
      reflectivity: 0.94,
      transmission: 0.15,
      thickness: 0.92,
      attenuationColor: new THREE.Color(shade.cervicalHex),
      attenuationDistance: 1.75,
      sheen: 0.4,
      sheenRoughness: 0.34,
      sheenColor: new THREE.Color('#dce9f4'),
    });
  }

  // Multilayer High-Translucency Zirconia (3D Pro Multilayer hand-glazed porcelain finish)
  return new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.17,
    metalness: 0.0,
    normalMap: enamelTex.normalMap,
    normalScale: new THREE.Vector2(0.26, 0.26),
    roughnessMap: enamelTex.roughnessMap,
    clearcoat: 0.92,
    clearcoatRoughness: 0.09,
    ior: 1.62,
    reflectivity: 0.86,
    sheen: 0.3,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color(shade.subHex),
  });
}
