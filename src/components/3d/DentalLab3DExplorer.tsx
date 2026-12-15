import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Check,
  Eye,
  MessageCircle,
  RotateCcw,
} from 'lucide-react';
import { buildWhatsappUrl, DENTAL_3D_SERVICES } from '@/data/fluxoData';
import {
  createSculptedMaxillaryArchGroup,
  getUpperArchPlacements,
} from './dentalArchModel';
import {
  applyCrownVertexShading,
  buildCrownMaterial,
  createAnatomicalCrownGeometry,
  createImplantFixtureGroup,
  createProstheticScrewGroup,
  createTiBaseGroup,
  VITA_SHADE_COLORS,
} from './dentalGeometry';
import {
  createDentalStudioEnvironment,
  getEnamelTextures,
  getMachinedMetalTextures,
  getSoftShadowTexture,
  getZirconiaPuckSideTexture,
  getZirconiaPuckTopTexture,
} from './dentalStudioEnv';

type LabMode = 'odontograma' | 'fresagem' | 'implante';
type CameraPreset = 'iso' | 'frontal' | 'occlusal' | 'cervical';

const ARCH_PLACEMENTS = getUpperArchPlacements();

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
  const [layerExplode, setLayerExplode] = useState<number>(42);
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
  const serviceIdRef = useRef(selectedServiceId);
  serviceIdRef.current = selectedServiceId;
  const millingRef = useRef({ millingSpeed, showToolpath, xrayDisc });
  millingRef.current = { millingSpeed, showToolpath, xrayDisc };
  const implantRef = useRef({ layerExplode, layers });
  implantRef.current = { layerExplode, layers };

  const cameraPresetRef = useRef<((preset: CameraPreset) => void) | null>(null);
  const syncArchShadeRef = useRef<((nextShade: string, nextSelected: number[], srvId: string) => void) | null>(null);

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
    syncArchShadeRef.current?.(shade, selectedTeeth, selectedServiceId);
  }, [shade, selectedTeeth, selectedServiceId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const studioEnv = createDentalStudioEnvironment(renderer);
    scene.environment = studioEnv.envMap;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.0;
    controls.maxDistance = 12.5;

    // Dental Macro Studio Lighting with Soft Shadows
    const hemi = new THREE.HemisphereLight('#ffffff', '#cfc9be', 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fffbf3', 1.65);
    keyLight.position.set(5.0, 8.2, 5.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const rimTeal = new THREE.DirectionalLight('#9ad0d4', 0.9);
    rimTeal.position.set(-5.8, 4.0, -4.8);
    scene.add(rimTeal);

    const warmFill = new THREE.DirectionalLight('#e8d4b0', 0.52);
    warmFill.position.set(3.2, -3.0, 4.0);
    scene.add(warmFill);

    const disposables: Array<{ dispose: () => void }> = [];
    let cleanupEvents: (() => void) | null = null;
    let frameCallback: ((t: number) => void) | null = null;

    if (labMode === 'odontograma') {
      // Balanced 3/4 anterior-occlusal view framing ALL 16 maxillary teeth (18..28) with clean lightbox margins!
      camera.position.set(0, 5.2, 6.95);
      controls.target.set(0, -0.28, -0.18);

      const archRoot = new THREE.Group();
      scene.add(archRoot);

      // Soft studio lightbox shadow underneath the 3D-printed cast base
      const floorShadowGeo = new THREE.PlaneGeometry(7.6, 6.8);
      const floorShadowMat = new THREE.MeshBasicMaterial({
        map: getSoftShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.62,
      });
      disposables.push(floorShadowGeo, floorShadowMat);
      const floorShadow = new THREE.Mesh(floorShadowGeo, floorShadowMat);
      floorShadow.rotation.x = -Math.PI / 2;
      floorShadow.position.set(0, -1.16, 0.12);
      archRoot.add(floorShadow);

      // Subtle Swiss architectural measurement grid below cast
      const polarGrid = new THREE.PolarGridHelper(3.75, 16, 4, 64, 0xd0d8da, 0xe8eae8);
      polarGrid.position.set(0, -1.18, 0.12);
      archRoot.add(polarGrid);

      // Sculpted Anatomical Gingiva, Papillae, Palatal Rugae & Trimmed Clinical Lab Base
      const sculptedArch = createSculptedMaxillaryArchGroup(ARCH_PLACEMENTS);
      archRoot.add(sculptedArch.group);
      disposables.push(...sculptedArch.disposables);

      const enamelTex = getEnamelTextures();

      // Build individual anatomically sculpted crowns for all 16 maxillary teeth (18..11 | 21..28)
      const toothItems: Array<{
        fdi: number;
        kind: string;
        geo: THREE.BufferGeometry;
        mesh: THREE.Mesh;
        marginMesh: THREE.Mesh;
        marginMat: THREE.MeshBasicMaterial;
        baseY: number;
        mat: THREE.MeshPhysicalMaterial;
        worldPos: THREE.Vector3;
      }> = [];

      for (const spec of ARCH_PLACEMENTS) {
        const isInitSelected = selectedTeethRef.current.includes(spec.fdi);
        const geo = createAnatomicalCrownGeometry(spec.kind, {
          mirrorX: spec.mirrorX,
          highRes: false,
          vitaShade: isInitSelected ? shadeRef.current : 'A2',
        });
        applyCrownVertexShading(
          geo,
          isInitSelected ? 'emax' : 'zirconia',
          isInitSelected ? shadeRef.current : 'A2',
          { canineWarmth: spec.kind === 'canine' && !isInitSelected }
        );

        const mat = new THREE.MeshPhysicalMaterial({
          color: '#ffffff',
          vertexColors: true,
          roughness: 0.16,
          metalness: 0.0,
          normalMap: enamelTex.normalMap,
          normalScale: new THREE.Vector2(0.24, 0.24),
          roughnessMap: enamelTex.roughnessMap,
          clearcoat: 0.96,
          clearcoatRoughness: 0.07,
          ior: 1.58,
          reflectivity: 0.92,
          sheen: 0.32,
          sheenRoughness: 0.34,
          sheenColor: new THREE.Color('#dfe8ee'),
        });
        disposables.push(geo, mat);

        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(...spec.position);
        mesh.scale.set(...spec.scale);
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = spec.rotationY;
        mesh.rotation.x = spec.tiltX;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.fdi = spec.fdi;

        // Sleek 3D Exocad CAD cervical finish line tube conforming snugly to the scalloped gingival sulcus
        const marginPts: THREE.Vector3[] = [];
        const mSegs = 36;
        for (let i = 0; i < mSegs; i++) {
          const a = (i / mSegs) * Math.PI * 2;
          const rx = spec.halfWidth * 0.86;
          const rz = spec.halfBL * 0.84;
          const mx = Math.cos(a) * rx;
          const mz = Math.sin(a) * rz;
          const my = -0.265 + 0.055 * Math.cos(a) * Math.cos(a);
          marginPts.push(new THREE.Vector3(mx, my, mz));
        }
        const marginCurve = new THREE.CatmullRomCurve3(marginPts, true);
        const marginGeo = new THREE.TubeGeometry(marginCurve, 44, 0.011, 8, true);
        const marginMat = new THREE.MeshBasicMaterial({
          color: '#0e858c',
          transparent: true,
          opacity: 0,
        });
        disposables.push(marginGeo, marginMat);
        const marginMesh = new THREE.Mesh(marginGeo, marginMat);
        marginMesh.position.set(spec.position[0], spec.position[1], spec.position[2]);
        marginMesh.rotation.order = 'YXZ';
        marginMesh.rotation.y = spec.rotationY;
        marginMesh.rotation.x = spec.tiltX;

        archRoot.add(mesh, marginMesh);
        toothItems.push({
          fdi: spec.fdi,
          kind: spec.kind,
          geo,
          mesh,
          marginMesh,
          marginMat,
          baseY: spec.position[1],
          mat,
          worldPos: new THREE.Vector3(...spec.position),
        });
      }

      // Interproximal Ceramic Connectors for Bridge (Ponte) & Full-Arch Protocol (Protocolo) modes!
      const connectorGroup = new THREE.Group();
      archRoot.add(connectorGroup);
      const connectorMat = new THREE.MeshPhysicalMaterial({
        color: VITA_SHADE_COLORS[shadeRef.current]?.bodyHex || '#EFE8D8',
        roughness: 0.16,
        metalness: 0.0,
        clearcoat: 0.92,
        clearcoatRoughness: 0.09,
        emissive: new THREE.Color('#0D5C63'),
        emissiveIntensity: 0.14,
      });
      const connectorGeo = new THREE.CapsuleGeometry(0.11, 0.22, 8, 16);
      disposables.push(connectorMat, connectorGeo);

      const connectorMeshes: Array<{
        leftFdi: number;
        rightFdi: number;
        mesh: THREE.Mesh;
      }> = [];
      for (let i = 0; i < toothItems.length - 1; i++) {
        const a = toothItems[i];
        const b = toothItems[i + 1];
        const mid = new THREE.Vector3().addVectors(a.worldPos, b.worldPos).multiplyScalar(0.5);
        mid.y += 0.02;
        const dir = new THREE.Vector3().subVectors(b.worldPos, a.worldPos).normalize();
        const cMesh = new THREE.Mesh(connectorGeo, connectorMat);
        cMesh.position.copy(mid);
        cMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        cMesh.visible = false;
        connectorGroup.add(cMesh);
        connectorMeshes.push({ leftFdi: a.fdi, rightFdi: b.fdi, mesh: cMesh });
      }

      // Sync vertex shading whenever VITA shade, selected teeth, or service type changes
      const updateArchVisuals = (nextShade: string, nextSelected: number[], srvId: string) => {
        const activeSet = new Set(nextSelected);
        const isEmaxLike = srvId === 'lente';
        const showConnectors = srvId === 'ponte' || srvId === 'protocolo';
        const shSpec = VITA_SHADE_COLORS[nextShade] || VITA_SHADE_COLORS.A1;
        connectorMat.color.set(shSpec.bodyHex);

        for (const item of toothItems) {
          const sel = activeSet.has(item.fdi);
          applyCrownVertexShading(
            item.geo,
            sel && isEmaxLike ? 'emax' : 'zirconia',
            sel ? nextShade : 'A2',
            { canineWarmth: item.kind === 'canine' && !sel }
          );
        }

        for (const conn of connectorMeshes) {
          conn.mesh.visible =
            showConnectors && activeSet.has(conn.leftFdi) && activeSet.has(conn.rightFdi);
        }
      };

      syncArchShadeRef.current = updateArchVisuals;
      updateArchVisuals(shadeRef.current, selectedTeethRef.current, serviceIdRef.current);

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
          toothItems.map((t) => t.mesh),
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
        syncArchShadeRef.current = null;
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
      };

      cameraPresetRef.current = (preset) => {
        if (preset === 'frontal') {
          camera.position.set(0, 1.55, 7.25);
          controls.target.set(0, -0.18, 0.15);
        } else if (preset === 'occlusal') {
          camera.position.set(0, 8.2, 1.35);
          controls.target.set(0, -0.25, -0.18);
        } else {
          camera.position.set(0, 5.2, 6.95);
          controls.target.set(0, -0.28, -0.18);
        }
        controls.update();
      };

      // Exocad translucent aqua-ceramic CAD highlight: unmistakable selection while keeping 100% of enamel anatomy crystal clear!
      const whiteTint = new THREE.Color('#ffffff');
      const selectedGlazeTint = new THREE.Color('#bce9e6');
      const hoverGlazeTint = new THREE.Color('#daf3f1');
      const cadEmissive = new THREE.Color('#0c7b82');
      const zeroEmissive = new THREE.Color('#000000');
      const naturalSheen = new THREE.Color('#e6dfd2');
      const cadSheen = new THREE.Color('#32bfc8');

      frameCallback = () => {
        const activeSet = new Set(selectedTeethRef.current);

        for (const item of toothItems) {
          const isSelected = activeSet.has(item.fdi);
          const isHovered = currentHoverFdi === item.fdi;

          // Subtle seated anatomical lift — tooth NEVER detaches from gingiva or pokes through cast base!
          const targetY = item.baseY + (isSelected ? 0.05 : 0) + (isHovered ? 0.03 : 0);
          item.mesh.position.y += (targetY - item.mesh.position.y) * 0.18;
          item.marginMesh.position.y = item.mesh.position.y;

          if (isSelected) {
            item.mat.color.lerp(selectedGlazeTint, 0.18);
            item.mat.emissive.lerp(cadEmissive, 0.18);
            item.mat.emissiveIntensity += ((isHovered ? 0.34 : 0.25) - item.mat.emissiveIntensity) * 0.18;
            item.mat.sheenColor.lerp(cadSheen, 0.18);
            item.mat.sheen = 0.72;
            item.mat.roughness = 0.12;
          } else if (isHovered) {
            item.mat.color.lerp(hoverGlazeTint, 0.18);
            item.mat.emissive.lerp(cadEmissive, 0.14);
            item.mat.emissiveIntensity += (0.12 - item.mat.emissiveIntensity) * 0.18;
            item.mat.sheenColor.lerp(cadSheen, 0.14);
            item.mat.sheen = 0.5;
            item.mat.roughness = 0.16;
          } else {
            item.mat.color.lerp(whiteTint, 0.16);
            item.mat.emissive.lerp(zeroEmissive, 0.16);
            item.mat.emissiveIntensity += (0 - item.mat.emissiveIntensity) * 0.18;
            item.mat.sheenColor.lerp(naturalSheen, 0.16);
            item.mat.sheen = 0.22;
            item.mat.roughness = 0.19;
          }

          const targetMarginOp = isSelected ? 0.85 : isHovered ? 0.45 : 0;
          item.marginMat.opacity += (targetMarginOp - item.marginMat.opacity) * 0.2;
        }
      };
    } else if (labMode === 'fresagem') {
      camera.position.set(4.4, 3.85, 4.9);
      controls.target.set(0, 0.12, 0);

      const millingRoot = new THREE.Group();
      scene.add(millingRoot);

      // Soft pedestal studio shadow
      const shadowGeo = new THREE.PlaneGeometry(6.2, 6.2);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: getSoftShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.6,
      });
      disposables.push(shadowGeo, shadowMat);
      const floorShadow = new THREE.Mesh(shadowGeo, shadowMat);
      floorShadow.rotation.x = -Math.PI / 2;
      floorShadow.position.y = -1.12;
      scene.add(floorShadow);

      const machTex = getMachinedMetalTextures();

      // Precision CNC Anodized Aluminum 98.5mm C-Clamp Holder (Roland DWX / VHF / Imes-Icore)
      const clampMat = new THREE.MeshPhysicalMaterial({
        color: '#3c4c54',
        metalness: 0.9,
        roughness: 0.26,
        bumpMap: machTex.bumpMap,
        bumpScale: 0.002,
        clearcoat: 0.28,
      });
      const steelBoltMat = new THREE.MeshPhysicalMaterial({
        color: '#c8d2d8',
        metalness: 0.95,
        roughness: 0.18,
      });

      // Open C-clamp ring (290° industrial mill holder with machined bevels)
      const clampShape = new THREE.Shape();
      clampShape.absarc(0, 0, 2.34, -Math.PI * 0.82, Math.PI * 0.82, false);
      clampShape.absarc(0, 0, 2.04, Math.PI * 0.82, -Math.PI * 0.82, true);
      clampShape.closePath();
      const clampGeo = new THREE.ExtrudeGeometry(clampShape, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 3,
        curveSegments: 64,
      });
      clampGeo.rotateX(-Math.PI / 2);
      clampGeo.translate(0, -0.12, 0);
      const clampMesh = new THREE.Mesh(clampGeo, clampMat);
      clampMesh.castShadow = true;
      clampMesh.receiveShadow = true;
      millingRoot.add(clampMesh);

      // 4 Stainless Socket-Head Clamping Bolts around the C-clamp fixture
      const boltGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.12, 6);
      [-2.1, -0.7, 0.7, 2.1].forEach((ang) => {
        const bolt = new THREE.Mesh(boltGeo, steelBoltMat);
        bolt.position.set(Math.cos(ang) * 2.19, 0.16, Math.sin(ang) * 2.19);
        millingRoot.add(bolt);
      });

      // Multilayer 98.5mm Presintered 3D Pro Zirconia Puck with stepped shoulder & laser-etched top spec!
      const puckSideTex = getZirconiaPuckSideTexture();
      const puckTopTex = getZirconiaPuckTopTexture();
      const discSideMat = new THREE.MeshPhysicalMaterial({
        map: puckSideTex,
        roughness: 0.44,
        metalness: 0.0,
        clearcoat: 0.08,
        transparent: true,
        opacity: 0.96,
      });
      const discTopMat = new THREE.MeshPhysicalMaterial({
        map: puckTopTex,
        roughness: 0.46,
        metalness: 0.0,
        clearcoat: 0.06,
        transparent: true,
        opacity: 0.96,
      });
      const discRimMat = new THREE.MeshPhysicalMaterial({
        color: '#efeae0',
        roughness: 0.48,
        metalness: 0.0,
        clearcoat: 0.06,
        transparent: true,
        opacity: 0.96,
      });
      const discInnerMat = new THREE.MeshPhysicalMaterial({
        map: puckSideTex,
        roughness: 0.5,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.92,
      });

      // Outer stepped shoulder rim (hollow flange around 1.94..2.04 so inner milling pocket stays 100% open!)
      const outerDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(1.94, 1.94, 0.58, 72, 1, true),
        discSideMat
      );
      const stepOuterWall = new THREE.Mesh(
        new THREE.CylinderGeometry(2.04, 2.04, 0.22, 72, 1, true),
        discRimMat
      );
      const stepTopRing = new THREE.Mesh(new THREE.RingGeometry(1.93, 2.04, 72), discRimMat);
      stepTopRing.rotation.x = -Math.PI / 2;
      stepTopRing.position.y = 0.11;
      const stepBottomRing = new THREE.Mesh(new THREE.RingGeometry(1.93, 2.04, 72), discRimMat);
      stepBottomRing.rotation.x = Math.PI / 2;
      stepBottomRing.position.y = -0.11;
      const topAnnulus = new THREE.Mesh(new THREE.RingGeometry(1.36, 1.94, 72), discTopMat);
      topAnnulus.rotation.x = -Math.PI / 2;
      topAnnulus.position.y = 0.29;
      const bottomAnnulus = new THREE.Mesh(new THREE.RingGeometry(1.36, 1.94, 72), discRimMat);
      bottomAnnulus.rotation.x = Math.PI / 2;
      bottomAnnulus.position.y = -0.29;
      const innerWall = new THREE.Mesh(
        new THREE.CylinderGeometry(1.36, 1.36, 0.58, 64, 1, true),
        discInnerMat
      );
      // Crisp chamfered inner pocket rim ring
      const pocketBevel = new THREE.Mesh(new THREE.TorusGeometry(1.365, 0.018, 12, 72), discRimMat);
      pocketBevel.rotation.x = Math.PI / 2;
      pocketBevel.position.y = 0.285;
      millingRoot.add(
        outerDisc,
        stepOuterWall,
        stepTopRing,
        stepBottomRing,
        topAnnulus,
        bottomAnnulus,
        innerWall,
        pocketBevel
      );

      // Authentic CAM Nesting: 3-Unit Anatomical Posterior Zirconia Bridge (Molar + Pontic Premolar + Premolar)
      // + Standalone Sculpted Molar #16 & Broad Anterior Central Incisor Crown!
      const molarGeo = createAnatomicalCrownGeometry('molar_1', { vitaShade: 'A2', highRes: false });
      const premolarGeo = createAnatomicalCrownGeometry('premolar_1', { vitaShade: 'A2', highRes: false });
      const premolar2Geo = createAnatomicalCrownGeometry('premolar_2', { vitaShade: 'A2', highRes: false });
      const incisorGeo = createAnatomicalCrownGeometry('central_incisor', { vitaShade: 'A1', highRes: false });
      const nestedMat = buildCrownMaterial('zirconia', 'A2');
      const sprueMat = new THREE.MeshPhysicalMaterial({ color: '#e3dac8', roughness: 0.46 });

      disposables.push(
        clampGeo,
        boltGeo,
        clampMat,
        steelBoltMat,
        discSideMat,
        discTopMat,
        discRimMat,
        discInnerMat,
        molarGeo,
        premolarGeo,
        premolar2Geo,
        incisorGeo,
        nestedMat,
        sprueMat
      );

      const nestedSpecs: Array<{
        geo: THREE.BufferGeometry;
        pos: [number, number, number];
        scale: [number, number, number];
        rotY: number;
      }> = [
        // 3-Unit Posterior Bridge along back arc
        { geo: molarGeo, pos: [-0.66, 0.02, -0.44], scale: [0.64, 0.6, 0.64], rotY: 0.22 },
        { geo: premolar2Geo, pos: [-0.04, 0.02, -0.66], scale: [0.66, 0.6, 0.66], rotY: 0.0 },
        { geo: premolarGeo, pos: [0.56, 0.02, -0.48], scale: [0.65, 0.6, 0.65], rotY: -0.26 },
        // Individual Molar #16 + Labial-facing Central Incisor #11 in front half
        { geo: molarGeo, pos: [-0.52, 0.02, 0.54], scale: [0.68, 0.62, 0.68], rotY: -0.35 },
        { geo: incisorGeo, pos: [0.54, 0.0, 0.48], scale: [0.74, 0.58, 0.74], rotY: 0.32 },
      ];

      nestedSpecs.forEach(({ geo, pos, scale, rotY }) => {
        const crown = new THREE.Mesh(geo, nestedMat);
        crown.position.set(...pos);
        crown.scale.set(...scale);
        crown.rotation.y = rotY;
        crown.castShadow = true;
        crown.receiveShadow = true;
        millingRoot.add(crown);

        // Tapered CAM sintering connector sprue attaching each crown to the 98.5mm disc frame
        const ang = Math.atan2(pos[2], pos[0]);
        const rCenter = Math.hypot(pos[0], pos[2]);
        const sprueLen = Math.max(0.28, 1.38 - rCenter - 0.14);
        const sprueMidR = rCenter + 0.16 + sprueLen * 0.5;
        const sprue = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.066, sprueLen, 14), sprueMat);
        sprue.position.set(Math.cos(ang) * sprueMidR, 0, Math.sin(ang) * sprueMidR);
        sprue.rotation.z = Math.PI / 2;
        sprue.rotation.y = -ang;
        millingRoot.add(sprue);
      });

      // Anatomical interproximal connectors uniting the 3-unit posterior zirconia bridge!
      const bridgeConnectorGeo = new THREE.CapsuleGeometry(0.11, 0.3, 8, 16);
      const bridgeConnectorMat = new THREE.MeshPhysicalMaterial({
        color: '#ebe0cc',
        roughness: 0.18,
        metalness: 0.0,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
      });
      disposables.push(bridgeConnectorGeo, bridgeConnectorMat);
      [
        [nestedSpecs[0].pos, nestedSpecs[1].pos],
        [nestedSpecs[1].pos, nestedSpecs[2].pos],
      ].forEach(([pA, pB]) => {
        const va = new THREE.Vector3(...pA);
        const vb = new THREE.Vector3(...pB);
        const mid = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);
        const dir = new THREE.Vector3().subVectors(vb, va).normalize();
        const conn = new THREE.Mesh(bridgeConnectorGeo, bridgeConnectorMat);
        conn.position.copy(mid);
        conn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        millingRoot.add(conn);
      });

      // Multi-pass Clinical Teal 5-Axis CAM Finishing Toolpath
      const toolpathGroup = new THREE.Group();
      const tpPoints: THREE.Vector3[] = [];
      for (let i = 0; i <= 200; i++) {
        const a = (i / 200) * Math.PI * 2;
        const r = 0.78 + Math.sin(a * 4) * 0.28;
        tpPoints.push(
          new THREE.Vector3(Math.cos(a) * r, 0.33 + Math.cos(a * 8) * 0.04, Math.sin(a) * r)
        );
      }
      const tpGeo = new THREE.BufferGeometry().setFromPoints(tpPoints);
      const tpMat = new THREE.LineBasicMaterial({ color: '#0D5C63', transparent: true, opacity: 0.85 });
      toolpathGroup.add(new THREE.Line(tpGeo, tpMat));
      millingRoot.add(toolpathGroup);
      disposables.push(tpGeo, tpMat);

      // Precision 5-Axis High-Speed Milling Spindle + Anodized Accent Ring + Collet Nut + Diamond Bur
      const spindle = new THREE.Group();
      const spindleBodyMat = new THREE.MeshPhysicalMaterial({
        color: '#6b7b84',
        metalness: 0.94,
        roughness: 0.16,
        bumpMap: machTex.bumpMap,
        bumpScale: 0.002,
      });
      const spindleAccentMat = new THREE.MeshPhysicalMaterial({
        color: '#0D5C63',
        metalness: 0.75,
        roughness: 0.22,
        clearcoat: 0.45,
      });
      const colletNutMat = new THREE.MeshPhysicalMaterial({
        color: '#253138',
        metalness: 0.88,
        roughness: 0.26,
      });
      const burShaftMat = new THREE.MeshPhysicalMaterial({
        color: '#aab9c2',
        metalness: 0.96,
        roughness: 0.12,
      });
      const diamondTipMat = new THREE.MeshPhysicalMaterial({
        color: '#0e858c',
        metalness: 0.76,
        roughness: 0.2,
        clearcoat: 0.55,
      });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.88, 36), spindleBodyMat);
      body.position.y = 1.06;
      const accentRing = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.205, 0.09, 36), spindleAccentMat);
      accentRing.position.y = 0.66;
      const collet = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.125, 0.24, 8), colletNutMat);
      collet.position.y = 0.49;
      const burShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.026, 0.56, 20), burShaftMat);
      burShaft.position.y = 0.16;
      const burTip = new THREE.Mesh(new THREE.SphereGeometry(0.046, 20, 20), diamondTipMat);
      burTip.position.y = -0.11;
      spindle.add(body, accentRing, collet, burShaft, burTip);
      millingRoot.add(spindle);
      disposables.push(spindleBodyMat, spindleAccentMat, colletNutMat, burShaftMat, diamondTipMat);

      cameraPresetRef.current = () => {
        camera.position.set(4.4, 3.85, 4.9);
        controls.target.set(0, 0.12, 0);
        controls.update();
      };

      let phase = 0;
      frameCallback = () => {
        const { millingSpeed: spd, showToolpath: showTp, xrayDisc: xray } = millingRef.current;
        phase += 0.015 * spd;
        const r = 0.78 + Math.sin(phase * 4) * 0.28;
        const sx = Math.cos(phase) * r;
        const sz = Math.sin(phase) * r;
        const sy = 0.41 + Math.cos(phase * 8) * 0.04;

        spindle.position.set(sx, sy, sz);
        spindle.rotation.z = -sx * 0.16;
        spindle.rotation.x = sz * 0.16;
        collet.rotation.y += 0.28 * Math.max(0.2, spd);

        toolpathGroup.visible = showTp;
        const op = xray ? 0.26 : 0.96;
        discSideMat.opacity = op;
        discTopMat.opacity = op;
        discRimMat.opacity = op;
        discInnerMat.opacity = xray ? 0.2 : 0.92;
        millingRoot.rotation.y += 0.0016;
      };
    } else {
      // Mode 3: Exploded Implant Layers with High-Res #16 Crown, Seamless Ti-Base & SLA Helical Implant
      camera.position.set(3.65, 2.95, 4.4);
      controls.target.set(0, -0.16, 0);

      const assembly = new THREE.Group();
      scene.add(assembly);

      const shadowGeo = new THREE.PlaneGeometry(3.0, 3.0);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: getSoftShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.68,
      });
      disposables.push(shadowGeo, shadowMat);
      const floorShadow = new THREE.Mesh(shadowGeo, shadowMat);
      floorShadow.rotation.x = -Math.PI / 2;
      floorShadow.position.y = -1.9;
      scene.add(floorShadow);

      const polarGrid = new THREE.PolarGridHelper(1.65, 12, 3, 64, 0xcad3d6, 0xe4e7e5);
      polarGrid.position.y = -1.91;
      scene.add(polarGrid);

      const crownGeo = createAnatomicalCrownGeometry('molar_1', {
        mirrorX: true,
        implantEmergence: true,
        highRes: true,
        vitaShade: 'A2',
      });
      applyCrownVertexShading(crownGeo, 'emax', 'A2');

      const crownMat = buildCrownMaterial('emax', 'A2');
      const wireMat = buildCrownMaterial('wireframe', 'A2');
      wireMat.transparent = true;
      wireMat.opacity = 0.24;
      disposables.push(crownGeo, crownMat, wireMat);

      const crownMesh = new THREE.Mesh(crownGeo, crownMat);
      crownMesh.scale.set(1.36, 1.2, 1.36);
      crownMesh.castShadow = true;
      crownMesh.receiveShadow = true;

      const wireMesh = new THREE.Mesh(crownGeo, wireMat);
      wireMesh.scale.set(1.385, 1.225, 1.385);

      const crownGroup = new THREE.Group();
      crownGroup.add(crownMesh, wireMesh);

      const screwGroup = createProstheticScrewGroup();
      const tiBaseGroup = createTiBaseGroup();
      const implantGroup = createImplantFixtureGroup();

      assembly.add(crownGroup, screwGroup, tiBaseGroup, implantGroup);

      cameraPresetRef.current = (preset) => {
        if (preset === 'occlusal') {
          camera.position.set(0.01, 5.2, 0.55);
          controls.target.set(0, 0.45, 0);
        } else if (preset === 'cervical') {
          camera.position.set(3.2, -0.15, 2.85);
          controls.target.set(0, -0.12, 0);
        } else {
          camera.position.set(3.65, 2.95, 4.4);
          controls.target.set(0, -0.16, 0);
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
        tiBaseGroup.visible = lyr.tibase;
        implantGroup.visible = lyr.implant;

        crownGroup.position.y = 0.46 + curExp * 0.96;
        screwGroup.position.y = 0.12 + curExp * 0.46;
        tiBaseGroup.position.y = -0.12 + curExp * 0.02;
        implantGroup.position.y = -0.25 - curExp * 0.3;

        assembly.rotation.y += 0.0034;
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
      requestAnimationFrame(() => {
        if (!container) return;
        const w = container.clientWidth || 720;
        const h = container.clientHeight || 500;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      cleanupEvents?.();
      controls.dispose();
      studioEnv.dispose();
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
                  ? 'Arcada Superior Anatômica · Clique nos dentes para simular orçamento'
                  : labMode === 'fresagem'
                    ? 'Bloco 98.5mm Multilayer · Etapa Fresagem / 3D no Fluxo Kanban'
                    : 'Molar #16 + Ti-Base + Implante SLA · Ficha de Notas Técnicas'}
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
                <>
                  <div className="pointer-events-none absolute top-4 left-4">
                    <div className="px-3.5 py-1.5 rounded-xl bg-white/92 backdrop-blur-sm border border-[#E2E0D8] text-xs font-mono-tech text-[#102027] shadow-xs">
                      {hoveredTooth
                        ? `Elemento FDI #${hoveredTooth} · Clique para ${selectedTeeth.includes(hoveredTooth) ? 'remover' : 'selecionar'}`
                        : `${selectedTeeth.length} elemento(s) marcado(s) na arcada`}
                    </div>
                  </div>
                  <div className="absolute bottom-4 left-4 flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'iso', label: '3/4 Estúdio' },
                        { id: 'frontal', label: 'Frontal / Sorriso' },
                        { id: 'occlusal', label: 'Vista Oclusal' },
                      ] as const
                    ).map((cam) => (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => cameraPresetRef.current?.(cam.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-white/92 hover:bg-white border border-[#DCDAD1] text-[11px] font-medium text-[#102027] shadow-xs transition cursor-pointer"
                      >
                        {cam.label}
                      </button>
                    ))}
                  </div>
                </>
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
                      {ARCH_PLACEMENTS.map((t) => {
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
                          { key: 'crown', label: 'Coroa anatômica #16 (E-max)' },
                          { key: 'wireframe', label: 'Malha STL Exocad' },
                          { key: 'screw', label: 'Parafuso protético CNC' },
                          { key: 'tibase', label: 'Pilar Ti-Base anodizado' },
                          { key: 'implant', label: 'Implante helicoidal SLA' },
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
