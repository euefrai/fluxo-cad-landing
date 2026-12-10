import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Layers, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import {
  buildCrownMaterial,
  createAnatomicalCrownGeometry,
  createImplantFixtureGroup,
  createProstheticScrewGroup,
  createTiBaseGeometry,
  VITA_SHADE_COLORS,
  type CadMaterialMode,
} from './dentalGeometry';

const MATERIAL_OPTIONS: Array<{ id: CadMaterialMode; label: string; badge: string }> = [
  { id: 'zirconia', label: 'Zircônia', badge: 'Multicamada' },
  { id: 'emax', label: 'E-max', badge: 'Dissilicato' },
  { id: 'wireframe', label: 'Malha STL', badge: 'Exocad Mesh' },
  { id: 'heatmap', label: 'Mapa Oclusal', badge: 'Espessura' },
];

export function HeroDentalScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [materialMode, setMaterialMode] = useState<CadMaterialMode>('zirconia');
  const [vitaShade, setVitaShade] = useState<string>('A1');
  const [explode, setExplode] = useState<number>(28);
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
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(3.4, 2.15, 4.35);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio IBL environment for realistic dental porcelain & machined titanium
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.1;
    controls.maxDistance = 8.2;
    controls.target.set(0, 0.12, 0);

    // Precision Studio Lights
    const keyLight = new THREE.DirectionalLight('#ffffff', 1.85);
    keyLight.position.set(4.5, 6.5, 5.0);
    scene.add(keyLight);

    const rimCyan = new THREE.DirectionalLight('#22d3ee', 1.55);
    rimCyan.position.set(-5.2, 3.0, -4.0);
    scene.add(rimCyan);

    const fillEmerald = new THREE.PointLight('#10b981', 1.2, 14);
    fillEmerald.position.set(2.5, -2.5, 3.5);
    scene.add(fillEmerald);

    // Root CAD Assembly
    const assembly = new THREE.Group();
    scene.add(assembly);

    // 1. Sculpted Anatomical Molar Crown + subtle inner wireframe halo
    const crownGeo = createAnatomicalCrownGeometry('molar');
    let crownMat = buildCrownMaterial(stateRef.current.materialMode, stateRef.current.vitaShade);
    const crownMesh = new THREE.Mesh(crownGeo, crownMat);
    crownMesh.scale.set(0.96, 0.92, 0.96);

    // Precision cervical margin luminous ring
    const marginRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.014, 12, 64),
      new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.72 })
    );
    marginRing.rotation.x = Math.PI / 2;
    marginRing.position.y = -0.68;

    const crownGroup = new THREE.Group();
    crownGroup.add(crownMesh, marginRing);
    assembly.add(crownGroup);

    // 2. Prosthetic Retention Screw
    const screwGroup = createProstheticScrewGroup();
    assembly.add(screwGroup);

    // 3. Titanium Ti-Base Abutment
    const tiBaseMat = new THREE.MeshPhysicalMaterial({
      color: '#d4b46e',
      metalness: 0.92,
      roughness: 0.2,
      clearcoat: 0.35,
    });
    const tiBaseMesh = new THREE.Mesh(createTiBaseGeometry(), tiBaseMat);
    assembly.add(tiBaseMesh);

    // 4. Helical Titanium Dental Implant Fixture
    const implantMat = new THREE.MeshPhysicalMaterial({
      color: '#b8c4d4',
      metalness: 0.94,
      roughness: 0.25,
      clearcoat: 0.25,
    });
    const implantGroup = createImplantFixtureGroup(implantMat);
    assembly.add(implantGroup);

    // 5. Translucent Gingival / CAD Reference Base Ring + Precision Reticle
    const basePlatform = new THREE.Group();
    basePlatform.position.y = -1.78;

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.45, 1.5, 72),
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.38,
      })
    );
    outerRing.rotation.x = -Math.PI / 2;
    basePlatform.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 0.945, 64),
      new THREE.MeshBasicMaterial({
        color: '#10b981',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.34,
      })
    );
    innerRing.rotation.x = -Math.PI / 2;
    basePlatform.add(innerRing);

    const gridHelper = new THREE.PolarGridHelper(1.65, 12, 4, 64, 0x164e63, 0x0f172a);
    gridHelper.position.y = -0.01;
    basePlatform.add(gridHelper);

    scene.add(basePlatform);

    // Ambient floating CAD micro-particles
    const pCount = 90;
    const pPositions = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const r = 1.6 + Math.random() * 2.2;
      const theta = Math.random() * Math.PI * 2;
      pPositions[i * 3] = Math.cos(theta) * r;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 3.4;
      pPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        color: '#38bdf8',
        size: 0.032,
        transparent: true,
        opacity: 0.45,
      })
    );
    scene.add(particles);

    sceneApiRef.current = {
      updateMaterial: (mode, shade) => {
        const nextMat = buildCrownMaterial(mode, shade);
        crownMesh.material = nextMat;
        crownMat.dispose();
        crownMat = nextMat;
        marginRing.visible = mode !== 'wireframe';
      },
      resetCamera: () => {
        camera.position.set(3.4, 2.15, 4.35);
        controls.target.set(0, 0.12, 0);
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

      // Smooth exploded layer positioning
      const bob = Math.sin(t * 1.45) * 0.04;
      crownGroup.position.y = 0.78 + currentExplode * 0.92 + bob;
      screwGroup.position.y = 0.18 + currentExplode * 0.42 + bob * 0.7;
      tiBaseMesh.position.y = -0.18 + currentExplode * 0.05 + bob * 0.4;
      implantGroup.position.y = -0.24 - currentExplode * 0.35;

      if (stateRef.current.autoRotate) {
        assembly.rotation.y += 0.0045;
      }
      particles.rotation.y = t * 0.05;
      outerRing.rotation.z = t * 0.12;

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 500;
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
      pGeo.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    sceneApiRef.current?.updateMaterial(materialMode, vitaShade);
  }, [materialMode, vitaShade]);

  return (
    <div className="relative rounded-3xl glass-panel overflow-hidden border border-cyan-500/25 shadow-2xl glow-cyan">
      {/* Top CAD Viewport Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800/80 bg-slate-950/65">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-mono-tech text-[11px] uppercase tracking-wider text-cyan-300 font-semibold">
            VIEWPORT 3D INTERATIVO • EXOCAD STL
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/70 text-[11px] text-slate-300 transition cursor-pointer"
            title={autoRotate ? 'Pausar rotação' : 'Ativar rotação'}
          >
            {autoRotate ? <Pause className="w-3 h-3 text-cyan-400" /> : <Play className="w-3 h-3 text-emerald-400" />}
            {autoRotate ? 'Girar' : 'Pausado'}
          </button>
          <button
            type="button"
            onClick={() => sceneApiRef.current?.resetCamera()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/70 text-[11px] text-slate-300 transition cursor-pointer"
            title="Centralizar câmera 3D"
          >
            <RotateCcw className="w-3 h-3 text-slate-400" />
            Reset
          </button>
        </div>
      </div>

      {/* 3D WebGL Canvas Area */}
      <div className="relative h-[370px] sm:h-[430px] w-full bg-[radial-gradient(ellipse_at_center,_rgba(14,116,144,0.22)_0%,_rgba(4,7,17,0.92)_72%)] bg-cad-grid-fine">
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          aria-label="Modelo 3D interativo de coroa odontológica sobre implante Ti-Base"
        />

        {/* Floating Precision HUD Chips */}
        <div className="pointer-events-none absolute top-3.5 left-3.5 flex flex-col gap-1.5">
          <div className="px-2.5 py-1.5 rounded-xl bg-slate-950/75 border border-cyan-500/25 backdrop-blur-md">
            <div className="font-mono-tech text-[10px] text-slate-400">ESPAÇO CIMENTANTE</div>
            <div className="font-mono-tech text-xs font-semibold text-cyan-300">0.05 mm • OK</div>
          </div>
          <div className="px-2.5 py-1.5 rounded-xl bg-slate-950/75 border border-emerald-500/25 backdrop-blur-md">
            <div className="font-mono-tech text-[10px] text-slate-400">ELEMENTO FDI • #16</div>
            <div className="font-mono-tech text-xs font-semibold text-emerald-300">
              {materialMode === 'zirconia'
                ? `Zircônia • Cor ${vitaShade}`
                : materialMode === 'emax'
                  ? `Dissilicato • Cor ${vitaShade}`
                  : materialMode === 'wireframe'
                    ? 'Malha STL • 6.144 Tri'
                    : 'Mapa Espessura CAD'}
            </div>
          </div>
        </div>

        {/* Interaction Hint */}
        <div className="pointer-events-none absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-slate-950/75 border border-slate-700/70 text-[10px] font-mono-tech text-slate-300 flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-cyan-400" />
          Arraste p/ girar 360° • Zoom
        </div>
      </div>

      {/* Bottom Interactive CAD Controls */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/80 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Material Switcher */}
          <div className="flex flex-wrap items-center gap-1.5">
            {MATERIAL_OPTIONS.map((opt) => {
              const active = materialMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMaterialMode(opt.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer border ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50 shadow-sm'
                      : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* VITA Shade Selector */}
          {(materialMode === 'zirconia' || materialMode === 'emax') && (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono-tech uppercase text-slate-500 mr-0.5">VITA</span>
              {Object.values(VITA_SHADE_COLORS).map((sh) => {
                const active = vitaShade === sh.label;
                return (
                  <button
                    key={sh.label}
                    type="button"
                    onClick={() => setVitaShade(sh.label)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-mono-tech font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                      active
                        ? 'border-cyan-400 bg-slate-800 text-white'
                        : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-slate-500/40"
                      style={{ backgroundColor: sh.hex }}
                    />
                    {sh.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Exploded View Slider */}
        <div className="flex items-center gap-3 pt-1">
          <div className="flex items-center gap-1.5 text-xs text-slate-300 font-medium whitespace-nowrap">
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            Vista Explodida
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={explode}
            onChange={(e) => setExplode(Number(e.target.value))}
            className="cad-slider flex-1"
            aria-label="Controle de vista explodida das camadas protéticas 3D"
          />
          <span className="font-mono-tech text-xs text-cyan-300 w-10 text-right tabular-nums">
            {explode}%
          </span>
        </div>
      </div>
    </div>
  );
}
