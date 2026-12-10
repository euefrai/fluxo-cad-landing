import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Box,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  Layers,
  MessageCircle,
  MousePointerClick,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { buildWhatsappUrl, DENTAL_3D_SERVICES } from '@/data/fluxoData';
import {
  buildCrownMaterial,
  createAnatomicalCrownGeometry,
  createImplantFixtureGroup,
  createProstheticScrewGroup,
  createTiBaseGeometry,
  VITA_SHADE_COLORS,
  type ToothKind,
} from './dentalGeometry';

type LabMode = 'odontograma' | 'fresagem' | 'implante';

interface ArchToothSpec {
  fdi: number;
  kind: ToothKind;
  angle: number; // radians along arch (-PI/2 .. +PI/2)
  scale: [number, number, number];
}

const UPPER_ARCH_SPECS: ArchToothSpec[] = [
  // Upper Right (18 -> 11)
  { fdi: 18, kind: 'molar', angle: -1.36, scale: [0.44, 0.38, 0.44] },
  { fdi: 17, kind: 'molar', angle: -1.17, scale: [0.47, 0.4, 0.46] },
  { fdi: 16, kind: 'molar', angle: -0.96, scale: [0.5, 0.42, 0.48] },
  { fdi: 15, kind: 'premolar', angle: -0.76, scale: [0.38, 0.44, 0.4] },
  { fdi: 14, kind: 'premolar', angle: -0.59, scale: [0.39, 0.46, 0.41] },
  { fdi: 13, kind: 'canine', angle: -0.42, scale: [0.4, 0.54, 0.42] },
  { fdi: 12, kind: 'incisor', angle: -0.25, scale: [0.34, 0.5, 0.34] },
  { fdi: 11, kind: 'incisor', angle: -0.085, scale: [0.42, 0.56, 0.36] },
  // Upper Left (21 -> 28)
  { fdi: 21, kind: 'incisor', angle: 0.085, scale: [0.42, 0.56, 0.36] },
  { fdi: 22, kind: 'incisor', angle: 0.25, scale: [0.34, 0.5, 0.34] },
  { fdi: 23, kind: 'canine', angle: 0.42, scale: [0.4, 0.54, 0.42] },
  { fdi: 24, kind: 'premolar', angle: 0.59, scale: [0.39, 0.46, 0.41] },
  { fdi: 25, kind: 'premolar', angle: 0.76, scale: [0.38, 0.44, 0.4] },
  { fdi: 26, kind: 'molar', angle: 0.96, scale: [0.5, 0.42, 0.48] },
  { fdi: 27, kind: 'molar', angle: 1.17, scale: [0.47, 0.4, 0.46] },
  { fdi: 28, kind: 'molar', angle: 1.36, scale: [0.44, 0.38, 0.44] },
];

export function DentalLab3DExplorer() {
  const [labMode, setLabMode] = useState<LabMode>('odontograma');

  // Mode 1: Interactive 3D FDI Odontogram state
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>([13, 12, 11, 21, 22, 23]);
  const [hoveredTooth, setHoveredTooth] = useState<number | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('lente');
  const [shade, setShade] = useState<string>('BL1');

  // Mode 2: 5-Axis Milling Disc state
  const [millingSpeed, setMillingSpeed] = useState<number>(1.2);
  const [showToolpath, setShowToolpath] = useState<boolean>(true);
  const [xrayDisc, setXrayDisc] = useState<boolean>(false);

  // Mode 3: Implant Layers inspection state
  const [layerExplode, setLayerExplode] = useState<number>(48);
  const [layers, setLayers] = useState({
    crown: true,
    wireframe: true,
    screw: true,
    tibase: true,
    implant: true,
  });

  const mountRef = useRef<HTMLDivElement | null>(null);

  const selectedTeethRef = useRef(selectedTeeth);
  selectedTeethRef.current = selectedTeeth;
  const shadeRef = useRef(shade);
  shadeRef.current = shade;
  const millingRef = useRef({ millingSpeed, showToolpath, xrayDisc });
  millingRef.current = { millingSpeed, showToolpath, xrayDisc };
  const implantRef = useRef({ layerExplode, layers });
  implantRef.current = { layerExplode, layers };

  const cameraPresetRef = useRef<((preset: 'iso' | 'occlusal' | 'cervical') => void) | null>(null);

  const activeService = useMemo(
    () => DENTAL_3D_SERVICES.find((s) => s.id === selectedServiceId) || DENTAL_3D_SERVICES[0],
    [selectedServiceId]
  );

  const totalQuote = selectedTeeth.length * activeService.unitPrice;
  const estCadMinutes = selectedTeeth.length * activeService.cadMinutesPerUnit;

  const toggleTooth = (fdi: number) => {
    setSelectedTeeth((prev) =>
      prev.includes(fdi) ? prev.filter((t) => t !== fdi) : [...prev, fdi].sort((a, b) => a - b)
    );
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.4;
    controls.maxDistance = 12;

    // Studio Lighting
    const keyLight = new THREE.DirectionalLight('#ffffff', 1.8);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const rimCyan = new THREE.DirectionalLight('#22d3ee', 1.45);
    rimCyan.position.set(-6, 4, -5);
    scene.add(rimCyan);

    const fillWarm = new THREE.PointLight('#34d399', 0.95, 16);
    fillWarm.position.set(3, -3, 4);
    scene.add(fillWarm);

    // Common base CAD polar grid
    const polarGrid = new THREE.PolarGridHelper(3.4, 16, 6, 64, 0x164e63, 0x0f172a);
    polarGrid.position.y = -1.35;
    scene.add(polarGrid);

    const disposables: Array<{ dispose: () => void }> = [];
    let cleanupEvents: (() => void) | null = null;
    let frameCallback: ((t: number) => void) | null = null;

    if (labMode === 'odontograma') {
      camera.position.set(0, 6.1, 6.2);
      controls.target.set(0, -0.05, -0.25);

      const archGroup = new THREE.Group();
      scene.add(archGroup);

      // Sculpted horseshoe gingival base along parabolic curve
      const gumPoints: THREE.Vector3[] = [];
      for (let i = 0; i <= 36; i++) {
        const a = -1.46 + (i / 36) * 2.92;
        const x = Math.sin(a) * 2.45;
        const z = Math.cos(a) * 2.25 - 0.85;
        gumPoints.push(new THREE.Vector3(x, -0.32, z));
      }
      const gumCurve = new THREE.CatmullRomCurve3(gumPoints);
      const gumGeo = new THREE.TubeGeometry(gumCurve, 64, 0.44, 18, false);
      gumGeo.scale(1, 0.72, 1);
      const gumMat = new THREE.MeshPhysicalMaterial({
        color: '#b85c75',
        roughness: 0.35,
        metalness: 0.02,
        clearcoat: 0.65,
        clearcoatRoughness: 0.2,
        transparent: true,
        opacity: 0.82,
      });
      disposables.push(gumGeo, gumMat);
      archGroup.add(new THREE.Mesh(gumGeo, gumMat));

      // Palatal translucent CAD mesh bridge
      const palateRing = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 2.05, 48, 1, 0, Math.PI),
        new THREE.MeshPhysicalMaterial({
          color: '#0e7490',
          roughness: 0.4,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
        })
      );
      palateRing.rotation.x = -Math.PI / 2;
      palateRing.position.set(0, -0.52, -0.82);
      archGroup.add(palateRing);

      // Shared geometries per tooth type
      const geoCache: Record<ToothKind, THREE.BufferGeometry> = {
        molar: createAnatomicalCrownGeometry('molar'),
        premolar: createAnatomicalCrownGeometry('premolar'),
        canine: createAnatomicalCrownGeometry('canine'),
        incisor: createAnatomicalCrownGeometry('incisor'),
      };
      Object.values(geoCache).forEach((g) => disposables.push(g));

      const toothMeshes: Array<{
        fdi: number;
        mesh: THREE.Mesh;
        halo: THREE.Mesh;
        baseY: number;
        mat: THREE.MeshPhysicalMaterial;
      }> = [];

      const haloGeo = new THREE.RingGeometry(0.42, 0.5, 28);
      disposables.push(haloGeo);

      for (const spec of UPPER_ARCH_SPECS) {
        const x = Math.sin(spec.angle) * 2.45;
        const z = Math.cos(spec.angle) * 2.25 - 0.85;

        const mat = new THREE.MeshPhysicalMaterial({
          color: VITA_SHADE_COLORS[shadeRef.current]?.hex || '#F4EFE4',
          roughness: 0.16,
          metalness: 0.04,
          clearcoat: 0.9,
          clearcoatRoughness: 0.12,
        });
        disposables.push(mat);

        const mesh = new THREE.Mesh(geoCache[spec.kind], mat);
        mesh.position.set(x, 0.08, z);
        mesh.scale.set(...spec.scale);
        mesh.rotation.y = spec.angle;
        mesh.userData.fdi = spec.fdi;

        const haloMat = new THREE.MeshBasicMaterial({
          color: '#22d3ee',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
        });
        disposables.push(haloMat);
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.set(x, -0.18, z);

        archGroup.add(mesh, halo);
        toothMeshes.push({ fdi: spec.fdi, mesh, halo, baseY: 0.08, mat });
      }

      // Raycaster for direct 3D tooth clicking & hovering!
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downPos = { x: 0, y: 0 };
      let currentHoverFdi: number | null = null;

      const pickTooth = (clientX: number, clientY: number): number | null => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(
          toothMeshes.map((t) => t.mesh),
          false
        );
        if (hits.length > 0) {
          return Number(hits[0].object.userData.fdi) || null;
        }
        return null;
      };

      const onPointerMove = (e: PointerEvent) => {
        const fdi = pickTooth(e.clientX, e.clientY);
        currentHoverFdi = fdi;
        setHoveredTooth(fdi);
        renderer.domElement.style.cursor = fdi ? 'pointer' : 'grab';
      };

      const onPointerDown = (e: PointerEvent) => {
        downPos = { x: e.clientX, y: e.clientY };
      };

      const onPointerUp = (e: PointerEvent) => {
        const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        if (dist < 7) {
          const fdi = pickTooth(e.clientX, e.clientY);
          if (fdi) toggleTooth(fdi);
        }
      };

      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      cleanupEvents = () => {
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
      };

      cameraPresetRef.current = () => {
        camera.position.set(0, 6.1, 6.2);
        controls.target.set(0, -0.05, -0.25);
        controls.update();
      };

      const selectedColor = new THREE.Color('#22d3ee');
      const hoverColor = new THREE.Color('#34d399');
      const blackColor = new THREE.Color('#000000');

      frameCallback = (t) => {
        const baseShade = new THREE.Color(VITA_SHADE_COLORS[shadeRef.current]?.hex || '#F4EFE4');
        const activeSet = new Set(selectedTeethRef.current);

        for (const item of toothMeshes) {
          const isSelected = activeSet.has(item.fdi);
          const isHovered = currentHoverFdi === item.fdi;

          const targetY =
            item.baseY + (isSelected ? 0.24 + Math.sin(t * 2.8 + item.fdi) * 0.025 : 0) + (isHovered ? 0.1 : 0);
          item.mesh.position.y += (targetY - item.mesh.position.y) * 0.16;

          if (isSelected) {
            item.mat.color.lerp(new THREE.Color('#ccfbf1'), 0.16);
            item.mat.emissive.lerp(selectedColor, 0.18);
            item.mat.emissiveIntensity = isHovered ? 0.52 : 0.34;
          } else if (isHovered) {
            item.mat.color.lerp(baseShade, 0.15);
            item.mat.emissive.lerp(hoverColor, 0.2);
            item.mat.emissiveIntensity = 0.25;
          } else {
            item.mat.color.lerp(baseShade, 0.16);
            item.mat.emissive.lerp(blackColor, 0.16);
            item.mat.emissiveIntensity = 0;
          }

          const haloMat = item.halo.material as THREE.MeshBasicMaterial;
          const targetOp = isSelected ? 0.85 : isHovered ? 0.45 : 0;
          haloMat.opacity += (targetOp - haloMat.opacity) * 0.18;
        }
      };
    } else if (labMode === 'fresagem') {
      // 98.5mm CAD/CAM Zirconia Milling Disc + Nested Crowns + 5-Axis Spindle
      camera.position.set(4.8, 4.3, 5.3);
      controls.target.set(0, 0.25, 0);

      const millingRoot = new THREE.Group();
      scene.add(millingRoot);

      // Clamping outer aluminum fixture ring (Roland/VHF 98mm C-clamp)
      const clampMat = new THREE.MeshPhysicalMaterial({
        color: '#475569',
        metalness: 0.92,
        roughness: 0.28,
        clearcoat: 0.3,
      });
      const clampRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.14, 16, 72), clampMat);
      clampRing.rotation.x = Math.PI / 2;
      millingRoot.add(clampRing);

      // Zirconia 98mm Puck (hollowed outer wall + rim)
      const discMat = new THREE.MeshPhysicalMaterial({
        color: '#f1ece0',
        roughness: 0.32,
        metalness: 0.02,
        clearcoat: 0.3,
        transparent: true,
        opacity: 0.92,
      });
      const outerDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(2.05, 2.05, 0.56, 64, 1, true),
        discMat
      );
      const topAnnulus = new THREE.Mesh(new THREE.RingGeometry(1.42, 2.05, 64), discMat);
      topAnnulus.rotation.x = -Math.PI / 2;
      topAnnulus.position.y = 0.28;
      const bottomAnnulus = new THREE.Mesh(new THREE.RingGeometry(1.42, 2.05, 64), discMat);
      bottomAnnulus.rotation.x = Math.PI / 2;
      bottomAnnulus.position.y = -0.28;
      const innerWall = new THREE.Mesh(
        new THREE.CylinderGeometry(1.42, 1.42, 0.56, 48, 1, true),
        new THREE.MeshPhysicalMaterial({
          color: '#e2d9c8',
          roughness: 0.4,
          side: THREE.BackSide,
          transparent: true,
          opacity: 0.78,
        })
      );
      millingRoot.add(outerDisc, topAnnulus, bottomAnnulus, innerWall);

      // 4 Nested Dental Crowns held by milling sprues inside the Zirconia puck
      const nestedCrownGeo = createAnatomicalCrownGeometry('molar');
      const nestedCrownMat = buildCrownMaterial('zirconia', 'A1');
      const sprueMat = new THREE.MeshPhysicalMaterial({ color: '#e5dccb', roughness: 0.35 });
      disposables.push(nestedCrownGeo, nestedCrownMat, sprueMat, clampMat, discMat);

      const nestedPositions: Array<[number, number]> = [
        [-0.62, -0.58],
        [0.62, -0.58],
        [-0.62, 0.58],
        [0.62, 0.58],
      ];

      nestedPositions.forEach(([nx, nz]) => {
        const crown = new THREE.Mesh(nestedCrownGeo, nestedCrownMat);
        crown.position.set(nx, 0.02, nz);
        crown.scale.set(0.36, 0.32, 0.36);
        millingRoot.add(crown);

        // Connector sprue to disc rim
        const sprueLen = 0.78;
        const sprue = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, sprueLen, 12),
          sprueMat
        );
        const angle = Math.atan2(nz, nx);
        sprue.position.set(nx + Math.cos(angle) * 0.42, 0, nz + Math.sin(angle) * 0.42);
        sprue.rotation.z = Math.PI / 2;
        sprue.rotation.y = -angle;
        millingRoot.add(sprue);
      });

      // Glowing CAM Toolpath Rings
      const toolpathGroup = new THREE.Group();
      const tpPoints: THREE.Vector3[] = [];
      for (let i = 0; i <= 140; i++) {
        const a = (i / 140) * Math.PI * 2;
        const r = 0.85 + Math.sin(a * 4) * 0.34;
        tpPoints.push(new THREE.Vector3(Math.cos(a) * r, 0.34 + Math.cos(a * 8) * 0.04, Math.sin(a) * r));
      }
      const tpGeo = new THREE.BufferGeometry().setFromPoints(tpPoints);
      const tpLine = new THREE.Line(
        tpGeo,
        new THREE.LineBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.85 })
      );
      toolpathGroup.add(tpLine);
      millingRoot.add(toolpathGroup);
      disposables.push(tpGeo);

      // Animated 5-Axis Milling Spindle + Carbide Bur
      const spindle = new THREE.Group();
      const colletMat = new THREE.MeshPhysicalMaterial({
        color: '#94a3b8',
        metalness: 0.95,
        roughness: 0.18,
      });
      const burMat = new THREE.MeshPhysicalMaterial({
        color: '#22d3ee',
        emissive: '#0891b2',
        emissiveIntensity: 0.55,
        metalness: 0.8,
        roughness: 0.15,
      });
      const spindleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 1.0, 24), colletMat);
      spindleBody.position.y = 0.92;
      const burShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 0.62, 16), burMat);
      burShaft.position.y = 0.22;
      const tipGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 16, 16),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
      );
      tipGlow.position.y = -0.08;
      spindle.add(spindleBody, burShaft, tipGlow);
      millingRoot.add(spindle);
      disposables.push(colletMat, burMat);

      cameraPresetRef.current = () => {
        camera.position.set(4.8, 4.3, 5.3);
        controls.target.set(0, 0.25, 0);
        controls.update();
      };

      let phase = 0;
      frameCallback = () => {
        const { millingSpeed: spd, showToolpath: showTp, xrayDisc: xray } = millingRef.current;
        phase += 0.018 * spd;

        const r = 0.85 + Math.sin(phase * 4) * 0.34;
        const sx = Math.cos(phase) * r;
        const sz = Math.sin(phase) * r;
        const sy = 0.38 + Math.cos(phase * 8) * 0.05;

        spindle.position.set(sx, sy, sz);
        // Subtle 5-axis tilt angle following surface normal
        spindle.rotation.z = -sx * 0.18;
        spindle.rotation.x = sz * 0.18;
        burShaft.rotation.y += 0.35 * Math.max(0.2, spd);

        toolpathGroup.visible = showTp;
        discMat.opacity = xray ? 0.25 : 0.92;
        millingRoot.rotation.y += 0.002;
      };
    } else {
      // Mode 3: Full Implant Assembly Layer Inspection
      camera.position.set(3.5, 2.0, 4.4);
      controls.target.set(0, 0.05, 0);

      const assembly = new THREE.Group();
      scene.add(assembly);

      const crownGeo = createAnatomicalCrownGeometry('molar');
      const crownMat = buildCrownMaterial('emax', 'A1');
      const wireMat = buildCrownMaterial('wireframe', 'A1');
      const tiMat = new THREE.MeshPhysicalMaterial({
        color: '#d4b46e',
        metalness: 0.92,
        roughness: 0.2,
      });
      const impMat = new THREE.MeshPhysicalMaterial({
        color: '#cbd5e1',
        metalness: 0.94,
        roughness: 0.24,
      });
      disposables.push(crownGeo, crownMat, wireMat, tiMat, impMat);

      const crownMesh = new THREE.Mesh(crownGeo, crownMat);
      crownMesh.scale.set(0.95, 0.9, 0.95);
      const wireMesh = new THREE.Mesh(crownGeo, wireMat);
      wireMesh.scale.set(0.985, 0.935, 0.985);

      const crownGroup = new THREE.Group();
      crownGroup.add(crownMesh, wireMesh);

      const screwGroup = createProstheticScrewGroup();
      const tiBaseMesh = new THREE.Mesh(createTiBaseGeometry(), tiMat);
      const implantGroup = createImplantFixtureGroup(impMat);

      assembly.add(crownGroup, screwGroup, tiBaseMesh, implantGroup);

      cameraPresetRef.current = (preset) => {
        if (preset === 'occlusal') {
          camera.position.set(0.01, 5.4, 0.5);
          controls.target.set(0, 0.6, 0);
        } else if (preset === 'cervical') {
          camera.position.set(3.4, -0.25, 2.8);
          controls.target.set(0, -0.1, 0);
        } else {
          camera.position.set(3.5, 2.0, 4.4);
          controls.target.set(0, 0.05, 0);
        }
        controls.update();
      };

      let curExp = implantRef.current.layerExplode / 100;
      frameCallback = () => {
        const { layerExplode: exp, layers: lyr } = implantRef.current;
        curExp += (exp / 100 - curExp) * 0.12;

        crownMesh.visible = lyr.crown;
        wireMesh.visible = lyr.wireframe;
        screwGroup.visible = lyr.screw;
        tiBaseMesh.visible = lyr.tibase;
        implantGroup.visible = lyr.implant;

        crownGroup.position.y = 0.78 + curExp * 1.05;
        screwGroup.position.y = 0.16 + curExp * 0.45;
        tiBaseMesh.position.y = -0.2 + curExp * 0.04;
        implantGroup.position.y = -0.28 - curExp * 0.4;

        assembly.rotation.y += 0.004;
      };
    }

    const clock = new THREE.Clock();
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      frameCallback?.(clock.getElapsedTime());
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      cleanupEvents?.();
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [labMode]);

  return (
    <section id="lab-3d" className="relative py-24 sm:py-28 border-t border-slate-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono-tech uppercase tracking-wider bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
              <Box className="w-3.5 h-3.5" />
              Laboratório Interativo WebGL 3D
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
              Experimente a precisão <span className="text-gradient-cad">CAD/CAM em 3D real</span>
            </h2>
            <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
              Interaja diretamente com nossos modelos 3D: clique nos dentes da arcada para simular um
              orçamento do Fluxo CAD em tempo real, inspecione camadas de implantes Ti-Base ou veja a
              fresagem 5 eixos em bloco de Zircônia 98mm.
            </p>
          </div>

          {/* 3D Mode Switcher Pills */}
          <div className="inline-flex flex-wrap sm:flex-nowrap gap-1.5 p-1.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex-shrink-0">
            {[
              { id: 'odontograma' as LabMode, label: 'Odontograma 3D', icon: MousePointerClick },
              { id: 'fresagem' as LabMode, label: 'Bloco 98mm & 5 Eixos', icon: Cpu },
              { id: 'implante' as LabMode, label: 'Camadas Implante', icon: Layers },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = labMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLabMode(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 shadow-lg'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Interactive 3D Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: 3D WebGL Canvas */}
          <div className="lg:col-span-7 xl:col-span-8 glass-panel rounded-3xl overflow-hidden flex flex-col border border-cyan-500/20">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800/80 bg-slate-950/70">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
                <span className="font-mono-tech text-xs font-semibold text-slate-200">
                  {labMode === 'odontograma'
                    ? 'ARCADA SUPERIOR FDI 3D — CLIQUE NOS DENTES PARA SELECIONAR'
                    : labMode === 'fresagem'
                      ? 'SIMULAÇÃO CAM — DISCO ZIRCÔNIA 98.5MM • FRESADORA 5 EIXOS'
                      : 'INSPEÇÃO DE CAMADAS PROTÉTICAS — COROA + TI-BASE + IMPLANTE'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => cameraPresetRef.current?.('iso')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-[11px] text-slate-300 transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Resetar Câmera
              </button>
            </div>

            <div className="relative flex-1 h-[440px] sm:h-[520px] bg-[radial-gradient(circle_at_50%_42%,_rgba(14,116,144,0.22)_0%,_rgba(4,7,17,0.96)_72%)] bg-cad-grid-fine">
              <div ref={mountRef} className="w-full h-full" />

              {/* Dynamic Hover Tooltip for 3D Odontograma */}
              {labMode === 'odontograma' && (
                <div className="pointer-events-none absolute top-4 left-4 flex flex-wrap items-center gap-2">
                  <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-cyan-500/30 backdrop-blur-md text-xs font-mono-tech text-cyan-200">
                    {hoveredTooth
                      ? `Dente FDI #${hoveredTooth} — Clique para ${selectedTeeth.includes(hoveredTooth) ? 'remover' : 'selecionar'}`
                      : `${selectedTeeth.length} elemento(s) selecionado(s) na arcada 3D`}
                  </div>
                </div>
              )}

              {labMode === 'implante' && (
                <div className="absolute bottom-4 left-4 flex flex-wrap gap-1.5">
                  {[
                    { id: 'iso' as const, label: 'Isométrica' },
                    { id: 'occlusal' as const, label: 'Vista Oclusal' },
                    { id: 'cervical' as const, label: 'Margem Cervical' },
                  ].map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => cameraPresetRef.current?.(cam.id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-950/85 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition cursor-pointer"
                    >
                      {cam.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="pointer-events-none absolute bottom-4 right-4 px-3 py-1 rounded-full bg-slate-950/80 border border-slate-700/70 text-[11px] font-mono-tech text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-cyan-400" />
                {labMode === 'odontograma' ? 'Clique no dente ou arraste p/ girar' : 'Arraste 360° • Scroll p/ zoom'}
              </div>
            </div>
          </div>

          {/* Right: Contextual Interactive CAD Control Panel */}
          <div className="lg:col-span-5 xl:col-span-4 glass-panel rounded-3xl p-6 flex flex-col justify-between gap-5">
            {labMode === 'odontograma' && (
              <>
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-mono-tech uppercase tracking-wider text-cyan-400">
                      Simulador Integrado Fluxo CAD
                    </div>
                    <h3 className="text-xl font-bold text-white mt-1">
                      Odontograma FDI + Orçamento Real
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Selecione os dentes diretamente no modelo 3D ou nos botões abaixo. O cálculo
                      segue a lógica exata do módulo de trabalhos do Fluxo CAD.
                    </p>
                  </div>

                  {/* Quick Presets */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedServiceId('lente');
                        setSelectedTeeth([13, 12, 11, 21, 22, 23]);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-[11px] font-semibold text-cyan-200 cursor-pointer"
                    >
                      6 Lentes (13–23)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedServiceId('protocolo');
                        setSelectedTeeth([16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26]);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] font-semibold text-emerald-200 cursor-pointer"
                    >
                      Protocolo 12 Elem.
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedServiceId('ponte');
                        setSelectedTeeth([16, 15, 14]);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer"
                    >
                      Ponte 3 Elem.
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTeeth([])}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-[11px] font-semibold text-rose-300 cursor-pointer"
                    >
                      Limpar
                    </button>
                  </div>

                  {/* 2D Synced FDI Strip */}
                  <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono-tech">
                      <span>ARCADA SUPERIOR (FDI)</span>
                      <span className="text-cyan-300">{selectedTeeth.length} selecionados</span>
                    </div>
                    <div className="grid grid-cols-8 gap-1">
                      {UPPER_ARCH_SPECS.map((t) => {
                        const active = selectedTeeth.includes(t.fdi);
                        return (
                          <button
                            key={t.fdi}
                            type="button"
                            onClick={() => toggleTooth(t.fdi)}
                            className={`h-7 rounded-lg text-[11px] font-mono-tech font-semibold border transition cursor-pointer ${
                              active
                                ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                                : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-600 hover:text-white'
                            }`}
                          >
                            {t.fdi}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Service Type Selector */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono-tech uppercase text-slate-400">
                      Serviço Exocad
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {DENTAL_3D_SERVICES.map((srv) => {
                        const active = srv.id === selectedServiceId;
                        return (
                          <button
                            key={srv.id}
                            type="button"
                            onClick={() => setSelectedServiceId(srv.id)}
                            className={`p-2.5 rounded-xl text-left border transition cursor-pointer ${
                              active
                                ? 'bg-cyan-500/15 border-cyan-400/50 text-white'
                                : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <div className="text-xs font-semibold truncate">{srv.shortName}</div>
                            <div className="text-[11px] font-mono-tech text-cyan-300 mt-0.5">
                              R$ {srv.unitPrice}/elem.
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* VITA Shade */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">Escala VITA 3D:</span>
                    <div className="flex items-center gap-1.5">
                      {Object.values(VITA_SHADE_COLORS).map((sh) => (
                        <button
                          key={sh.label}
                          type="button"
                          onClick={() => setShade(sh.label)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-mono-tech font-semibold border flex items-center gap-1 cursor-pointer ${
                            shade === sh.label
                              ? 'border-cyan-400 bg-slate-800 text-white'
                              : 'border-slate-800 bg-slate-900 text-slate-400'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: sh.hex }}
                          />
                          {sh.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live Quote Footer */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-emerald-500/30 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-[11px] font-mono-tech uppercase text-slate-400">
                        Total Estimado do Caso
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold font-mono-tech text-emerald-300 tabular-nums">
                        {totalQuote.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="inline-flex items-center gap-1 text-xs text-cyan-300 font-mono-tech">
                        <Clock className="w-3.5 h-3.5" />~{estCadMinutes} min CAD
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{activeService.material}</div>
                    </div>
                  </div>
                  <a
                    href={buildWhatsappUrl(
                      `Olá! Testei o Odontograma 3D da landing page do Fluxo CAD (${selectedTeeth.length} elem. - ${activeService.name}, cor ${shade}) e quero conhecer o sistema completo.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs sm:text-sm transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Quero esse controle no meu Lab
                  </a>
                </div>
              </>
            )}

            {labMode === 'fresagem' && (
              <>
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-mono-tech uppercase tracking-wider text-cyan-400">
                      Produção CAM & Controle de Discos
                    </div>
                    <h3 className="text-xl font-bold text-white mt-1">
                      Bloco Zircônia 98mm • 5 Eixos
                    </h3>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      Do nesting de coroas ao controle de custos por disco fresado: o Fluxo CAD
                      acompanha cada elemento que entra na etapa{' '}
                      <strong className="text-slate-200">Fresagem / 3D</strong> e cruza o consumo de
                      discos e licenças no DRE líquido do laboratório.
                    </p>
                  </div>

                  <div className="space-y-3 p-4 rounded-2xl bg-slate-950/75 border border-slate-800">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300">Velocidade do Spindle (5 Eixos)</span>
                        <span className="font-mono-tech text-cyan-300">{millingSpeed.toFixed(1)}x</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={2.5}
                        step={0.1}
                        value={millingSpeed}
                        onChange={(e) => setMillingSpeed(Number(e.target.value))}
                        className="cad-slider w-full"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowToolpath((v) => !v)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          showToolpath
                            ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        Trajetória CAM: {showToolpath ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setXrayDisc((v) => !v)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          xrayDisc
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        Raio-X Bloco: {xrayDisc ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  <ul className="space-y-2.5 text-xs text-slate-300">
                    {[
                      'Compatível com fluxos Roland DWX-52D, VHF K5+, Imes-Icore e impressoras 3D',
                      'Rastreamento de retrabalho com causa raiz (Clínica, Desenho CAD ou Fresagem)',
                      'Lançamento de custos de discos de zircônia direto no DRE real do mês',
                    ].map((txt) => (
                      <li key={txt} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span>{txt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={buildWhatsappUrl(
                    'Olá! Vi a simulação 3D de Fresagem 5 Eixos no Fluxo CAD e quero agendar uma demonstração para meu laboratório.'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  Agendar Demo p/ Laboratório
                </a>
              </>
            )}

            {labMode === 'implante' && (
              <>
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-mono-tech uppercase tracking-wider text-cyan-400">
                      Anatomia & Tolerância Micrométrica
                    </div>
                    <h3 className="text-xl font-bold text-white mt-1">
                      Camadas Protéticas & Ti-Base
                    </h3>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      O Fluxo CAD armazena notas técnicas por dentista (ex.: espaço cimentante
                      0.05mm, Ti-Base Medentika, biblioteca Paulo Kano) e exibe tudo automaticamente
                      ao abrir o caso.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 space-y-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300 font-medium">Separação de Camadas</span>
                      <span className="font-mono-tech text-cyan-300">{layerExplode}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={layerExplode}
                      onChange={(e) => setLayerExplode(Number(e.target.value))}
                      className="cad-slider w-full"
                    />

                    <div className="space-y-1.5 pt-2">
                      {(
                        [
                          { key: 'crown', label: 'Coroa Anatômica (E-max)' },
                          { key: 'wireframe', label: 'Malha Triangular STL Exocad' },
                          { key: 'screw', label: 'Parafuso Protético Anodizado' },
                          { key: 'tibase', label: 'Pilar Ti-Base Usinado' },
                          { key: 'implant', label: 'Implante Helicoidal Titânio' },
                        ] as const
                      ).map((item) => (
                        <label
                          key={item.key}
                          className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 cursor-pointer text-xs"
                        >
                          <span className="flex items-center gap-2 text-slate-200">
                            <Eye
                              className={`w-3.5 h-3.5 ${
                                layers[item.key] ? 'text-cyan-400' : 'text-slate-600'
                              }`}
                            />
                            {item.label}
                          </span>
                          <input
                            type="checkbox"
                            checked={layers[item.key]}
                            onChange={(e) =>
                              setLayers((prev) => ({ ...prev, [item.key]: e.target.checked }))
                            }
                            className="accent-cyan-400 w-4 h-4 rounded"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <a
                  href={buildWhatsappUrl(
                    'Olá! Gostei do Laboratório 3D do Fluxo CAD e quero conversar sobre a implantação no meu estúdio.'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  Falar com Especialista VEXX
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
