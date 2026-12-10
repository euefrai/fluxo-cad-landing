import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Layers, Pause, Play, RotateCcw } from 'lucide-react';
import {
  buildCrownMaterial,
  createAnatomicalCrownGeometry,
  createImplantFixtureGroup,
  createProstheticScrewGroup,
  createTiBaseGeometry,
  VITA_SHADE_COLORS,
  type CadMaterialMode,
} from './dentalGeometry';

const MATERIAL_OPTIONS: Array<{ id: CadMaterialMode; label: string }> = [
  { id: 'zirconia', label: 'Zircônia' },
  { id: 'emax', label: 'Dissilicato E-max' },
  { id: 'wireframe', label: 'Malha STL' },
  { id: 'heatmap', label: 'Mapa Oclusal' },
];

export function HeroDentalScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [materialMode, setMaterialMode] = useState<CadMaterialMode>('zirconia');
  const [vitaShade, setVitaShade] = useState<string>('A2');
  const [explode, setExplode] = useState<number>(26);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);

  const stateRef = useRef({ materialMode, vitaShade, explode, autoRotate });
  stateRef.current = { materialMode, vitaShade, explode, autoRotate };

  const sceneApiRef = useRef<{
    updateMaterial: (mode: CadMaterialMode, shade: string) => void;
    resetCamera: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(3.5, 2.2, 4.5);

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

    // Bright dental studio reflection environment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 8.4;
    controls.target.set(0, 0.1, 0);

    // Sculptural dental photography studio lighting
    const hemi = new THREE.HemisphereLight('#ffffff', '#c5d1d4', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fffbf2', 1.65);
    keyLight.position.set(5.2, 7.0, 5.2);
    scene.add(keyLight);

    const coolRim = new THREE.DirectionalLight('#8ec5c9', 1.15);
    coolRim.position.set(-5.4, 3.2, -4.0);
    scene.add(coolRim);

    const warmBounce = new THREE.DirectionalLight('#e3cfa8', 0.65);
    warmBounce.position.set(2.8, -3.2, 3.0);
    scene.add(warmBounce);

    const assembly = new THREE.Group();
    scene.add(assembly);

    // 1. Sculpted Anatomical Molar Crown + delicate cervical finish line ring
    const crownGeo = createAnatomicalCrownGeometry('molar');
    let crownMat = buildCrownMaterial(stateRef.current.materialMode, stateRef.current.vitaShade);
    const crownMesh = new THREE.Mesh(crownGeo, crownMat);
    crownMesh.scale.set(0.96, 0.92, 0.96);

    const marginRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.012, 12, 64),
      new THREE.MeshBasicMaterial({ color: '#0D5C63', transparent: true, opacity: 0.48 })
    );
    marginRing.rotation.x = Math.PI / 2;
    marginRing.position.y = -0.68;

    const crownGroup = new THREE.Group();
    crownGroup.add(crownMesh, marginRing);
    assembly.add(crownGroup);

    // 2. Prosthetic Retention Screw
    const screwGroup = createProstheticScrewGroup();
    assembly.add(screwGroup);

    // 3. Anodized Champagne-Gold Titanium Ti-Base Abutment
    const tiBaseMat = new THREE.MeshPhysicalMaterial({
      color: '#c9a66b',
      metalness: 0.9,
      roughness: 0.22,
      clearcoat: 0.35,
    });
    const tiBaseMesh = new THREE.Mesh(createTiBaseGeometry(), tiBaseMat);
    assembly.add(tiBaseMesh);

    // 4. Precision Brushed Titanium Dental Implant Fixture
    const implantMat = new THREE.MeshPhysicalMaterial({
      color: '#8f9ea8',
      metalness: 0.9,
      roughness: 0.28,
      clearcoat: 0.2,
    });
    const implantGroup = createImplantFixtureGroup(implantMat);
    assembly.add(implantGroup);

    // 5. Studio Pedestal Measurement Reticle (Swiss precision aesthetic, soft shadow)
    const basePlatform = new THREE.Group();
    basePlatform.position.y = -1.82;

    const softShadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.12, 48),
      new THREE.MeshBasicMaterial({
        color: '#102027',
        transparent: true,
        opacity: 0.08,
      })
    );
    softShadowDisc.rotation.x = -Math.PI / 2;
    basePlatform.add(softShadowDisc);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.42, 1.445, 72),
      new THREE.MeshBasicMaterial({
        color: '#0D5C63',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.22,
      })
    );
    outerRing.rotation.x = -Math.PI / 2;
    basePlatform.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 0.935, 64),
      new THREE.MeshBasicMaterial({
        color: '#B08952',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.28,
      })
    );
    innerRing.rotation.x = -Math.PI / 2;
    basePlatform.add(innerRing);

    const gridHelper = new THREE.PolarGridHelper(1.55, 12, 3, 64, 0xcad3d6, 0xe1e4e2);
    gridHelper.position.y = -0.005;
    basePlatform.add(gridHelper);

    scene.add(basePlatform);

    sceneApiRef.current = {
      updateMaterial: (mode, shade) => {
        const nextMat = buildCrownMaterial(mode, shade);
        crownMesh.material = nextMat;
        crownMat.dispose();
        crownMat = nextMat;
        marginRing.visible = mode !== 'wireframe';
      },
      resetCamera: () => {
        camera.position.set(3.5, 2.2, 4.5);
        controls.target.set(0, 0.1, 0);
        controls.update();
      },
    };

    const clock = new THREE.Clock();
    let rafId = 0;
    let currentExplode = stateRef.current.explode / 100;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      const targetExplode = stateRef.current.explode / 100;
      currentExplode += (targetExplode - currentExplode) * 0.1;

      const bob = Math.sin(t * 1.2) * 0.03;
      crownGroup.position.y = 0.78 + currentExplode * 0.92 + bob;
      screwGroup.position.y = 0.18 + currentExplode * 0.42 + bob * 0.7;
      tiBaseMesh.position.y = -0.18 + currentExplode * 0.05 + bob * 0.4;
      implantGroup.position.y = -0.24 - currentExplode * 0.35;

      if (stateRef.current.autoRotate) {
        assembly.rotation.y += 0.004;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      crownGeo.dispose();
      crownMat.dispose();
      tiBaseMat.dispose();
      implantMat.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    sceneApiRef.current?.updateMaterial(materialMode, vitaShade);
  }, [materialMode, vitaShade]);

  return (
    <div className="rounded-3xl bg-white border border-[#E4E2DA] overflow-hidden shadow-clinical-lg">
      {/* Clean Clinical Header Strip */}
      <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-[#ECEAE3] bg-[#FAF9F6]">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-[#0D5C63]" />
          <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#3F535C] font-medium">
            Demo 3D Ilustrativa · Caso Prótese (#16)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-[#F2F5F5] border border-[#E2E0D8] text-[11px] font-medium text-[#374B54] transition cursor-pointer"
          >
            {autoRotate ? (
              <Pause className="w-3 h-3 text-[#0D5C63]" />
            ) : (
              <Play className="w-3 h-3 text-[#0D5C63]" />
            )}
            {autoRotate ? 'Pausar' : 'Girar'}
          </button>
          <button
            type="button"
            onClick={() => sceneApiRef.current?.resetCamera()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-[#F2F5F5] border border-[#E2E0D8] text-[11px] font-medium text-[#374B54] transition cursor-pointer"
            title="Recentralizar câmera"
          >
            <RotateCcw className="w-3 h-3 text-[#637680]" />
            Reset
          </button>
        </div>
      </div>

      {/* Bright Ceramic Studio Viewport */}
      <div className="relative h-[370px] sm:h-[430px] w-full studio-lightbox">
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          aria-label="Modelo 3D interativo de coroa molar em zircônia sobre pilar Ti-Base e implante"
        />

        {/* Refined Clinical Spec Callouts (top-left) */}
        <div className="pointer-events-none absolute top-4 left-4 flex flex-col gap-2">
          <div className="px-3 py-2 rounded-xl bg-white/88 backdrop-blur-sm border border-[#E2E0D8] shadow-xs">
            <div className="font-mono-tech text-[10px] uppercase text-[#6D7E87]">
              Espaço cimentante
            </div>
            <div className="font-mono-tech text-xs font-semibold text-[#102027]">0.05 mm · Padrão</div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white/88 backdrop-blur-sm border border-[#E2E0D8] shadow-xs">
            <div className="font-mono-tech text-[10px] uppercase text-[#6D7E87]">Material ativo</div>
            <div className="font-mono-tech text-xs font-semibold text-[#0D5C63]">
              {materialMode === 'zirconia'
                ? `Zircônia · VITA ${vitaShade}`
                : materialMode === 'emax'
                  ? `E-max · VITA ${vitaShade}`
                  : materialMode === 'wireframe'
                    ? 'Malha STL · 6.144 tri'
                    : 'Mapa de Espessura'}
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-3.5 right-4 px-3 py-1 rounded-full bg-white/88 border border-[#E2E0D8] text-[11px] text-[#52626B]">
          Arraste para girar 360° · Role para aproximar
        </div>
      </div>

      {/* Clean Laboratory Controls Footer */}
      <div className="p-4 sm:p-5 border-t border-[#ECEAE3] bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {MATERIAL_OPTIONS.map((opt) => {
              const active = materialMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMaterialMode(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer border ${
                    active
                      ? 'bg-[#0D5C63] text-white border-[#0D5C63]'
                      : 'bg-[#FAF9F6] text-[#4A5C65] border-[#E4E2DA] hover:border-[#0D5C63]/40 hover:text-[#102027]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {(materialMode === 'zirconia' || materialMode === 'emax') && (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono-tech uppercase text-[#75858E]">VITA</span>
              {Object.values(VITA_SHADE_COLORS).map((sh) => {
                const active = vitaShade === sh.label;
                return (
                  <button
                    key={sh.label}
                    type="button"
                    onClick={() => setVitaShade(sh.label)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-mono-tech font-medium flex items-center gap-1.5 border transition cursor-pointer ${
                      active
                        ? 'border-[#0D5C63] bg-[#F0F7F7] text-[#0D5C63]'
                        : 'border-[#E4E2DA] bg-white text-[#52626B] hover:border-[#BFC7CB]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-[#C6BFB2]"
                      style={{ backgroundColor: sh.hex }}
                    />
                    {sh.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Exploded View Instrument Slider */}
        <div className="flex items-center gap-3 pt-1">
          <div className="flex items-center gap-1.5 text-xs text-[#3F535C] font-medium whitespace-nowrap">
            <Layers className="w-3.5 h-3.5 text-[#0D5C63]" />
            Vista explodida
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={explode}
            onChange={(e) => setExplode(Number(e.target.value))}
            className="clinical-slider flex-1"
            aria-label="Separar camadas da prótese sobre implante em 3D"
          />
          <span className="font-mono-tech text-xs text-[#0D5C63] font-medium w-9 text-right tabular-nums">
            {explode}%
          </span>
        </div>
      </div>
    </div>
  );
}
