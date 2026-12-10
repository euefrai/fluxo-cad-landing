import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Check,
  Eye,
  MessageCircle,
  RotateCcw,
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
  angle: number;
  scale: [number, number, number];
}

const UPPER_ARCH_SPECS: ArchToothSpec[] = [
  { fdi: 18, kind: 'molar', angle: -1.36, scale: [0.44, 0.38, 0.44] },
  { fdi: 17, kind: 'molar', angle: -1.17, scale: [0.47, 0.4, 0.46] },
  { fdi: 16, kind: 'molar', angle: -0.96, scale: [0.5, 0.42, 0.48] },
  { fdi: 15, kind: 'premolar', angle: -0.76, scale: [0.38, 0.44, 0.4] },
  { fdi: 14, kind: 'premolar', angle: -0.59, scale: [0.39, 0.46, 0.41] },
  { fdi: 13, kind: 'canine', angle: -0.42, scale: [0.4, 0.54, 0.42] },
  { fdi: 12, kind: 'incisor', angle: -0.25, scale: [0.34, 0.5, 0.34] },
  { fdi: 11, kind: 'incisor', angle: -0.085, scale: [0.42, 0.56, 0.36] },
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

  // Mode 1: Interactive 3D FDI Odontogram
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>([13, 12, 11, 21, 22, 23]);
  const [hoveredTooth, setHoveredTooth] = useState<number | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('lente');
  const [shade, setShade] = useState<string>('A1');

  // Mode 2: 5-Axis Milling Disc
  const [millingSpeed, setMillingSpeed] = useState<number>(1.2);
  const [showToolpath, setShowToolpath] = useState<boolean>(true);
  const [xrayDisc, setXrayDisc] = useState<boolean>(false);

  // Mode 3: Implant Layers
  const [layerExplode, setLayerExplode] = useState<number>(46);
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

  const toggleTooth = (fdi: number) => {
    setSelectedTeeth((prev) =>
      prev.includes(fdi) ? prev.filter((t) => t !== fdi) : [...prev, fdi].sort((a, b) => a - b)
    );
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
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

    // Studio Lightbox Lighting
    const hemi = new THREE.HemisphereLight('#ffffff', '#c5d1d4', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fffbf2', 1.6);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const rimTeal = new THREE.DirectionalLight('#8ac4c8', 1.05);
    rimTeal.position.set(-6, 4, -5);
    scene.add(rimTeal);

    const warmFill = new THREE.DirectionalLight('#e4d2b4', 0.55);
    warmFill.position.set(3, -3, 4);
    scene.add(warmFill);

    const polarGrid = new THREE.PolarGridHelper(3.3, 16, 5, 64, 0xcad3d6, 0xe3e6e4);
    polarGrid.position.y = -1.35;
    scene.add(polarGrid);

    const disposables: Array<{ dispose: () => void }> = [];
    let cleanupEvents: (() => void) | null = null;
    let frameCallback: ((t: number) => void) | null = null;

    if (labMode === 'odontograma') {
      camera.position.set(0, 5.5, 5.8);
      controls.target.set(0, -0.05, -0.25);

      const archGroup = new THREE.Group();
      scene.add(archGroup);

      // Realistic clinical gingival tissue arch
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
        color: '#d48695',
        roughness: 0.34,
        metalness: 0.01,
        clearcoat: 0.55,
        clearcoatRoughness: 0.24,
        transparent: true,
        opacity: 0.9,
      });
      disposables.push(gumGeo, gumMat);
      archGroup.add(new THREE.Mesh(gumGeo, gumMat));

      // Subtle translucent palatal base
      const palateRing = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 2.05, 48, 1, 0, Math.PI),
        new THREE.MeshPhysicalMaterial({
          color: '#dfa3ae',
          roughness: 0.5,
          transparent: true,
          opacity: 0.25,
          side: THREE.DoubleSide,
        })
      );
      palateRing.rotation.x = -Math.PI / 2;
      palateRing.position.set(0, -0.52, -0.82);
      archGroup.add(palateRing);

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

      const haloGeo = new THREE.RingGeometry(0.42, 0.49, 28);
      disposables.push(haloGeo);

      for (const spec of UPPER_ARCH_SPECS) {
        const x = Math.sin(spec.angle) * 2.45;
        const z = Math.cos(spec.angle) * 2.25 - 0.85;

        const mat = new THREE.MeshPhysicalMaterial({
          color: VITA_SHADE_COLORS[shadeRef.current]?.hex || '#F4EFE4',
          roughness: 0.2,
          metalness: 0.02,
          clearcoat: 0.85,
          clearcoatRoughness: 0.14,
        });
        disposables.push(mat);

        const mesh = new THREE.Mesh(geoCache[spec.kind], mat);
        mesh.position.set(x, 0.08, z);
        mesh.scale.set(...spec.scale);
        mesh.rotation.y = spec.angle;
        mesh.userData.fdi = spec.fdi;

        const haloMat = new THREE.MeshBasicMaterial({
          color: '#0D5C63',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
        });
        disposables.push(haloMat);
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.set(x, -0.17, z);

        archGroup.add(mesh, halo);
        toothMeshes.push({ fdi: spec.fdi, mesh, halo, baseY: 0.08, mat });
      }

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
        return hits.length > 0 ? Number(hits[0].object.userData.fdi) || null : null;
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
        if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) < 7) {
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
        camera.position.set(0, 5.5, 5.8);
        controls.target.set(0, -0.05, -0.25);
        controls.update();
      };

      const selectedTint = new THREE.Color('#0D5C63');
      const selectedEmissive = new THREE.Color('#0A494F');
      const hoverTint = new THREE.Color('#348C92');
      const blackColor = new THREE.Color('#000000');

      frameCallback = (t) => {
        const baseShade = new THREE.Color(VITA_SHADE_COLORS[shadeRef.current]?.hex || '#F4EFE4');
        const activeSet = new Set(selectedTeethRef.current);

        for (const item of toothMeshes) {
          const isSelected = activeSet.has(item.fdi);
          const isHovered = currentHoverFdi === item.fdi;

          const targetY =
            item.baseY +
            (isSelected ? 0.22 + Math.sin(t * 2.4 + item.fdi) * 0.02 : 0) +
            (isHovered ? 0.09 : 0);
          item.mesh.position.y += (targetY - item.mesh.position.y) * 0.16;

          if (isSelected) {
            item.mat.color.lerp(selectedTint, 0.18);
            item.mat.emissive.lerp(selectedEmissive, 0.16);
            item.mat.emissiveIntensity = isHovered ? 0.26 : 0.14;
          } else if (isHovered) {
            item.mat.color.lerp(hoverTint, 0.16);
            item.mat.emissive.lerp(blackColor, 0.16);
            item.mat.emissiveIntensity = 0;
          } else {
            item.mat.color.lerp(baseShade, 0.16);
            item.mat.emissive.lerp(blackColor, 0.16);
            item.mat.emissiveIntensity = 0;
          }

          const haloMat = item.halo.material as THREE.MeshBasicMaterial;
          const targetOp = isSelected ? 0.72 : isHovered ? 0.35 : 0;
          haloMat.opacity += (targetOp - haloMat.opacity) * 0.18;
        }
      };
    } else if (labMode === 'fresagem') {
      camera.position.set(4.5, 4.0, 5.0);
      controls.target.set(0, 0.18, 0);

      const millingRoot = new THREE.Group();
      scene.add(millingRoot);

      // Precision anodized aluminum C-clamp ring (Roland / VHF)
      const clampMat = new THREE.MeshPhysicalMaterial({
        color: '#4c5f68',
        metalness: 0.88,
        roughness: 0.28,
        clearcoat: 0.25,
      });
      const clampRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.14, 16, 72), clampMat);
      clampRing.rotation.x = Math.PI / 2;
      millingRoot.add(clampRing);

      // Warm bisque 98.5mm Zirconia Milling Puck
      const discMat = new THREE.MeshPhysicalMaterial({
        color: '#e8e0d1',
        roughness: 0.38,
        metalness: 0.02,
        clearcoat: 0.18,
        transparent: true,
        opacity: 0.94,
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
          color: '#d8cebc',
          roughness: 0.45,
          side: THREE.BackSide,
          transparent: true,
          opacity: 0.85,
        })
      );
      millingRoot.add(outerDisc, topAnnulus, bottomAnnulus, innerWall);

      const nestedCrownGeo = createAnatomicalCrownGeometry('molar');
      const nestedCrownMat = buildCrownMaterial('zirconia', 'A1');
      const sprueMat = new THREE.MeshPhysicalMaterial({ color: '#ddd4c4', roughness: 0.38 });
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

        const sprue = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.78, 12),
          sprueMat
        );
        const angle = Math.atan2(nz, nx);
        sprue.position.set(nx + Math.cos(angle) * 0.42, 0, nz + Math.sin(angle) * 0.42);
        sprue.rotation.z = Math.PI / 2;
        sprue.rotation.y = -angle;
        millingRoot.add(sprue);
      });

      // Clinical Teal CAM Toolpath
      const toolpathGroup = new THREE.Group();
      const tpPoints: THREE.Vector3[] = [];
      for (let i = 0; i <= 140; i++) {
        const a = (i / 140) * Math.PI * 2;
        const r = 0.85 + Math.sin(a * 4) * 0.34;
        tpPoints.push(
          new THREE.Vector3(Math.cos(a) * r, 0.34 + Math.cos(a * 8) * 0.04, Math.sin(a) * r)
        );
      }
      const tpGeo = new THREE.BufferGeometry().setFromPoints(tpPoints);
      const tpLine = new THREE.Line(
        tpGeo,
        new THREE.LineBasicMaterial({ color: '#0D5C63', transparent: true, opacity: 0.85 })
      );
      toolpathGroup.add(tpLine);
      millingRoot.add(toolpathGroup);
      disposables.push(tpGeo);

      // Brushed Tungsten 5-Axis Milling Spindle
      const spindle = new THREE.Group();
      const colletMat = new THREE.MeshPhysicalMaterial({
        color: '#6e7f89',
        metalness: 0.92,
        roughness: 0.2,
      });
      const burMat = new THREE.MeshPhysicalMaterial({
        color: '#0D5C63',
        metalness: 0.78,
        roughness: 0.18,
      });
      const spindleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 1.0, 24), colletMat);
      spindleBody.position.y = 0.92;
      const burShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 0.62, 16), burMat);
      burShaft.position.y = 0.22;
      const tipPoint = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 16, 16),
        new THREE.MeshPhysicalMaterial({ color: '#B08952', metalness: 0.9, roughness: 0.2 })
      );
      tipPoint.position.y = -0.08;
      spindle.add(spindleBody, burShaft, tipPoint);
      millingRoot.add(spindle);
      disposables.push(colletMat, burMat);

      cameraPresetRef.current = () => {
        camera.position.set(4.5, 4.0, 5.0);
        controls.target.set(0, 0.18, 0);
        controls.update();
      };

      let phase = 0;
      frameCallback = () => {
        const { millingSpeed: spd, showToolpath: showTp, xrayDisc: xray } = millingRef.current;
        phase += 0.016 * spd;
        const r = 0.85 + Math.sin(phase * 4) * 0.34;
        const sx = Math.cos(phase) * r;
        const sz = Math.sin(phase) * r;
        const sy = 0.38 + Math.cos(phase * 8) * 0.05;

        spindle.position.set(sx, sy, sz);
        spindle.rotation.z = -sx * 0.18;
        spindle.rotation.x = sz * 0.18;
        burShaft.rotation.y += 0.32 * Math.max(0.2, spd);

        toolpathGroup.visible = showTp;
        discMat.opacity = xray ? 0.28 : 0.94;
        millingRoot.rotation.y += 0.0018;
      };
    } else {
      camera.position.set(3.6, 2.0, 4.5);
      controls.target.set(0, 0.05, 0);

      const assembly = new THREE.Group();
      scene.add(assembly);

      const crownGeo = createAnatomicalCrownGeometry('molar');
      const crownMat = buildCrownMaterial('emax', 'A2');
      const wireMat = buildCrownMaterial('wireframe', 'A2');
      const tiMat = new THREE.MeshPhysicalMaterial({
        color: '#c9a66b',
        metalness: 0.9,
        roughness: 0.22,
      });
      const impMat = new THREE.MeshPhysicalMaterial({
        color: '#8f9ea8',
        metalness: 0.9,
        roughness: 0.26,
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
          camera.position.set(3.4, -0.2, 2.8);
          controls.target.set(0, -0.1, 0);
        } else {
          camera.position.set(3.6, 2.0, 4.5);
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

        assembly.rotation.y += 0.0038;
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
      const h = container.clientHeight || 500;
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
    <section id="lab-3d" className="py-24 sm:py-28 bg-[#F7F6F2] border-t border-[#E6E4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-3">
            <div className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#0D5C63] font-medium">
              Demonstração 3D Interativa na Página
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-[#102027] leading-[1.12]">
              Simule na prática a lógica do{' '}
              <span className="font-serif-accent italic font-normal text-[#0D5C63]">
                Odontograma e orçamento
              </span>
              .
            </h2>
            <p className="text-[#52626B] text-base sm:text-lg leading-relaxed">
              O desenho 3D continua no seu Exocad — no aplicativo Fluxo CAD o cadastro usa um
              Odontograma FDI 2D rápido. Este estúdio 3D ilustrativo na página permite testar a
              seleção de dentes, o cálculo automático por elemento e o rastreio de etapas do sistema.
            </p>
          </div>

          {/* Clean Segmented Underline Switcher */}
          <div className="inline-flex flex-wrap sm:flex-nowrap gap-1 p-1 rounded-xl bg-[#ECEAE3] border border-[#DFDDD4] self-start lg:self-auto">
            {[
              { id: 'odontograma' as LabMode, label: 'Simulador FDI 3D' },
              { id: 'fresagem' as LabMode, label: 'Etapa Fresagem / 3D' },
              { id: 'implante' as LabMode, label: 'Notas Técnicas' },
            ].map((tab) => {
              const active = labMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLabMode(tab.id)}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#102027] shadow-xs'
                      : 'text-[#52626B] hover:text-[#102027]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 3D Studio Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Bright Studio Lightbox Canvas */}
          <div className="lg:col-span-7 xl:col-span-8 bg-white rounded-3xl border border-[#E4E2DA] overflow-hidden shadow-clinical flex flex-col">
            <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-[#ECEAE3] bg-[#FAF9F6]">
              <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#3F535C] font-medium">
                {labMode === 'odontograma'
                  ? 'Demo 3D Ilustrativa · Clique nos dentes para simular orçamento'
                  : labMode === 'fresagem'
                    ? 'Ilustração 3D · Etapa Fresagem / 3D no Fluxo Kanban'
                    : 'Ilustração 3D · Ficha de Notas Técnicas por Cliente'}
              </span>
              <button
                type="button"
                onClick={() => cameraPresetRef.current?.('iso')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-[#F2F5F5] border border-[#E2E0D8] text-[11px] font-medium text-[#374B54] transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Resetar vista
              </button>
            </div>

            <div className="relative flex-1 min-h-[440px] sm:min-h-[540px] w-full studio-lightbox">
              <div ref={mountRef} className="w-full h-full" />

              {labMode === 'odontograma' && (
                <div className="pointer-events-none absolute top-4 left-4">
                  <div className="px-3.5 py-1.5 rounded-xl bg-white/92 backdrop-blur-sm border border-[#E2E0D8] text-xs font-mono-tech text-[#102027] shadow-xs">
                    {hoveredTooth
                      ? `Elemento FDI #${hoveredTooth} · Clique para ${selectedTeeth.includes(hoveredTooth) ? 'remover' : 'selecionar'}`
                      : `${selectedTeeth.length} elemento(s) marcado(s) na arcada`}
                  </div>
                </div>
              )}

              {labMode === 'implante' && (
                <div className="absolute bottom-4 left-4 flex flex-wrap gap-1.5">
                  {[
                    { id: 'iso' as const, label: 'Isométrica' },
                    { id: 'occlusal' as const, label: 'Oclusal' },
                    { id: 'cervical' as const, label: 'Margem Cervical' },
                  ].map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => cameraPresetRef.current?.(cam.id)}
                      className="px-3 py-1.5 rounded-lg bg-white/92 hover:bg-white border border-[#DCDAD1] text-xs font-medium text-[#102027] shadow-xs transition cursor-pointer"
                    >
                      {cam.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="pointer-events-none absolute bottom-4 right-4 px-3 py-1 rounded-full bg-white/90 border border-[#E2E0D8] text-[11px] text-[#52626B]">
                {labMode === 'odontograma'
                  ? 'Clique no dente ou arraste para girar'
                  : 'Arraste 360° · Scroll para zoom'}
              </div>
            </div>
          </div>

          {/* Right: Clean Clinical Specification & Quote Panel */}
          <div className="lg:col-span-5 xl:col-span-4 bg-white rounded-3xl border border-[#E4E2DA] p-6 sm:p-7 shadow-clinical flex flex-col justify-between gap-6">
            {labMode === 'odontograma' && (
              <>
                <div className="space-y-4">
                  <div>
                    <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#0D5C63]">
                      Simulador de Bancada
                    </div>
                    <h3 className="text-xl font-bold text-[#102027] mt-1">
                      Odontograma FDI & Orçamento
                    </h3>
                    <p className="text-xs text-[#52626B] mt-1 leading-relaxed">
                      Selecione diretamente nos dentes 3D ou nos botões abaixo. O cálculo acompanha
                      a lógica real de precificação do Fluxo CAD.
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
                      className="px-2.5 py-1 rounded-lg bg-[#F0F7F7] hover:bg-[#E2F0F0] border border-[#CBE0E1] text-[11px] font-medium text-[#0D5C63] cursor-pointer"
                    >
                      6 Lentes (13–23)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedServiceId('protocolo');
                        setSelectedTeeth([16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26]);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#FAF6EE] hover:bg-[#F3EBD9] border border-[#E3D5B9] text-[11px] font-medium text-[#8A6838] cursor-pointer"
                    >
                      Protocolo 12 el.
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedServiceId('ponte');
                        setSelectedTeeth([16, 15, 14]);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#F7F6F2] hover:bg-[#ECEAE3] border border-[#E4E2DA] text-[11px] font-medium text-[#3F535C] cursor-pointer"
                    >
                      Ponte 3 el.
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTeeth([])}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#FDF2F2] border border-[#E4E2DA] text-[11px] font-medium text-[#9F3A38] cursor-pointer"
                    >
                      Limpar
                    </button>
                  </div>

                  {/* 2D Synced FDI Strip */}
                  <div className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#ECEAE3] space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono-tech text-[#637680]">
                      <span>ARCADA SUPERIOR</span>
                      <span className="text-[#0D5C63] font-medium">
                        {selectedTeeth.length} selecionados
                      </span>
                    </div>
                    <div className="grid grid-cols-8 gap-1">
                      {UPPER_ARCH_SPECS.map((t) => {
                        const active = selectedTeeth.includes(t.fdi);
                        return (
                          <button
                            key={t.fdi}
                            type="button"
                            onClick={() => toggleTooth(t.fdi)}
                            className={`h-7 rounded-md text-[11px] font-mono-tech font-medium border transition cursor-pointer ${
                              active
                                ? 'bg-[#0D5C63] text-white border-[#0D5C63]'
                                : 'bg-white text-[#52626B] border-[#E4E2DA] hover:border-[#0D5C63]/50'
                            }`}
                          >
                            {t.fdi}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Service Selector */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-mono-tech uppercase text-[#637680]">
                      Tipo de trabalho
                    </div>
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
                                ? 'bg-[#F0F7F7] border-[#0D5C63] text-[#102027]'
                                : 'bg-white border-[#E4E2DA] text-[#52626B] hover:border-[#C5CDD1]'
                            }`}
                          >
                            <div className="text-xs font-semibold truncate">{srv.shortName}</div>
                            <div className="text-[11px] font-mono-tech text-[#0D5C63] mt-0.5">
                              R$ {srv.unitPrice}/elem.
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* VITA Shade */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#52626B]">Cor na escala VITA:</span>
                    <div className="flex items-center gap-1.5">
                      {Object.values(VITA_SHADE_COLORS).map((sh) => (
                        <button
                          key={sh.label}
                          type="button"
                          onClick={() => setShade(sh.label)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-mono-tech font-medium border flex items-center gap-1 cursor-pointer ${
                            shade === sh.label
                              ? 'border-[#0D5C63] bg-[#F0F7F7] text-[#0D5C63]'
                              : 'border-[#E4E2DA] bg-white text-[#52626B]'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-[#C6BFB2]"
                            style={{ backgroundColor: sh.hex }}
                          />
                          {sh.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Quote Total Box */}
                <div className="p-4 rounded-2xl bg-[#F7F6F2] border border-[#E4E2DA] space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono-tech uppercase text-[#637680]">
                        Total estimado
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold font-display text-[#102027] tabular-nums">
                        {totalQuote.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-[#0D5C63] font-mono-tech font-medium">
                        {selectedTeeth.length} elemento{selectedTeeth.length === 1 ? '' : 's'}
                      </div>
                      <div className="text-[11px] text-[#637680] mt-0.5">
                        {activeService.material}
                      </div>
                    </div>
                  </div>
                  <a
                    href={buildWhatsappUrl(
                      `Olá! Simulei um caso no Odontograma 3D do Fluxo CAD (${selectedTeeth.length} elem. - ${activeService.name}, cor ${shade}) e gostaria de ver o sistema completo.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-xs sm:text-sm transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Solicitar demonstração guiada
                  </a>
                </div>
              </>
            )}

            {labMode === 'fresagem' && (
              <>
                <div className="space-y-4">
                  <div>
                    <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#0D5C63]">
                      Etapa Fresagem / 3D no Kanban
                    </div>
                    <h3 className="text-xl font-bold text-[#102027] mt-1">
                      Acompanhamento de fresagem e custos
                    </h3>
                    <p className="text-xs text-[#52626B] mt-1.5 leading-relaxed">
                      O Fluxo CAD não controla fresadoras fisicamente (esta animação 3D é
                      ilustrativa), mas organiza toda a gestão da etapa{' '}
                      <strong className="text-[#102027]">Fresagem / 3D</strong> no Kanban, registra
                      retrabalhos com causa raiz e consolida custos de fresagem e discos no DRE.
                    </p>
                  </div>

                  <div className="space-y-3 p-4 rounded-2xl bg-[#FAF9F6] border border-[#ECEAE3]">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#3F535C] font-medium">Velocidade da animação 3D</span>
                        <span className="font-mono-tech text-[#0D5C63] font-medium">
                          {millingSpeed.toFixed(1)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={2.5}
                        step={0.1}
                        value={millingSpeed}
                        onChange={(e) => setMillingSpeed(Number(e.target.value))}
                        className="clinical-slider w-full"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowToolpath((v) => !v)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium border transition cursor-pointer ${
                          showToolpath
                            ? 'bg-[#0D5C63] border-[#0D5C63] text-white'
                            : 'bg-white border-[#E4E2DA] text-[#52626B]'
                        }`}
                      >
                        Linha guia: {showToolpath ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setXrayDisc((v) => !v)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium border transition cursor-pointer ${
                          xrayDisc
                            ? 'bg-[#0D5C63] border-[#0D5C63] text-white'
                            : 'bg-white border-[#E4E2DA] text-[#52626B]'
                        }`}
                      >
                        Transparência: {xrayDisc ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  <ul className="space-y-2.5 text-xs text-[#3F535C]">
                    {[
                      'Coluna dedicada "Fresagem / 3D" no quadro Kanban de 5 etapas',
                      'Registro de repetições indicando causa raiz (clínica, desenho CAD ou fresagem)',
                      'Categoria própria de despesas ("Fresagem / Terceiros") integrada ao lucro líquido do mês',
                    ].map((txt) => (
                      <li key={txt} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#0D5C63] flex-shrink-0 mt-0.5" />
                        <span>{txt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={buildWhatsappUrl(
                    'Olá! Gostaria de agendar uma demonstração do Fluxo CAD para o meu laboratório de fresagem.'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-sm transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  Agendar demonstração para laboratório
                </a>
              </>
            )}

            {labMode === 'implante' && (
              <>
                <div className="space-y-4">
                  <div>
                    <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#0D5C63]">
                      Parâmetros por Dentista
                    </div>
                    <h3 className="text-xl font-bold text-[#102027] mt-1">
                      Camadas Protéticas & Ti-Base
                    </h3>
                    <p className="text-xs text-[#52626B] mt-1.5 leading-relaxed">
                      Guarde na ficha de cada cliente a biblioteca preferida, espaço cimentante,
                      tipo de pilar Ti-Base e observações de oclusão — tudo acessível na abertura do
                      caso.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#ECEAE3] space-y-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#3F535C] font-medium">Separação de camadas</span>
                      <span className="font-mono-tech text-[#0D5C63] font-medium">
                        {layerExplode}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={layerExplode}
                      onChange={(e) => setLayerExplode(Number(e.target.value))}
                      className="clinical-slider w-full"
                    />

                    <div className="space-y-1.5 pt-2">
                      {(
                        [
                          { key: 'crown', label: 'Coroa anatômica (E-max)' },
                          { key: 'wireframe', label: 'Malha STL Exocad' },
                          { key: 'screw', label: 'Parafuso protético' },
                          { key: 'tibase', label: 'Pilar Ti-Base anodizado' },
                          { key: 'implant', label: 'Implante helicoidal titânio' },
                        ] as const
                      ).map((item) => (
                        <label
                          key={item.key}
                          className="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-[#E4E2DA] hover:border-[#C5CDD1] cursor-pointer text-xs"
                        >
                          <span className="flex items-center gap-2 text-[#102027]">
                            <Eye
                              className={`w-3.5 h-3.5 ${
                                layers[item.key] ? 'text-[#0D5C63]' : 'text-[#B5BFC4]'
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
                            className="accent-[#0D5C63] w-4 h-4 rounded"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <a
                  href={buildWhatsappUrl(
                    'Olá! Vi o estúdio 3D do Fluxo CAD e quero conversar com um especialista da VEXX Web.'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-sm transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  Conversar no WhatsApp
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
