import * as THREE from 'three';

export type ToothKind = 'molar' | 'premolar' | 'canine' | 'incisor';
export type CadMaterialMode = 'zirconia' | 'emax' | 'wireframe' | 'heatmap';

export const VITA_SHADE_COLORS: Record<string, { label: string; hex: string; subHex: string }> = {
  BL1: { label: 'BL1', hex: '#F7F8FC', subHex: '#E8EDF5' },
  A1: { label: 'A1', hex: '#F4EFE4', subHex: '#E5DBC7' },
  A2: { label: 'A2', hex: '#EFE5D1', subHex: '#DCCBAC' },
  B2: { label: 'B2', hex: '#ECE1C7', subHex: '#D6C49E' },
};

/**
 * Generates an anatomical sculpted dental crown geometry using parametric
 * surface deformation on a high-resolution sphere for smooth organic cusps,
 * occlusal fossae, developmental grooves, and cervical finish line margins.
 */
export function createAnatomicalCrownGeometry(kind: ToothKind = 'molar'): THREE.BufferGeometry {
  const segsU = kind === 'molar' ? 64 : 44;
  const segsV = kind === 'molar' ? 48 : 34;
  const geo = new THREE.SphereGeometry(1, segsU, segsV);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const v = new THREE.Vector3();
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x;
    const ny = v.y;
    const nz = v.z;

    let x = nx;
    let y = ny;
    let z = nz;
    let heatVal = 0.35; // 0..1 thickness / occlusal contact map

    if (kind === 'molar') {
      // Rounded-square molar cross section
      const rHoriz = Math.hypot(nx, nz);
      const angle = Math.atan2(nz, nx);
      const squircle = 1 + 0.11 * Math.cos(4 * angle);

      // Cervical taper near bottom (y < -0.25), bulge at height of contour (y ~ -0.05)
      const cervicalTaper =
        ny < 0
          ? 0.78 + 0.25 * Math.cos((Math.min(1, -ny) * Math.PI) / 2.2)
          : 0.98 - 0.12 * ny * ny;

      x = nx * 1.12 * squircle * cervicalTaper;
      z = nz * 1.02 * squircle * cervicalTaper;

      if (ny > 0.15) {
        // 4 sculpted occlusal cusps + central fossa & developmental grooves
        const topFactor = Math.pow((ny - 0.15) / 0.85, 1.35);
        const cusp1 = Math.exp(-((nx - 0.45) ** 2 + (nz - 0.42) ** 2) * 5.2);
        const cusp2 = Math.exp(-((nx + 0.45) ** 2 + (nz - 0.4) ** 2) * 5.4);
        const cusp3 = Math.exp(-((nx - 0.42) ** 2 + (nz + 0.44) ** 2) * 5.0);
        const cusp4 = Math.exp(-((nx + 0.44) ** 2 + (nz + 0.42) ** 2) * 5.2);
        const cusps = (cusp1 * 1.05 + cusp2 * 0.96 + cusp3 * 0.98 + cusp4 * 0.92) * 0.38;

        // Central fossa depression & cross grooves
        const centralFossa = Math.exp(-(rHoriz * rHoriz) * 4.5) * 0.28;
        const grooveX = Math.exp(-(nz * nz) * 28) * Math.exp(-(nx * nx) * 1.6) * 0.085;
        const grooveZ = Math.exp(-(nx * nx) * 28) * Math.exp(-(nz * nz) * 1.6) * 0.085;

        y = 0.15 + (ny - 0.15) * 0.62 + topFactor * (cusps - centralFossa - grooveX - grooveZ);
        heatVal = Math.min(1, Math.max(0.05, 0.22 + cusps * 2.1 - centralFossa * 0.8));
      } else if (ny < -0.58) {
        // Clean flat-ish cervical preparation margin rim
        const t = (-ny - 0.58) / 0.42;
        y = -0.58 - t * 0.24;
        const rimPull = 1 - t * 0.16;
        x *= rimPull;
        z *= rimPull;
        heatVal = 0.82 * t + 0.12; // cervical margin alert zone
      } else {
        y = ny * 0.92;
        // Subtle buccal/lingual developmental groove on axial wall
        const wallGroove = Math.exp(-(nx * nx) * 22) * (1 - Math.abs(ny)) * 0.04;
        z -= Math.sign(nz) * wallGroove;
        heatVal = 0.25 + 0.12 * Math.abs(ny);
      }
    } else if (kind === 'premolar') {
      const cervicalTaper = ny < 0 ? 0.74 + 0.26 * (1 + ny * 0.6) : 0.95 - 0.1 * ny * ny;
      x = nx * 0.86 * cervicalTaper;
      z = nz * 0.98 * cervicalTaper;

      if (ny > 0.15) {
        const topFactor = Math.pow((ny - 0.15) / 0.85, 1.3);
        const buccalCusp = Math.exp(-((nz - 0.44) ** 2 + nx * nx * 1.4) * 5.0) * 0.42;
        const lingualCusp = Math.exp(-((nz + 0.42) ** 2 + nx * nx * 1.5) * 5.2) * 0.34;
        const groove = Math.exp(-(nz * nz) * 22) * 0.18;
        y = 0.15 + (ny - 0.15) * 0.68 + topFactor * (buccalCusp + lingualCusp - groove);
        heatVal = Math.min(1, 0.2 + (buccalCusp + lingualCusp) * 1.8);
      } else {
        y = ny * 0.96;
        heatVal = ny < -0.6 ? 0.72 : 0.3;
      }
    } else if (kind === 'canine') {
      const cervicalTaper = ny < 0 ? 0.76 + 0.24 * (1 + ny * 0.55) : 0.95 - 0.22 * ny * ny;
      x = nx * 0.82 * cervicalTaper;
      // Taper labiolingually toward incisal cusp
      const thickness = ny > 0 ? 0.82 - ny * 0.48 : 0.82;
      z = nz * thickness * cervicalTaper;
      // Prominent pointed cusp tip
      const cuspPeak = ny > 0 ? Math.exp(-(nx * nx) * 4.5) * Math.pow(ny, 1.6) * 0.32 : 0;
      y = ny * 1.12 + cuspPeak;
      // Slight labial convexity
      if (nz > 0) z += Math.exp(-(nx * nx) * 3.0) * (1 - ny * ny) * 0.08;
      heatVal = ny > 0.5 ? 0.85 : 0.32;
    } else {
      // Incisor: wide mesiodistally, thin labiolingually at incisal edge, slight lingual fossa
      const widthTaper = ny < 0 ? 0.72 + 0.28 * (1 + ny * 0.6) : 0.98 - 0.04 * ny;
      x = nx * 0.92 * widthTaper;
      const labioLingual = ny > -0.1 ? 0.68 - Math.max(0, ny) * 0.46 : 0.68 + ny * 0.18;
      z = nz * Math.max(0.18, labioLingual);
      // Slight palatal concavity + labial convexity
      if (nz < 0 && ny > 0.05) {
        z += Math.exp(-(nx * nx) * 2.5) * ny * 0.11;
      }
      if (nz > 0) {
        z += (1 - Math.abs(nx) * 0.6) * 0.06;
      }
      // Subtle rounded incisal edge flattening
      y = ny > 0.72 ? 0.72 + (ny - 0.72) * 0.42 : ny * 1.08;
      heatVal = ny > 0.6 ? 0.76 : 0.28;
    }

    pos.setXYZ(i, x, y, z);

    // Exocad-style CAD Thickness / Contact Heat Map RGB
    if (heatVal < 0.35) {
      c.setRGB(0.06, 0.52 + heatVal * 1.2, 0.95);
    } else if (heatVal < 0.65) {
      const t = (heatVal - 0.35) / 0.3;
      c.setRGB(0.08 + t * 0.86, 0.9 - t * 0.15, 0.75 - t * 0.65);
    } else {
      const t = Math.min(1, (heatVal - 0.65) / 0.35);
      c.setRGB(0.95, 0.72 - t * 0.58, 0.12 + t * 0.1);
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Precision-machined Titanium Ti-Base Abutment (Exocad Medentika-style)
 */
export function createTiBaseGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.01, -0.35),
    new THREE.Vector2(0.32, -0.35),
    new THREE.Vector2(0.36, -0.25),
    new THREE.Vector2(0.56, -0.06),
    new THREE.Vector2(0.62, 0.04),
    new THREE.Vector2(0.54, 0.08),
    new THREE.Vector2(0.45, 0.12),
    new THREE.Vector2(0.44, 0.34),
    new THREE.Vector2(0.49, 0.37),
    new THREE.Vector2(0.44, 0.41),
    new THREE.Vector2(0.42, 0.62),
    new THREE.Vector2(0.36, 0.66),
    new THREE.Vector2(0.22, 0.66),
    new THREE.Vector2(0.2, 0.32),
    new THREE.Vector2(0.01, 0.32),
  ];
  const geo = new THREE.LatheGeometry(pts, 48);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Titanium Dental Implant Fixture with machined micro-threads
 */
export function createImplantFixtureGroup(titaniumMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();

  // Tapered implant core body
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -1.65),
    new THREE.Vector2(0.22, -1.62),
    new THREE.Vector2(0.31, -1.35),
    new THREE.Vector2(0.37, -0.75),
    new THREE.Vector2(0.42, -0.18),
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.38, 0.06),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.24, -0.22),
    new THREE.Vector2(0.01, -0.22),
  ];
  const bodyGeo = new THREE.LatheGeometry(pts, 40);
  const body = new THREE.Mesh(bodyGeo, titaniumMat);
  group.add(body);

  // Precision machined thread rings
  const threadCount = 9;
  for (let i = 0; i < threadCount; i++) {
    const t = i / (threadCount - 1);
    const y = -0.26 - t * 1.2;
    const radius = 0.43 - t * 0.15;
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.042 - t * 0.01, 10, 36),
      titaniumMat
    );
    torus.rotation.x = Math.PI / 2;
    torus.rotation.y = 0.06;
    torus.position.y = y;
    group.add(torus);
  }

  return group;
}

/**
 * Miniature anodized prosthetic retention screw
 */
export function createProstheticScrewGroup(): THREE.Group {
  const group = new THREE.Group();
  const goldTiMat = new THREE.MeshPhysicalMaterial({
    color: '#d4af37',
    metalness: 0.94,
    roughness: 0.2,
    clearcoat: 0.4,
  });

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.22, 6), goldTiMat);
  head.position.y = 0.28;
  group.add(head);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.095, 0.58, 24), goldTiMat);
  shaft.position.y = -0.1;
  group.add(shaft);

  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 20), goldTiMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.16 - i * 0.055;
    group.add(ring);
  }

  return group;
}

export function buildCrownMaterial(
  mode: CadMaterialMode,
  vitaShade: string
): THREE.MeshPhysicalMaterial {
  const shade = VITA_SHADE_COLORS[vitaShade] || VITA_SHADE_COLORS.A1;

  if (mode === 'wireframe') {
    return new THREE.MeshPhysicalMaterial({
      color: '#0D5C63',
      emissive: '#094146',
      emissiveIntensity: 0.12,
      wireframe: true,
      roughness: 0.35,
      metalness: 0.1,
    });
  }

  if (mode === 'heatmap') {
    return new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.32,
      metalness: 0.04,
      clearcoat: 0.5,
      clearcoatRoughness: 0.22,
    });
  }

  if (mode === 'emax') {
    return new THREE.MeshPhysicalMaterial({
      color: shade.hex,
      roughness: 0.1,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
      reflectivity: 0.94,
      ior: 1.54,
      transmission: 0.12,
      thickness: 0.85,
      sheen: 0.3,
      sheenColor: new THREE.Color('#dfe8e8'),
    });
  }

  // Multilayer Translucent Zirconia (studio porcelain sheen)
  return new THREE.MeshPhysicalMaterial({
    color: shade.hex,
    roughness: 0.22,
    metalness: 0.02,
    clearcoat: 0.78,
    clearcoatRoughness: 0.16,
    reflectivity: 0.8,
    sheen: 0.35,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(shade.subHex),
  });
}
