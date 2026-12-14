import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Layers,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Star,
  User as UserIcon,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useMarketplaceSkills } from '../../hooks/useSkills';
import type { ListingType, SkillResponse } from '../../types/api';
import { formatProficiency } from '../../utils/format';
import { soundFX } from '../../utils/soundEffects';

export interface SkillNodeData {
  id: string;
  skillId?: number;
  userId?: number;
  username: string;
  name: string;
  category: string;
  listingType: ListingType;
  proficiencyLevel: number;
  description?: string;
  color: string;
  fpReward: string;
  position: [number, number, number];
  isLive: boolean;
}

type NexusTheme = 'cyber' | 'solar' | 'emerald';
type NodeFilter = 'All' | 'Offered' | 'Wanted';

const CATEGORY_COLORS: Record<string, string> = {
  development: '#38bdf8',
  technology: '#818cf8',
  design: '#ec4899',
  art: '#f472b6',
  illustration: '#fb7185',
  sketching: '#ec4899',
  infrastructure: '#10b981',
  mobile: '#06b6d4',
  creative: '#f59e0b',
  music: '#a855f7',
  writing: '#34d399',
};

const PALETTE_FALLBACK = ['#38bdf8', '#818cf8', '#ec4899', '#10b981', '#f59e0b', '#a855f7'];

function pickSkillColor(skill: SkillResponse, idx: number): string {
  const catLower = skill.category.toLowerCase();
  for (const key of Object.keys(CATEGORY_COLORS)) {
    if (catLower.includes(key)) return CATEGORY_COLORS[key];
  }
  const nameLower = skill.name.toLowerCase();
  for (const key of Object.keys(CATEGORY_COLORS)) {
    if (nameLower.includes(key)) return CATEGORY_COLORS[key];
  }
  return PALETTE_FALLBACK[idx % PALETTE_FALLBACK.length];
}

function computeOrbitalPosition(index: number, total: number): [number, number, number] {
  const safeTotal = Math.max(total, 1);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const theta = index * goldenAngle * 2.1 + (index * Math.PI * 2) / safeTotal;
  const ringTier = index % 3;
  const radius = 3.35 + ringTier * 0.85 + (index / safeTotal) * 0.45;
  const y = Math.sin(index * 1.35) * 1.95;
  return [
    Number((Math.cos(theta) * radius).toFixed(3)),
    Number(y.toFixed(3)),
    Number((Math.sin(theta) * radius).toFixed(3)),
  ];
}

const FALLBACK_NODES: SkillNodeData[] = [
  {
    id: 'demo-1',
    username: 'arjun_dev',
    name: 'Full-Stack & Web3',
    category: 'Development',
    listingType: 'Offered',
    proficiencyLevel: 4.9,
    description: 'React, TypeScript, and C# distributed architecture mentorship.',
    color: '#38bdf8',
    fpReward: '1.5x FP',
    position: computeOrbitalPosition(0, 8),
    isLive: false,
  },
  {
    id: 'demo-2',
    username: 'maya_ai',
    name: 'AI & Data Eng',
    category: 'Technology',
    listingType: 'Offered',
    proficiencyLevel: 5.0,
    description: 'LLM fine-tuning, vector search, and model evaluation.',
    color: '#818cf8',
    fpReward: '2.0x FP',
    position: computeOrbitalPosition(1, 8),
    isLive: false,
  },
  {
    id: 'demo-3',
    username: 'zara_arts',
    name: 'Sketching & Concept Art',
    category: 'Design',
    listingType: 'Offered',
    proficiencyLevel: 4.8,
    description: 'Hand-drawn character sketching, wireframes, and ink illustrations.',
    color: '#ec4899',
    fpReward: '1.5x FP',
    position: computeOrbitalPosition(2, 8),
    isLive: false,
  },
  {
    id: 'demo-4',
    username: 'hamza_cloud',
    name: 'Cloud & DevOps',
    category: 'Infrastructure',
    listingType: 'Offered',
    proficiencyLevel: 4.7,
    description: 'Docker, Kubernetes, and automated CI/CD pipelines.',
    color: '#10b981',
    fpReward: '1.8x FP',
    position: computeOrbitalPosition(3, 8),
    isLive: false,
  },
  {
    id: 'demo-5',
    username: 'sara_mobile',
    name: 'Mobile Engineering',
    category: 'Mobile',
    listingType: 'Wanted',
    proficiencyLevel: 4.4,
    description: 'Looking to swap UI design reviews for Flutter animations.',
    color: '#06b6d4',
    fpReward: '1.6x FP',
    position: computeOrbitalPosition(4, 8),
    isLive: false,
  },
  {
    id: 'demo-6',
    username: 'ali_sound',
    name: 'Sound & Audio Arts',
    category: 'Creative',
    listingType: 'Offered',
    proficiencyLevel: 4.6,
    description: 'Procedural game audio synthesis and spatial sound design.',
    color: '#f59e0b',
    fpReward: '1.4x FP',
    position: computeOrbitalPosition(5, 8),
    isLive: false,
  },
  {
    id: 'demo-7',
    username: 'noor_3d',
    name: 'Three.js Shaders',
    category: 'Design',
    listingType: 'Wanted',
    proficiencyLevel: 4.2,
    description: 'Seeking GLSL shader coaching in exchange for Blender rigging.',
    color: '#a855f7',
    fpReward: '2.0x FP',
    position: computeOrbitalPosition(6, 8),
    isLive: false,
  },
];

const THEME_CONFIGS: Record<
  NexusTheme,
  { core: number; emissive: number; ring1: number; ring2: number; arc: number; label: string }
> = {
  cyber: {
    core: 0x38bdf8,
    emissive: 0x312e81,
    ring1: 0x6366f1,
    ring2: 0xec4899,
    arc: 0x38bdf8,
    label: 'Cyber',
  },
  solar: {
    core: 0xf59e0b,
    emissive: 0x7c2d12,
    ring1: 0xf97316,
    ring2: 0xfacc15,
    arc: 0xfbbf24,
    label: 'Solar',
  },
  emerald: {
    core: 0x10b981,
    emissive: 0x064e3b,
    ring1: 0x34d399,
    ring2: 0x06b6d4,
    arc: 0x34d399,
    label: 'Matrix',
  },
};

const _vec3 = new THREE.Vector3();
const _targetFocus = new THREE.Vector3();
const _dummyMatrix = new THREE.Object3D();

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.Points ||
      obj instanceof THREE.Line ||
      obj instanceof THREE.InstancedMesh
    ) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m.dispose());
    } else if (obj instanceof THREE.Sprite) {
      obj.material.map?.dispose();
      obj.material.dispose();
    }
  });
}

function createRadarTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 250);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    grad.addColorStop(0.45, 'rgba(99, 102, 241, 0.12)');
    grad.addColorStop(0.85, 'rgba(6, 182, 212, 0.04)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    [65, 115, 165, 215, 248].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle =
        idx % 2 === 0 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(168, 85, 247, 0.25)';
      ctx.lineWidth = idx === 4 ? 2 : 1.25;
      if (idx % 2 === 1) ctx.setLineDash([6, 8]);
      else ctx.setLineDash([]);
      ctx.stroke();
    });

    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 1;
    for (let a = 0; a < 12; a++) {
      const ang = (a * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 40, cy + Math.sin(ang) * 40);
      ctx.lineTo(cx + Math.cos(ang) * 248, cy + Math.sin(ang) * 248);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createNodeLabelSprite(
  node: SkillNodeData,
  maxAnisotropy: number
): THREE.Sprite | null {
  const canvas = document.createElement('canvas');
  canvas.width = 440;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Solid dark backdrop (no glass blur over WebGL)
  ctx.fillStyle = 'rgba(5, 9, 22, 0.94)';
  ctx.beginPath();
  ctx.roundRect(14, 14, 412, 116, 26);
  ctx.fill();

  ctx.strokeStyle = node.color;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Top accent dot
  ctx.fillStyle = node.listingType === 'Offered' ? '#10b981' : '#f59e0b';
  ctx.beginPath();
  ctx.arc(46, 52, 8, 0, Math.PI * 2);
  ctx.fill();

  // Skill Name (Line 1)
  const title = node.name.length > 21 ? `${node.name.slice(0, 19)}…` : node.name;
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 66, 52);

  // User + Type + Proficiency (Line 2)
  const meta = `@${node.username}  •  ${node.listingType}  ★ ${formatProficiency(node.proficiencyLevel)}`;
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 21px "JetBrains Mono", monospace';
  ctx.fillText(meta.slice(0, 32), 40, 96);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  const spriteMat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(2.1, 0.68, 1);
  return sprite;
}

interface SkillSwapNexus3DProps {
  className?: string;
  height?: string;
  onSelectSkill?: (skill: SkillNodeData) => void;
  onOpenSkillPage?: (skill: SkillNodeData) => void;
}

export function SkillSwapNexus3D({
  className = '',
  height,
  onSelectSkill,
  onOpenSkillPage,
}: SkillSwapNexus3DProps) {
  const navigate = useNavigate();
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [hoveredNode, setHoveredNode] = useState<SkillNodeData | null>(null);
  const [selectedNode, setSelectedNode] = useState<SkillNodeData | null>(null);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1.0);
  const [isMuted, setIsMuted] = useState(soundFX.muted);
  const [activeTheme, setActiveTheme] = useState<NexusTheme>('cyber');
  const [nodeFilter, setNodeFilter] = useState<NodeFilter>('All');
  const [isSwapping, setIsSwapping] = useState(false);

  // Live sync with C# backend /api/Skill (automatically updates when users add new skills like "Sketching"!)
  const liveSkillsQuery = useMarketplaceSkills({ listingType: 'All' }, true, 15_000);
  const liveSkills = liveSkillsQuery.data ?? [];
  const isLiveConnected = !liveSkillsQuery.isError && liveSkills.length > 0;

  const allNodes: SkillNodeData[] = useMemo(() => {
    if (liveSkills.length > 0) {
      const topSkills = liveSkills.slice(0, 22);
      return topSkills.map((s, idx) => ({
        id: `live-${s.id}`,
        skillId: s.id,
        userId: s.userId,
        username: s.username,
        name: s.name,
        category: s.category,
        listingType: s.listingType,
        proficiencyLevel: s.proficiencyLevel,
        description: s.description,
        color: pickSkillColor(s, idx),
        fpReward: s.listingType === 'Offered' ? '1.5x FP' : '1.0x Swap',
        position: computeOrbitalPosition(idx, topSkills.length),
        isLive: true,
      }));
    }
    return FALLBACK_NODES;
  }, [liveSkills]);

  const visibleNodes = useMemo(() => {
    if (nodeFilter === 'All') return allNodes;
    const filtered = allNodes.filter((n) => n.listingType === nodeFilter);
    return filtered.map((n, idx) => ({
      ...n,
      position: computeOrbitalPosition(idx, filtered.length),
    }));
  }, [allNodes, nodeFilter]);

  // Persistent scene object refs so live updates don't re-create WebGLRenderer
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const interactiveMeshesRef = useRef<THREE.Mesh[]>([]);
  const nodeGroupsRef = useRef<THREE.Group[]>([]);
  const packetsRef = useRef<
    { mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; progress: number; speed: number }[]
  >([]);
  const coreRefs = useRef<{
    coreMat: THREE.MeshPhysicalMaterial;
    ring1Mat: THREE.MeshStandardMaterial;
    ring2Mat: THREE.MeshStandardMaterial;
    coreLight: THREE.PointLight;
  } | null>(null);
  const focusStateRef = useRef<{ active: boolean; target: THREE.Vector3 }>({
    active: false,
    target: _targetFocus.set(0, 0, 0),
  });
  const onSelectSkillRef = useRef(onSelectSkill);
  onSelectSkillRef.current = onSelectSkill;

  const triggerSwapAnimationRef = useRef<(() => void) | null>(null);
  const resetCameraRef = useRef<(() => void) | null>(null);
  const speedRef = useRef(1.0);
  speedRef.current = speedMultiplier;

  const toggleSound = () => {
    const next = soundFX.toggleMute();
    setIsMuted(next);
  };

  // Helper to rebuild only the live skill nodes + energy arcs inside dynamicGroupRef
  const rebuildDynamicNodes = useCallback((nodes: SkillNodeData[], theme: NexusTheme) => {
    const dynamicGroup = dynamicGroupRef.current;
    const renderer = rendererRef.current;
    if (!dynamicGroup || !renderer) return;

    while (dynamicGroup.children.length > 0) {
      const child = dynamicGroup.children[0];
      dynamicGroup.remove(child);
      disposeObject3D(child);
    }

    interactiveMeshesRef.current = [];
    nodeGroupsRef.current = [];
    packetsRef.current = [];

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const themeCfg = THEME_CONFIGS[theme];

    nodes.forEach((nodeData) => {
      const nodeGroup = new THREE.Group();
      nodeGroup.position.set(...nodeData.position);
      nodeGroup.userData.baseY = nodeData.position[1];

      const colorHex = new THREE.Color(nodeData.color).getHex();
      const sphereRadius = 0.36 + ((nodeData.proficiencyLevel - 1) / 4) * 0.16;

      // 1. Metallic Glossy Skill Core
      const sphereMat = new THREE.MeshPhysicalMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.32,
        metalness: 0.85,
        roughness: 0.16,
        clearcoat: 1.0,
      });
      const sphereMesh = new THREE.Mesh(new THREE.SphereGeometry(sphereRadius, 28, 28), sphereMat);
      sphereMesh.userData = { isNode: true, data: nodeData, group: nodeGroup };
      nodeGroup.add(sphereMesh);
      interactiveMeshesRef.current.push(sphereMesh);

      // 2. Tilted Planetary Halo Ring
      const haloMat = new THREE.MeshStandardMaterial({
        color: nodeData.listingType === 'Offered' ? colorHex : 0xfbbf24,
        emissive: colorHex,
        emissiveIntensity: 0.25,
        metalness: 0.8,
        roughness: 0.2,
      });
      const haloMesh = new THREE.Mesh(
        new THREE.TorusGeometry(sphereRadius + 0.18, 0.025, 12, 48),
        haloMat
      );
      haloMesh.rotation.x = Math.PI / 2.6;
      haloMesh.rotation.y = Math.PI / 6;
      nodeGroup.add(haloMesh);

      // 3. Orbiting Deliverable Token Satellite
      const satMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          emissive: colorHex,
          emissiveIntensity: 0.35,
          metalness: 0.9,
          roughness: 0.1,
        })
      );
      satMesh.position.set(sphereRadius + 0.34, 0, 0);
      nodeGroup.add(satMesh);

      // 4. Crisp 2-Line Holographic Canvas Sprite (Skill Name + @username)
      const sprite = createNodeLabelSprite(nodeData, maxAnisotropy);
      if (sprite) {
        sprite.position.set(0, sphereRadius + 0.56, 0);
        nodeGroup.add(sprite);
      }

      dynamicGroup.add(nodeGroup);
      nodeGroupsRef.current.push(nodeGroup);
    });

    // Build Peer-to-Peer Energy Exchange Arcs connecting Offered <-> Wanted or neighbors
    if (nodes.length >= 2) {
      const arcCount = Math.min(nodes.length, 12);
      for (let i = 0; i < arcCount; i++) {
        const nodeA = nodes[i];
        const partnerIdx = (i + 2) % nodes.length;
        const nodeB = nodes[partnerIdx];
        if (nodeA.id === nodeB.id) continue;

        const posA = new THREE.Vector3(...nodeA.position);
        const posB = new THREE.Vector3(...nodeB.position);
        const mid = new THREE.Vector3()
          .addVectors(posA, posB)
          .multiplyScalar(0.5)
          .add(new THREE.Vector3(0, 1.05, 0));

        const curve = new THREE.QuadraticBezierCurve3(posA, mid, posB);
        const points = curve.getPoints(44);
        const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
        const lineMat = new THREE.LineBasicMaterial({
          color: themeCfg.arc,
          transparent: true,
          opacity: 0.35,
        });
        dynamicGroup.add(new THREE.Line(lineGeo, lineMat));

        // Packet 1 (A -> B)
        const packetMat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x38bdf8 : 0xf472b6,
        });
        const packetMesh = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), packetMat);
        dynamicGroup.add(packetMesh);

        packetsRef.current.push({
          mesh: packetMesh,
          curve,
          progress: Math.random(),
          speed: 0.2 + Math.random() * 0.14,
        });
      }
    }
  }, []);

  // Initialize Three.js WebGL Scene Once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040712, 0.036);
    sceneRef.current = scene;

    const width = container.clientWidth || 800;
    const heightPx = container.clientHeight || 560;
    const isCompactViewport = width < 540;

    const camera = new THREE.PerspectiveCamera(45, width / heightPx, 0.1, 100);
    camera.position.set(0, isCompactViewport ? 3.3 : 3.1, isCompactViewport ? 12.6 : 10.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: true,
    });
    renderer.setSize(width, heightPx);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.domElement.style.outline = 'none';
    renderer.domElement.style.cursor = 'grab';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.minDistance = 4.2;
    controls.maxDistance = 17;
    controls.maxPolarAngle = Math.PI / 1.65;
    controls.minPolarAngle = Math.PI / 7;

    let isUserDragging = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.55;

    controls.addEventListener('start', () => {
      isUserDragging = true;
      controls.autoRotate = false;
      focusStateRef.current.active = false;
      renderer.domElement.style.cursor = 'grabbing';
    });
    controls.addEventListener('end', () => {
      isUserDragging = false;
      renderer.domElement.style.cursor = 'grab';
    });

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const keyLight = new THREE.DirectionalLight(0xfff4e8, 2.4);
    keyLight.position.set(6, 9, 6);
    scene.add(keyLight);

    const fillLight = new THREE.HemisphereLight(0x818cf8, 0x040712, 1.3);
    scene.add(fillLight);

    const coreLight = new THREE.PointLight(0x38bdf8, 5.0, 14, 1.6);
    scene.add(coreLight);

    // 1. Holographic Cyber Radar Ground Plane
    const radarTex = createRadarTexture(renderer.capabilities.getMaxAnisotropy());
    const radarPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshBasicMaterial({
        map: radarTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    radarPlane.rotation.x = -Math.PI / 2;
    radarPlane.position.y = -3.15;
    scene.add(radarPlane);

    // 1b. Expanding Holographic Radar Scan Wave on Floor
    const radarWaveMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const radarWave = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 64), radarWaveMat);
    radarWave.rotation.x = -Math.PI / 2;
    radarWave.position.y = -3.12;
    scene.add(radarWave);

    // 2. Multi-Part Central SkillSwap Core Assembly
    const centralGroup = new THREE.Group();
    scene.add(centralGroup);

    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x312e81,
      emissiveIntensity: 0.45,
      metalness: 0.92,
      roughness: 0.08,
      clearcoat: 1.0,
    });
    const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 0), coreMat);
    centralGroup.add(coreMesh);

    const cageMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.48, 1),
      new THREE.MeshBasicMaterial({
        color: 0x818cf8,
        wireframe: true,
        transparent: true,
        opacity: 0.25,
      })
    );
    centralGroup.add(cageMesh);

    const ring1Mat = new THREE.MeshStandardMaterial({
      color: 0x6366f1,
      roughness: 0.18,
      metalness: 0.85,
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.038, 18, 100), ring1Mat);
    ring1.rotation.x = Math.PI / 3;
    centralGroup.add(ring1);

    const ring2Mat = new THREE.MeshStandardMaterial({
      color: 0xec4899,
      roughness: 0.18,
      metalness: 0.85,
    });
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.03, 18, 100), ring2Mat);
    ring2.rotation.x = -Math.PI / 3.4;
    ring2.rotation.y = Math.PI / 4;
    centralGroup.add(ring2);

    coreRefs.current = { coreMat, ring1Mat, ring2Mat, coreLight };

    // 3. Instanced Orbital Data Shards Belt (36 crystalline shards)
    const shardCount = 36;
    const shardGeo = new THREE.OctahedronGeometry(0.08, 0);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x6366f1,
      emissiveIntensity: 0.4,
      metalness: 0.9,
      roughness: 0.15,
    });
    const shardBelt = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
    shardBelt.frustumCulled = false;
    for (let i = 0; i < shardCount; i++) {
      const angle = (i / shardCount) * Math.PI * 2;
      const r = 2.65 + (i % 3) * 0.18;
      _dummyMatrix.position.set(
        Math.cos(angle) * r,
        Math.sin(angle * 3) * 0.28,
        Math.sin(angle) * r
      );
      _dummyMatrix.rotation.set(angle, angle * 2, 0);
      const s = 0.75 + (i % 3) * 0.25;
      _dummyMatrix.scale.set(s, s, s);
      _dummyMatrix.updateMatrix();
      shardBelt.setMatrixAt(i, _dummyMatrix.matrix);
    }
    shardBelt.instanceMatrix.needsUpdate = true;
    shardBelt.computeBoundingSphere();
    centralGroup.add(shardBelt);

    // 4. Deep 3D Cyber Starfield Nebula (400 stars)
    const starCount = 400;
    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color(0x38bdf8),
      new THREE.Color(0x818cf8),
      new THREE.Color(0xec4899),
      new THREE.Color(0x34d399),
    ];
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 28;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 18;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 24 - 2;
      const c = palette[i % palette.length];
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starField = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        size: 0.09,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(starField);

    // 5. Dynamic Group for Live Skill Nodes + Exchange Arcs
    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);
    dynamicGroupRef.current = dynamicGroup;

    // 6. Swap Particle Burst System (140 particles)
    const particleCount = 140;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleVelocities: THREE.Vector3[] = [];
    for (let i = 0; i < particleCount; i++) {
      particleVelocities.push(new THREE.Vector3());
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.14,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    const particleSystem = new THREE.Points(particleGeo, particleMat);
    scene.add(particleSystem);

    let particleLife = 0;

    // 6b. Swap Shockwave Torus Ring
    const shockwaveMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockwaveMesh = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.045, 16, 80), shockwaveMat);
    shockwaveMesh.rotation.x = Math.PI / 2.3;
    shockwaveMesh.visible = false;
    scene.add(shockwaveMesh);
    let shockwaveLife = 0;

    triggerSwapAnimationRef.current = () => {
      soundFX.playSwapSimulation();
      setIsSwapping(true);
      particleLife = 1.0;
      particleMat.opacity = 1.0;
      shockwaveLife = 1.0;
      shockwaveMesh.visible = true;
      shockwaveMesh.scale.set(0.8, 0.8, 0.8);
      shockwaveMat.opacity = 0.95;

      const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        posAttr.setXYZ(i, 0, 0, 0);
        particleVelocities[i]
          .set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2)
          .normalize()
          .multiplyScalar(3.5 + Math.random() * 4.5);
      }
      posAttr.needsUpdate = true;
      coreLight.intensity = 16.0;
      setTimeout(() => setIsSwapping(false), 950);
    };

    resetCameraRef.current = () => {
      focusStateRef.current.target.set(0, 0, 0);
      focusStateRef.current.active = true;
      const compact = (container.clientWidth || 800) < 540;
      camera.position.set(0, compact ? 3.3 : 3.1, compact ? 12.6 : 10.6);
    };

    // Raycasting for Hover & Click Fly-To
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-999, -999);
    let lastHoveredId: string | null = null;

    const onPointerMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshesRef.current, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData.data as SkillNodeData;
        setSelectedNode(data);
        focusStateRef.current.target.set(...data.position).multiplyScalar(0.45);
        focusStateRef.current.active = true;
        soundFX.playSelectPing();
        if (onSelectSkillRef.current) {
          onSelectSkillRef.current(data);
        }
      }
    };

    const domElement = renderer.domElement;
    domElement.addEventListener('mousemove', onPointerMove);
    domElement.addEventListener('click', onClick);

    // Build initial nodes
    rebuildDynamicNodes(visibleNodes, activeTheme);

    const clock = new THREE.Clock();
    let animId = 0;

    const tick = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const speed = speedRef.current;

      // Rotate core, gentle breathing & radar pulse wave
      centralGroup.rotation.y += delta * 0.42 * speed;
      centralGroup.position.y = Math.sin(elapsed * 0.9) * 0.09;
      coreMesh.rotation.x += delta * 0.25 * speed;
      cageMesh.rotation.y -= delta * 0.32 * speed;
      ring1.rotation.z += delta * 0.55 * speed;
      ring2.rotation.z -= delta * 0.4 * speed;
      shardBelt.rotation.y -= delta * 0.28 * speed;
      radarPlane.rotation.z += delta * 0.06 * speed;
      starField.rotation.y += delta * 0.025 * speed;

      const waveProgress = (elapsed * 0.38 * speed) % 1;
      const waveScale = 0.6 + waveProgress * 5.8;
      radarWave.scale.set(waveScale, waveScale, 1);
      radarWaveMat.opacity = (1 - waveProgress) * 0.36;

      if (coreLight.intensity > 5.0) {
        coreLight.intensity = THREE.MathUtils.damp(coreLight.intensity, 5.0, 5, delta);
      }

      // Smoothly fly controls.target toward clicked node
      if (focusStateRef.current.active) {
        controls.target.x = THREE.MathUtils.damp(controls.target.x, focusStateRef.current.target.x, 5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, focusStateRef.current.target.y, 5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, focusStateRef.current.target.z, 5, delta);
        if (controls.target.distanceTo(focusStateRef.current.target) < 0.02) {
          focusStateRef.current.active = false;
        }
      }

      // Orbit satellites & gently levitate skill nodes
      nodeGroupsRef.current.forEach((grp, i) => {
        const baseY = typeof grp.userData.baseY === 'number' ? grp.userData.baseY : grp.position.y;
        grp.position.y = baseY + Math.sin(elapsed * 1.45 * speed + i * 0.85) * 0.12;

        const sat = grp.children[2];
        if (sat) {
          sat.rotation.y += delta * 2.2 * speed;
          const r = 0.78;
          const a = elapsed * 1.45 * speed + i;
          sat.position.set(Math.cos(a) * r, Math.sin(a * 0.9) * 0.25, Math.sin(a) * r);
        }
        const halo = grp.children[1];
        if (halo) {
          halo.rotation.z += delta * 0.9 * speed;
        }
      });

      // Animate energy packets along curves
      packetsRef.current.forEach((item) => {
        item.progress += delta * item.speed * speed;
        if (item.progress > 1.0) item.progress = 0;
        const pt = item.curve.getPoint(item.progress);
        item.mesh.position.copy(pt);
      });

      // Animate swap shockwave torus
      if (shockwaveLife > 0) {
        shockwaveLife -= delta * 1.15;
        const t = 1 - Math.max(0, shockwaveLife);
        const s = 0.9 + t * 5.2;
        shockwaveMesh.scale.set(s, s, s);
        shockwaveMesh.rotation.z += delta * 1.4;
        shockwaveMat.opacity = Math.max(0, shockwaveLife * 0.85);
        if (shockwaveLife <= 0) {
          shockwaveMesh.visible = false;
        }
      }

      // Animate particle burst
      if (particleLife > 0) {
        particleLife -= delta * 1.15;
        particleMat.opacity = Math.max(0, particleLife);
        const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < particleCount; i++) {
          posAttr.setXYZ(
            i,
            posAttr.getX(i) + particleVelocities[i].x * delta,
            posAttr.getY(i) + particleVelocities[i].y * delta,
            posAttr.getZ(i) + particleVelocities[i].z * delta
          );
        }
        posAttr.needsUpdate = true;
      }

      // Hover raycasting
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshesRef.current, false);
      if (hits.length > 0) {
        const hitData = hits[0].object.userData.data as SkillNodeData;
        const hitGroup = hits[0].object.userData.group as THREE.Group;

        if (lastHoveredId !== hitData.id) {
          lastHoveredId = hitData.id;
          setHoveredNode(hitData);
          soundFX.playHoverBlip();
        }
        _vec3.set(1.24, 1.24, 1.24);
        hitGroup.scale.lerp(_vec3, 0.16);
        domElement.style.cursor = 'pointer';
        controls.autoRotate = false;
      } else {
        if (lastHoveredId !== null) {
          lastHoveredId = null;
          setHoveredNode(null);
        }
        _vec3.set(1, 1, 1);
        nodeGroupsRef.current.forEach((grp) => grp.scale.lerp(_vec3, 0.12));
        domElement.style.cursor = isUserDragging ? 'grabbing' : 'grab';
        controls.autoRotate = !isUserDragging && !focusStateRef.current.active;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            animId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            animId = window.setTimeout(tick, 80);
          }
        };
        animId = window.setTimeout(poll, 5);
      } else {
        animId = requestAnimationFrame(tick);
      }
    };

    tick();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', handleResize);

    const onContextLost = (event: Event) => {
      event.preventDefault();
      if (isSoftwareGl) clearTimeout(animId);
      else cancelAnimationFrame(animId);
    };

    const onContextRestored = () => {
      tick();
    };

    domElement.addEventListener('webglcontextlost', onContextLost, false);
    domElement.addEventListener('webglcontextrestored', onContextRestored, false);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      domElement.removeEventListener('mousemove', onPointerMove);
      domElement.removeEventListener('click', onClick);
      domElement.removeEventListener('webglcontextlost', onContextLost);
      domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (isSoftwareGl) clearTimeout(animId);
      else cancelAnimationFrame(animId);

      controls.dispose();
      radarTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();

      if (container.contains(domElement)) {
        container.removeChild(domElement);
      }
    };
  }, []);

  // Dynamically sync live backend skills & theme colors without destroying WebGL context
  useEffect(() => {
    rebuildDynamicNodes(visibleNodes, activeTheme);
    if (coreRefs.current) {
      const cfg = THEME_CONFIGS[activeTheme];
      coreRefs.current.coreMat.color.setHex(cfg.core);
      coreRefs.current.coreMat.emissive.setHex(cfg.emissive);
      coreRefs.current.ring1Mat.color.setHex(cfg.ring1);
      coreRefs.current.ring2Mat.color.setHex(cfg.ring2);
      coreRefs.current.coreLight.color.setHex(cfg.core);
    }
  }, [visibleNodes, activeTheme, rebuildDynamicNodes]);

  const handleSimulateSwap = useCallback(() => {
    triggerSwapAnimationRef.current?.();
  }, []);

  const handleResetCamera = useCallback(() => {
    setSelectedNode(null);
    resetCameraRef.current?.();
  }, []);

  const activeNode = hoveredNode || selectedNode;
  const themeOrder: NexusTheme[] = ['cyber', 'solar', 'emerald'];
  const cycleTheme = () => {
    const nextIdx = (themeOrder.indexOf(activeTheme) + 1) % themeOrder.length;
    setActiveTheme(themeOrder[nextIdx]);
  };
  const fallbackHeightClass = !height && !/\bh-/.test(className) ? 'h-[400px] sm:h-[540px]' : '';

  return (
    <div
      className={`relative w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-cyan-500/30 bg-[#040712] text-white shadow-2xl ${fallbackHeightClass} ${className}`}
      style={height ? { height } : undefined}
    >
      {/* Top Header HUD (No backdrop-blur over WebGL per software-GL rule; crisp rgba surface) */}
      <div className="absolute top-2.5 left-2.5 right-2.5 sm:top-3.5 sm:left-3.5 sm:right-3.5 z-10 flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#070c1c]/95 px-2.5 sm:px-3 py-1 sm:py-1.5 border border-cyan-500/35 shadow-lg min-w-0">
          <Sparkles className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
          <span className="text-[11px] sm:text-xs font-extrabold tracking-tight text-white truncate">
            <span className="sm:hidden">3D Nexus</span>
            <span className="hidden sm:inline">SkillSwap 3D Nexus</span>
          </span>
          <span
            className={`text-[10px] font-mono font-bold px-1.5 sm:px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
              isLiveConnected
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/35'
            }`}
          >
            <span className="sm:hidden">
              {isLiveConnected ? `LIVE • ${visibleNodes.length}` : `${visibleNodes.length}`}
            </span>
            <span className="hidden sm:inline">
              {isLiveConnected ? `LIVE • ${visibleNodes.length} SKILLS` : `PREVIEW • ${visibleNodes.length}`}
            </span>
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => liveSkillsQuery.refetch()}
            title="Sync latest skills from C# backend"
            aria-label="Sync latest skills"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#070c1c]/95 border border-cyan-500/30 text-cyan-300 hover:text-white hover:border-cyan-400 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${liveSkillsQuery.isFetching ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-label={isMuted ? 'Unmute procedural sound' : 'Mute procedural sound'}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#070c1c]/95 border border-slate-700 text-slate-300 hover:text-white hover:border-indigo-400 transition-colors"
          >
            {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Live Inspected Node Card (Responsive width + close trigger on mobile) */}
      {activeNode && (
        <div className="absolute top-12 left-2.5 right-2.5 sm:top-14 sm:left-3.5 sm:right-auto sm:w-72 z-20 rounded-2xl border border-cyan-500/40 bg-[#070c1c]/95 p-3 sm:p-3.5 shadow-2xl animate-fade-in">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span
                  className="inline-block text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: `${activeNode.color}25`, color: activeNode.color }}
                >
                  {activeNode.category}
                </span>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                    activeNode.listingType === 'Offered'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {activeNode.listingType}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-white truncate">{activeNode.name}</h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedNode(null);
                setHoveredNode(null);
              }}
              aria-label="Close skill preview"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-700 text-slate-400 hover:text-white hover:border-cyan-400 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-300 font-mono border-t border-slate-800 pt-2">
            <span className="inline-flex items-center gap-1 text-cyan-300 truncate">
              <UserIcon className="h-3 w-3 shrink-0" />@{activeNode.username}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-400 shrink-0">
              <Star className="h-3 w-3 fill-current" />
              {formatProficiency(activeNode.proficiencyLevel)}/5
            </span>
          </div>

          {activeNode.description && (
            <p className="mt-1.5 text-[11px] text-slate-400 line-clamp-2 leading-snug">
              {activeNode.description}
            </p>
          )}

          {activeNode.skillId && (
            <button
              type="button"
              onClick={() => {
                if (onOpenSkillPage) {
                  onOpenSkillPage(activeNode);
                } else {
                  navigate(`/skills/${activeNode.skillId}`);
                }
              }}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white hover:brightness-110 transition-all"
            >
              <span>Open Skill Page</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      {/* 3D WebGL Canvas Mount */}
      <div ref={mountRef} className="h-full w-full select-none touch-none" />

      {/* Collapsible Bottom Control Dock (Zero Center Viewport Occlusion) */}
      <div
        className={`absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-all duration-300 pointer-events-auto max-w-[96vw] ${
          hudCollapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setHudCollapsed((c) => !c)}
          className="mb-1 inline-flex items-center gap-1 rounded-t-lg bg-[#070c1c]/95 px-3 py-1 text-[10px] font-mono font-semibold text-slate-400 hover:text-white border border-b-0 border-cyan-500/25 transition-colors"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="h-3 w-3" />
              <span>Show 3D Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-2xl border border-cyan-500/30 bg-[#060a18]/95 p-1.5 sm:p-2 sm:px-3 shadow-2xl">
          <button
            type="button"
            onClick={handleSimulateSwap}
            disabled={isSwapping}
            className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold text-white transition-all shadow-md ${
              isSwapping
                ? 'bg-pink-600 scale-95'
                : 'bg-gradient-to-r from-cyan-500 via-indigo-600 to-pink-600 hover:brightness-110 active:scale-95'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>{isSwapping ? 'Swapping...' : 'Swap Pulse'}</span>
          </button>

          {/* Filter Offered / Wanted */}
          <div className="flex items-center gap-0.5 bg-slate-900 rounded-lg p-0.5 border border-slate-800 text-[10px] font-mono">
            {(['All', 'Offered', 'Wanted'] as NodeFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setNodeFilter(f)}
                className={`px-1.5 sm:px-2 py-1 rounded-md transition-colors ${
                  nodeFilter === f ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Mobile Compact Theme Cycle Button */}
          <button
            type="button"
            onClick={cycleTheme}
            title="Switch 3D Theme"
            className="sm:hidden inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-1 text-[10px] font-mono font-bold text-indigo-300 border border-slate-800 hover:text-white transition-colors"
          >
            <Layers className="h-3 w-3" />
            <span>{THEME_CONFIGS[activeTheme].label}</span>
          </button>

          {/* Desktop Theme Switcher */}
          <div className="hidden sm:flex items-center gap-0.5 bg-slate-900 rounded-lg p-0.5 border border-slate-800 text-[10px] font-mono">
            <Layers className="h-3 w-3 text-slate-500 mx-1" />
            {themeOrder.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveTheme(t)}
                className={`px-2 py-1 rounded-md transition-colors ${
                  activeTheme === t
                    ? 'bg-indigo-600 text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {THEME_CONFIGS[t].label}
              </button>
            ))}
          </div>

          {/* Orbit Speed */}
          <div className="flex items-center gap-0.5 bg-slate-900 rounded-lg p-0.5 border border-slate-800 text-[10px] font-mono">
            {[0.5, 1.0, 2.0].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setSpeedMultiplier(v)}
                className={`px-1.5 py-1 rounded-md transition-colors ${
                  speedMultiplier === v
                    ? 'bg-purple-600 text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {v}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetCamera}
            title="Reset camera"
            aria-label="Reset camera"
            className="flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:text-white border border-slate-800 transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
