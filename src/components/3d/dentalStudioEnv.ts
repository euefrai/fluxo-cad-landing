import * as THREE from 'three';

/**
 * Deterministic fast PRNG for reproducible procedural dental micro-textures
 * (enamel perikymata normal map, gingival stippling, SLA sandblasted titanium, CNC lathe marks).
 */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Converts a normalized 2D heightfield [0..1] into a crisp seamless tangent-space Normal Map.
 */
function heightfieldToNormalCanvas(
  height: Float32Array,
  size: number,
  strength: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const hL = height[y * size + xm];
      const hR = height[y * size + xp];
      const hD = height[ym * size + x];
      const hU = height[yp * size + x];

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Creates a high-contrast Dental Macro Photography Studio PMREM environment map.
 * Dual vertical twin-flash diffusers + overhead softbox + controlled dark negative-fill
 * flags produce authentic porcelain vertical catchlights and razor-sharp CNC titanium bevels.
 */
export function createDentalStudioEnvironment(renderer: THREE.WebGLRenderer): {
  envMap: THREE.Texture;
  dispose: () => void;
} {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const tempGeos: THREE.BufferGeometry[] = [];
  const tempMats: THREE.Material[] = [];

  // Neutral studio dome backdrop (slightly darker mid-tone so bright ceramic edges separate cleanly!)
  const domeGeo = new THREE.SphereGeometry(28, 32, 24);
  const domeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#c8d0d4'),
    side: THREE.BackSide,
  });
  tempGeos.push(domeGeo);
  tempMats.push(domeMat);
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  // Warm alabaster floor bounce
  const floorGeo = new THREE.PlaneGeometry(36, 36);
  const floorMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#c6bfb2') });
  tempGeos.push(floorGeo);
  tempMats.push(floorMat);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -8;
  envScene.add(floor);

  const addPanel = (
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
    rgb: [number, number, number]
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]),
      side: THREE.DoubleSide,
    });
    tempGeos.push(geo);
    tempMats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  // Twin vertical dental macro flash softboxes (iconic bilateral specular bands on glazed enamel!)
  addPanel(5.2, 12.5, [7.8, 7.5, 9.2], [0, 0, 0], [3.8, 3.74, 3.62]);
  addPanel(4.6, 11.5, [-8.2, 6.8, 8.0], [0, 0, 0], [2.85, 3.02, 3.16]);

  // Overhead clinical softbox (defines occlusal cusps, oblique ridge & fossa contrast)
  addPanel(9.5, 9.5, [0.5, 14.5, 1.2], [0, 0, 0], [2.45, 2.48, 2.52]);

  // Crisp edge rim strips (separates translucent ceramic & titanium threads from background)
  addPanel(3.8, 12.5, [-10.8, 3.8, -7.8], [0, 0, 0], [2.1, 2.65, 2.78]);
  addPanel(4.2, 11.5, [10.8, 3.5, -8.2], [0, 0, 0], [2.65, 2.22, 1.72]);

  // Deep studio negative-fill flags (creates crisp metallic contrast on Ti-Base & implant threads)
  addPanel(7.5, 16, [-12.0, 0.2, 0.5], [0, 0, 0], [0.12, 0.14, 0.16]);
  addPanel(7.5, 16, [12.0, 0.2, -1.0], [0, 0, 0], [0.14, 0.16, 0.18]);
  addPanel(16.0, 6.0, [0, -2.5, -13.0], [0, 0, 0], [0.18, 0.21, 0.24]);
  addPanel(5.5, 11.0, [0, 1.5, 13.5], [0, 0, 0], [0.22, 0.25, 0.28]);

  const rt = pmrem.fromScene(envScene, 0.028);
  const envMap = rt.texture;

  tempGeos.forEach((g) => g.dispose());
  tempMats.forEach((m) => m.dispose());
  pmrem.dispose();

  return {
    envMap,
    dispose: () => {
      rt.dispose();
    },
  };
}

let cachedEnamelTextures: {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} | null = null;

/**
 * Natural tooth enamel micro-surface tangent-space Normal Map + Roughness Map:
 * fine horizontal perikymata imbrication ridges + subtle vertical lobe shimmer
 * + organic hand-glazed ceramic micro-undulation.
 */
export function getEnamelTextures() {
  if (cachedEnamelTextures) return cachedEnamelTextures;

  const size = 512;
  const height = new Float32Array(size * size);
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);
  const rand = mulberry32(42016);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    // Authentic horizontal enamel perikymata wave spectrum
    const peri =
      Math.sin(v * Math.PI * 52) * 0.44 +
      Math.sin(v * Math.PI * 104 + 0.9) * 0.22 +
      Math.sin(v * Math.PI * 22 + 0.4) * 0.16;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Subtle organic ceramic glaze flow & vertical enamel prism bands
      const waveX = Math.sin(u * Math.PI * 6 + v * Math.PI * 4) * 0.2;
      const vertPrism = Math.sin(u * Math.PI * 16) * 0.14 + Math.sin(u * Math.PI * 34 + 1.3) * 0.07;
      const micro = (rand() - 0.5) * 0.08;

      const hVal = 0.5 + (peri + waveX + vertPrism + micro) * 0.28;
      height[y * size + x] = hVal;

      // Glossy enamel luster (roughness ~0.12..0.24)
      const rVal = Math.max(
        26,
        Math.min(92, Math.round(44 + Math.abs(peri) * 16 + (rand() - 0.5) * 10))
      );
      const idx = (y * size + x) * 4;
      rImg.data[idx] = rVal;
      rImg.data[idx + 1] = rVal;
      rImg.data[idx + 2] = rVal;
      rImg.data[idx + 3] = 255;
    }
  }
  rCtx.putImageData(rImg, 0, 0);

  const normalCanvas = heightfieldToNormalCanvas(height, size, 1.85);
  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(2, 2);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);

  cachedEnamelTextures = { normalMap, roughnessMap };
  return cachedEnamelTextures;
}

let cachedGingivaTextures: {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} | null = null;

/**
 * Healthy keratinized clinical gingiva procedural micro-textures:
 * authentic "orange-peel" stippling normal map + delicate subsurface vascular capillaries + wet salivary sheen.
 */
export function getGingivaTextures() {
  if (cachedGingivaTextures) return cachedGingivaTextures;

  const size = 512;
  const rand = mulberry32(99108);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Warm neutral tissue base (multiplied by sculpted anatomical vertex colors)
  cCtx.fillStyle = '#fbf1f0';
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#565656';
  rCtx.fillRect(0, 0, size, size);

  // Organic mucosal blotching (subsurface vascular tone variation)
  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 12 + rand() * 42;
    const warm = rand() > 0.42;
    const grad = cCtx.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, warm ? 'rgba(196, 102, 114, 0.16)' : 'rgba(255, 224, 222, 0.16)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    cCtx.fillStyle = grad;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Fine branching subsurface capillary network (authentic clinical photography detail!)
  for (let i = 0; i < 85; i++) {
    let x = rand() * size;
    let y = rand() * size;
    cCtx.lineWidth = 0.65 + rand() * 0.55;
    cCtx.strokeStyle = `rgba(176, 68, 84, ${0.09 + rand() * 0.09})`;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (rand() - 0.5) * 28;
      y += (rand() - 0.5) * 28;
      cCtx.lineTo(x, y);
    }
    cCtx.stroke();
  }

  // Heightfield for authentic attached-gingiva "orange-peel" stippling dimples
  const height = new Float32Array(size * size);
  height.fill(0.55);

  for (let i = 0; i < 2800; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 1.4 + rand() * 2.5;
    const depth = 0.14 + rand() * 0.16;
    const rCeil = Math.ceil(rad);

    for (let dy = -rCeil; dy <= rCeil; dy++) {
      const py = ((Math.floor(cy) + dy) % size + size) % size;
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        const d = Math.hypot(dx, dy) / rad;
        if (d < 1) {
          const px = ((Math.floor(cx) + dx) % size + size) % size;
          // Smooth dimple cup with subtle raised rim
          const dip = Math.cos(d * Math.PI * 0.5);
          height[py * size + px] -= dip * dip * depth;
        }
      }
    }

    rCtx.fillStyle = `rgba(110, 110, 110, ${0.14 + rand() * 0.14})`;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad * 0.85, 0, Math.PI * 2);
    rCtx.fill();
  }

  const normalCanvas = heightfieldToNormalCanvas(height, size, 3.2);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 2);

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(5, 3);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 3);

  cachedGingivaTextures = { map, normalMap, roughnessMap };
  return cachedGingivaTextures;
}

let cachedSlaTextures: {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} | null = null;

/**
 * SLA Sandblasted & Acid-Etched Grade 4/5 Titanium implant micro-grit normal & roughness maps.
 */
export function getTitaniumSlaTextures() {
  if (cachedSlaTextures) return cachedSlaTextures;

  const size = 256;
  const rand = mulberry32(77315);
  const height = new Float32Array(size * size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  for (let i = 0; i < size * size; i++) {
    const grain = rand();
    height[i] = 0.2 + grain * 0.6;
    const rVal = Math.round(122 + grain * 66);
    const idx = i * 4;
    rImg.data[idx] = rVal;
    rImg.data[idx + 1] = rVal;
    rImg.data[idx + 2] = rVal;
    rImg.data[idx + 3] = 255;
  }
  rCtx.putImageData(rImg, 0, 0);

  const normalCanvas = heightfieldToNormalCanvas(height, size, 1.35);
  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(5, 8);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 8);

  cachedSlaTextures = { normalMap, roughnessMap };
  return cachedSlaTextures;
}

let cachedMachinedTextures: {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} | null = null;

/**
 * Fine radial CNC lathe micro-turnings for anodized champagne-gold Ti-Base & prosthetic screws.
 */
export function getMachinedMetalTextures() {
  if (cachedMachinedTextures) return cachedMachinedTextures;

  const size = 256;
  const rand = mulberry32(15923);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  for (let y = 0; y < size; y++) {
    const streak = Math.sin(y * 2.1) * 11 + (rand() - 0.5) * 16;
    const bVal = Math.max(90, Math.min(165, Math.round(128 + streak)));
    const rVal = Math.max(32, Math.min(76, Math.round(48 + streak * 0.75)));
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, size, 1);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(0, y, size, 1);
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 5);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 5);

  cachedMachinedTextures = { bumpMap, roughnessMap };
  return cachedMachinedTextures;
}

let cachedPuckSideTexture: THREE.CanvasTexture | null = null;
let cachedPuckTopTexture: THREE.CanvasTexture | null = null;

/**
 * Multilayer 98.5mm presintered zirconia milling disc edge texture
 * (visible cervical-to-incisal shade layers + laser-etched rim spec).
 */
export function getZirconiaPuckSideTexture(): THREE.CanvasTexture {
  if (cachedPuckSideTexture) return cachedPuckSideTexture;

  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#f4f0e7');
  grad.addColorStop(0.28, '#ede5d5');
  grad.addColorStop(0.58, '#e3d7c1');
  grad.addColorStop(1.0, '#d5c3a6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry32(3318);
  for (let i = 0; i < 6500; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = rand() > 0.5 ? 255 : 192;
    ctx.fillStyle = `rgba(${v},${v - 5},${v - 14},0.08)`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(165, 146, 118, 0.2)';
  ctx.lineWidth = 1;
  [0.28, 0.58].forEach((frac) => {
    ctx.beginPath();
    ctx.moveTo(0, h * frac);
    ctx.lineTo(w, h * frac);
    ctx.stroke();
  });

  ctx.fillStyle = 'rgba(58, 70, 78, 0.62)';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('98.5mm · 3D PRO MULTILAYER · VITA A2 · 16mm · LOT FC-2026', 64, h * 0.52);
  ctx.fillText('98.5mm · 3D PRO MULTILAYER · VITA A2 · 16mm · LOT FC-2026', 620, h * 0.52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cachedPuckSideTexture = tex;
  return tex;
}

/**
 * Top annular face texture for the 98.5mm Multilayer Zirconia Milling Disc
 * with authentic laser-etched curved CAD/CAM spec markings & chalky presintered grain.
 */
export function getZirconiaPuckTopTexture(): THREE.CanvasTexture {
  if (cachedPuckTopTexture) return cachedPuckTopTexture;

  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2ede2';
  ctx.fillRect(0, 0, size, size);

  // Subtle chalky presintered ceramic grain
  const rand = mulberry32(8421);
  for (let i = 0; i < 9000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = rand() > 0.5 ? 255 : 210;
    ctx.fillStyle = `rgba(${v},${v - 4},${v - 10},0.12)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle concentric milling reference hairlines on outer rim
  ctx.strokeStyle = 'rgba(13, 92, 99, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
  ctx.stroke();

  // Curved laser-etched industrial disc legend on the outer zirconia shoulder
  const drawArcText = (text: string, radius: number, startAngle: number, stepRad: number) => {
    ctx.save();
    ctx.fillStyle = 'rgba(48, 62, 70, 0.62)';
    ctx.font = '600 22px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < text.length; i++) {
      const a = startAngle + i * stepRad;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  };

  drawArcText('3D PRO MULTILAYER · ZIRCONIA · 98.5x16mm · VITA A2', size * 0.422, -Math.PI * 0.88, 0.037);
  drawArcText('FLUXO CAD/CAM · SINTER 1500C · INCISAL UP ▲', size * 0.422, Math.PI * 0.16, 0.037);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedPuckTopTexture = tex;
  return tex;
}

let cachedShadowTex: THREE.CanvasTexture | null = null;

/**
 * Soft Gaussian feathered contact shadow disc for studio lightbox pedestals.
 */
export function getSoftShadowTexture(): THREE.CanvasTexture {
  if (cachedShadowTex) return cachedShadowTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(16, 32, 39, 0.28)');
  grad.addColorStop(0.35, 'rgba(16, 32, 39, 0.14)');
  grad.addColorStop(0.68, 'rgba(16, 32, 39, 0.04)');
  grad.addColorStop(1.0, 'rgba(16, 32, 39, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  cachedShadowTex = tex;
  return tex;
}
