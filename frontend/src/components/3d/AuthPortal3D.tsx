import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundFX } from '../../utils/soundEffects';

export type AuthFocusState = 'none' | 'username' | 'email' | 'password' | 'interests';

interface AuthPortal3DProps {
  focusedField?: AuthFocusState;
  showPassword?: boolean;
  isSubmitting?: boolean;
  submittingLabel?: string;
  hasError?: boolean;
  typingPulse?: number;
  className?: string;
}

const _vec3 = new THREE.Vector3();
const _targetColor = new THREE.Color();

export function AuthPortal3D({
  focusedField = 'none',
  showPassword = false,
  isSubmitting = false,
  submittingLabel = 'Verifying Credentials...',
  hasError = false,
  typingPulse = 0,
  className = '',
}: AuthPortal3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);

  // Live reactive state refs so Three.js loop reads updates without re-mounting WebGL
  const stateRef = useRef({
    focusedField,
    showPassword,
    isSubmitting,
    hasError,
    typingPulse,
    pulseEnergy: 0,
  });

  useEffect(() => {
    stateRef.current.focusedField = focusedField;
    stateRef.current.showPassword = showPassword;
    stateRef.current.isSubmitting = isSubmitting;
    stateRef.current.hasError = hasError;
  }, [focusedField, showPassword, isSubmitting, hasError]);

  useEffect(() => {
    if (typingPulse > 0) {
      stateRef.current.pulseEnergy = Math.min(1.5, stateRef.current.pulseEnergy + 0.65);
    }
  }, [typingPulse]);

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
    scene.fog = new THREE.FogExp2(0x060913, 0.045);

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 400;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 7.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.domElement.style.outline = 'none';
    renderer.domElement.style.cursor = 'grab';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = false;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.2);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x818cf8, 0x060913, 1.3);
    scene.add(hemiLight);

    const coreLight = new THREE.PointLight(0x6366f1, 4.5, 12, 1.6);
    scene.add(coreLight);

    // Composite Multi-Part 3D Auth Vault Core
    const vaultGroup = new THREE.Group();
    scene.add(vaultGroup);

    // 1. Inner Faceted Crystal Core
    const crystalGeo = new THREE.OctahedronGeometry(0.95, 0);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0x6366f1,
      emissive: 0x312e81,
      emissiveIntensity: 0.55,
      metalness: 0.9,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    vaultGroup.add(crystalMesh);

    // 2. Wireframe Energy Cage
    const cageGeo = new THREE.IcosahedronGeometry(1.28, 1);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0xa5b4fc,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    vaultGroup.add(cageMesh);

    // 3. Three Counter-Rotating Gyroscopic Gimbal Rings
    const ring1Mat = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      metalness: 0.85,
      roughness: 0.18,
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.045, 18, 90), ring1Mat);
    ring1.rotation.x = Math.PI / 3;
    vaultGroup.add(ring1);

    const ring2Mat = new THREE.MeshStandardMaterial({
      color: 0xec4899,
      metalness: 0.85,
      roughness: 0.22,
    });
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.036, 18, 90), ring2Mat);
    ring2.rotation.y = Math.PI / 3;
    ring2.rotation.x = -Math.PI / 4;
    vaultGroup.add(ring2);

    const ring3Mat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.82,
      roughness: 0.25,
    });
    const ring3 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.025, 16, 96), ring3Mat);
    ring3.rotation.z = Math.PI / 5;
    vaultGroup.add(ring3);

    // 4. Orbiting FavourPoints (Amber) & Reputation (Emerald) Nodes
    const amberNode = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 24, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.5,
        metalness: 0.8,
        roughness: 0.15,
        clearcoat: 1.0,
      })
    );
    ring2.add(amberNode);
    amberNode.position.set(2.0, 0, 0);

    const emeraldNode = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 24, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.5,
        metalness: 0.8,
        roughness: 0.15,
        clearcoat: 1.0,
      })
    );
    ring2.add(emeraldNode);
    emeraldNode.position.set(-2.0, 0, 0);

    // 5. Security Shield Plates (4 orbiting curved plates that close when typing password)
    const shieldGroup = new THREE.Group();
    vaultGroup.add(shieldGroup);
    const shieldMat = new THREE.MeshPhysicalMaterial({
      color: 0x4f46e5,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.3,
      metalness: 0.85,
      roughness: 0.2,
      transparent: true,
      opacity: 0.72,
    });
    const shieldPlates: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.95, 0.08), shieldMat);
      const angle = (i * Math.PI) / 2;
      plate.position.set(Math.cos(angle) * 1.45, 0, Math.sin(angle) * 1.45);
      plate.rotation.y = -angle + Math.PI / 2;
      shieldGroup.add(plate);
      shieldPlates.push(plate);
    }

    // 6. Floating Ambient Starfield Particles
    const starCount = 140;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 14;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x818cf8,
      size: 0.06,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Raycaster for hover + click impulse
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(0, 0);
    let isPointerInside = false;

    const onPointerMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      isPointerInside = true;
    };

    const onPointerLeave = () => {
      isPointerInside = false;
      setHovered(false);
    };

    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(crystalMesh, false);
      if (hits.length > 0) {
        stateRef.current.pulseEnergy = 1.6;
        soundFX.playSelectPing();
      } else {
        stateRef.current.pulseEnergy = Math.max(stateRef.current.pulseEnergy, 0.8);
      }
    };

    const domElement = renderer.domElement;
    domElement.addEventListener('mousemove', onPointerMove);
    domElement.addEventListener('mouseleave', onPointerLeave);
    domElement.addEventListener('click', onClick);

    const clock = new THREE.Clock();
    let frameId = 0;

    const tick = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const s = stateRef.current;

      // Decay typing/click energy impulse smoothly
      s.pulseEnergy = THREE.MathUtils.damp(s.pulseEnergy, 0, 4.5, delta);

      // Determine target visual color based on auth form state
      if (s.hasError) {
        _targetColor.setHex(0xf43f5e); // Rose error
      } else if (s.isSubmitting) {
        _targetColor.setHex(0x10b981); // Emerald authenticating / creating account
      } else if (s.focusedField === 'interests') {
        _targetColor.setHex(0xc084fc); // Neon violet-aurora interests calibration
      } else if (s.focusedField === 'password') {
        _targetColor.setHex(s.showPassword ? 0xf59e0b : 0xa855f7); // Amber unlocked / Purple locked
      } else if (s.focusedField === 'username') {
        _targetColor.setHex(0x2dd4bf); // Teal-cyan alias creation
      } else if (s.focusedField === 'email') {
        _targetColor.setHex(0x38bdf8); // Cyan email scan
      } else {
        _targetColor.setHex(0x6366f1); // Default Indigo
      }

      crystalMat.color.lerp(_targetColor, 0.08);
      crystalMat.emissive.lerp(_targetColor, 0.06);
      coreLight.color.lerp(_targetColor, 0.08);
      coreLight.intensity = THREE.MathUtils.damp(
        coreLight.intensity,
        4.5 + s.pulseEnergy * 4.0 + (s.isSubmitting ? 3.5 : 0),
        6,
        delta
      );

      // Spin speed reacts to submitting + typing energy
      const spinBoost =
        1 +
        s.pulseEnergy * 2.4 +
        (s.isSubmitting ? 4.0 : s.focusedField === 'interests' ? 1.1 : 0);

      crystalMesh.rotation.y += delta * 0.9 * spinBoost;
      crystalMesh.rotation.x = Math.sin(elapsed * 0.8) * 0.25;
      cageMesh.rotation.y -= delta * 0.55 * spinBoost;
      cageMesh.rotation.z += delta * 0.25 * spinBoost;

      ring1.rotation.z += delta * 0.7 * spinBoost;
      ring1.rotation.y += delta * 0.3 * spinBoost;

      ring2.rotation.z -= delta * 0.55 * spinBoost;
      ring2.rotation.x += delta * 0.2 * spinBoost;

      ring3.rotation.y += delta * 0.4 * spinBoost;
      ring3.rotation.x = Math.sin(elapsed * 0.5) * 0.35;

      // Security shields contract inward when password is focused & hidden; expand outward when unlocked/email/interests
      const targetShieldRadius =
        s.focusedField === 'password' && !s.showPassword
          ? 1.18
          : s.focusedField === 'interests'
            ? 1.88
            : s.focusedField === 'email' || s.focusedField === 'username'
              ? 1.72
              : 1.48;
      shieldGroup.rotation.y += delta * (s.focusedField === 'password' ? 1.4 : 0.45) * spinBoost;
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        const plate = shieldPlates[i];
        const currR = Math.hypot(plate.position.x, plate.position.z);
        const nextR = THREE.MathUtils.damp(currR, targetShieldRadius, 6, delta);
        plate.position.set(Math.cos(angle) * nextR, Math.sin(elapsed * 2 + i) * 0.06, Math.sin(angle) * nextR);
      }

      // Scale pulse on typing/click
      const targetScale = 1 + s.pulseEnergy * 0.14;
      _vec3.set(targetScale, targetScale, targetScale);
      vaultGroup.scale.lerp(_vec3, 0.16);

      // Subtle pointer parallax tilt when not dragging
      if (isPointerInside) {
        vaultGroup.rotation.y = THREE.MathUtils.damp(vaultGroup.rotation.y, pointer.x * 0.35, 5, delta);
        vaultGroup.rotation.x = THREE.MathUtils.damp(vaultGroup.rotation.x, -pointer.y * 0.25, 5, delta);

        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObject(crystalMesh, false);
        const hitCore = hits.length > 0;
        setHovered((prev) => (prev !== hitCore ? hitCore : prev));
        domElement.style.cursor = hitCore ? 'pointer' : 'grab';
      } else {
        vaultGroup.rotation.y = THREE.MathUtils.damp(vaultGroup.rotation.y, 0, 3, delta);
        vaultGroup.rotation.x = THREE.MathUtils.damp(vaultGroup.rotation.x, 0, 3, delta);
      }

      starField.rotation.y += delta * 0.06;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(tick, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', handleResize);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      domElement.removeEventListener('mousemove', onPointerMove);
      domElement.removeEventListener('mouseleave', onPointerLeave);
      domElement.removeEventListener('click', onClick);

      if (isSoftwareGl) {
        clearTimeout(frameId);
      } else {
        cancelAnimationFrame(frameId);
      }

      controls.dispose();
      renderer.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      if (container.contains(domElement)) {
        container.removeChild(domElement);
      }
    };
  }, []);

  return (
    <div className={`relative w-full h-full select-none ${className}`}>
      <div ref={mountRef} className="w-full h-full touch-none" />
      <div className="pointer-events-none absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/85 border border-slate-700/80 px-2.5 sm:px-3 py-0.5 sm:py-1 text-[10px] font-mono text-slate-300 whitespace-nowrap max-w-[92%] truncate">
        {isSubmitting
          ? submittingLabel
          : hasError
            ? 'Verification Issue — Retry'
            : focusedField === 'interests'
              ? 'Calibrating Interests • Drag to Orbit'
              : focusedField === 'password'
                ? showPassword
                  ? 'Shield Unlocked • Password Visible'
                  : 'Vault Shield Engaged • Drag to Orbit'
                : focusedField === 'username'
                  ? 'Forging Identity Alias • Drag to Orbit'
                  : focusedField === 'email'
                    ? 'Scanning Identity • Drag to Orbit'
                    : hovered
                      ? 'Click Core to Pulse • Drag to Orbit'
                      : 'Interactive 3D Auth Vault • Drag or Click'}
      </div>
    </div>
  );
}
