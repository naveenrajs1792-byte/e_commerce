import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import type { ColorwayMaterialPalette } from '../types/footwear';
import { dampValue, getScrollChoreography } from '../utils/scrollMath';
import { buildSneaker, type SneakerRig } from '../three/buildSneaker';
import { createSneakerTextures } from '../three/textures';

interface SneakerStageProps {
  scrollProgress: number;
  colorway: ColorwayMaterialPalette;
  manualExplode: number;
  resetSignal: number;
  fallbackImageUrl: string;
  onUserOrbitChange?: (isRotated: boolean) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function SneakerStage({
  scrollProgress,
  colorway,
  manualExplode,
  resetSignal,
  fallbackImageUrl,
  onUserOrbitChange,
}: SneakerStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const stateRef = useRef({
    scrollProgress,
    manualExplode,
    colorway,
    onUserOrbitChange,
  });

  const rigRef = useRef<SneakerRig | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const orbitRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    targetYaw: 0,
    targetPitch: 0,
    currentYaw: 0,
    currentPitch: 0,
    notifiedRotated: false,
  });

  // Keep refs updated without recreating WebGL renderer
  useEffect(() => {
    stateRef.current.scrollProgress = scrollProgress;
    stateRef.current.manualExplode = manualExplode;
    stateRef.current.onUserOrbitChange = onUserOrbitChange;
    requestRenderRef.current?.();
  }, [scrollProgress, manualExplode, onUserOrbitChange]);

  useEffect(() => {
    stateRef.current.colorway = colorway;
    if (rigRef.current) {
      rigRef.current.applyColorway(colorway);
      requestRenderRef.current?.();
    }
  }, [colorway]);

  useEffect(() => {
    if (resetSignal > 0) {
      orbitRef.current.targetYaw = 0;
      orbitRef.current.targetPitch = 0;
      orbitRef.current.notifiedRotated = false;
      stateRef.current.onUserOrbitChange?.(false);
      requestRenderRef.current?.();
    }
  }, [resetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0xe4e3de, 1);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe4e3de);
    scene.fog = new THREE.Fog(0xe4e3de, 12, 26);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 45);

    // Mandatory studio RoomEnvironment reflection map calibrated for realistic contrast
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.42;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Warm/cool sculpted studio lighting rig (strong form modeling, zero chalk blowout)
    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.48);
    keyLight.position.set(5.2, 5.4, 3.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 3.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xeef3fa, 0x6f685f, 0.62);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xd9e5fa, 0.72);
    rimLight.position.set(-4.8, 2.2, -3.6);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffffff, 1.15, 5.5, 2.8);
      softbox.position.set(-1.5, 4.0, 3.8);
      softbox.lookAt(0.5, 0.3, 0);
      scene.add(softbox);
    }

    // Procedural PBR textures & 10-layer sneaker rig
    const textures = createSneakerTextures(renderer.capabilities.getMaxAnisotropy());
    const rig = buildSneaker(textures, stateRef.current.colorway, isSoftwareGl);
    rigRef.current = rig;
    scene.add(rig.root);

    // Subtle matte cyclorama floor & contact shadow disc
    const floorGeo = new THREE.PlaneGeometry(36, 36);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xe0dfda,
      roughness: 0.96,
      metalness: 0.0,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.62;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const shadowGeo = new THREE.PlaneGeometry(4.1, 1.75);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.set(0.86, -0.6, 0);
    scene.add(shadowMesh);

    // Pre-compile shaders on real GPU only
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Initial snapped state so first paint is crisp and settled
    const initialNarrow = width < 960;
    const initAspectPullback = width / height < 1 ? (1 - width / height) * 6.2 : 0;
    const initTarget = getScrollChoreography(
      stateRef.current.scrollProgress,
      stateRef.current.manualExplode,
      initialNarrow,
    );

    const current = {
      camX: initTarget.cameraPos.x,
      camY: initTarget.cameraPos.y,
      camZ: initTarget.cameraPos.z + initAspectPullback,
      tarX: initTarget.cameraTarget.x,
      tarY: initTarget.cameraTarget.y,
      tarZ: initTarget.cameraTarget.z,
      shoeX: initTarget.shoePos.x,
      shoeY: initTarget.shoePos.y,
      shoeZ: initTarget.shoePos.z,
      rotX: initTarget.shoeRot.x,
      rotY: initTarget.shoeRot.y,
      rotZ: initTarget.shoeRot.z,
      explode: initTarget.explodeFactor,
      shadowOp: initTarget.shadowOpacity,
      shadowSc: initTarget.shadowScale,
    };

    const _lookTarget = new THREE.Vector3();
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTime = performance.now();

    const applyTransforms = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;

      const cw = container.clientWidth || window.innerWidth;
      const ch = container.clientHeight || window.innerHeight;
      const aspect = cw / Math.max(1, ch);
      const isNarrow = cw < 960;
      const aspectPullback = aspect < 1 ? (1 - aspect) * 6.2 : 0;

      const target = getScrollChoreography(
        stateRef.current.scrollProgress,
        stateRef.current.manualExplode,
        isNarrow,
      );
      const targetCamZ = target.cameraPos.z + aspectPullback;

      // Faster convergence on reduced-motion or software WebGL
      const lambda = prefersReducedMotion || isSoftwareGl ? 20 : 8.5;

      current.camX = dampValue(current.camX, target.cameraPos.x, lambda, dt);
      current.camY = dampValue(current.camY, target.cameraPos.y, lambda, dt);
      current.camZ = dampValue(current.camZ, targetCamZ, lambda, dt);
      current.tarX = dampValue(current.tarX, target.cameraTarget.x, lambda, dt);
      current.tarY = dampValue(current.tarY, target.cameraTarget.y, lambda, dt);
      current.tarZ = dampValue(current.tarZ, target.cameraTarget.z, lambda, dt);

      current.shoeX = dampValue(current.shoeX, target.shoePos.x, lambda, dt);
      current.shoeY = dampValue(current.shoeY, target.shoePos.y, lambda, dt);
      current.shoeZ = dampValue(current.shoeZ, target.shoePos.z, lambda, dt);

      orbitRef.current.currentYaw = dampValue(
        orbitRef.current.currentYaw,
        orbitRef.current.targetYaw,
        lambda,
        dt,
      );
      orbitRef.current.currentPitch = dampValue(
        orbitRef.current.currentPitch,
        orbitRef.current.targetPitch,
        lambda,
        dt,
      );

      current.rotX = dampValue(
        current.rotX,
        target.shoeRot.x + orbitRef.current.currentPitch,
        lambda,
        dt,
      );
      current.rotY = dampValue(
        current.rotY,
        target.shoeRot.y + orbitRef.current.currentYaw,
        lambda,
        dt,
      );
      current.rotZ = dampValue(current.rotZ, target.shoeRot.z, lambda, dt);

      current.explode = dampValue(current.explode, target.explodeFactor, lambda, dt);
      current.shadowOp = dampValue(current.shadowOp, target.shadowOpacity, lambda, dt);
      current.shadowSc = dampValue(current.shadowSc, target.shadowScale, lambda, dt);

      camera.position.set(current.camX, current.camY, current.camZ);
      _lookTarget.set(current.tarX, current.tarY, current.tarZ);
      camera.lookAt(_lookTarget);

      rig.root.position.set(current.shoeX, current.shoeY, current.shoeZ);
      rig.root.rotation.set(current.rotX, current.rotY, current.rotZ);

      const e = current.explode;
      rig.applyLayerOffsets({
        outsoleY: -0.74 * e,
        plateY: -0.46 * e,
        midsoleY: -0.18 * e,
        airPodY: -0.12 * e,
        insoleY: 0.14 * e,
        upperY: 0.36 * e,
        mudguardY: 0.28 * e,
        cageY: 0.42 * e,
        heelCounterY: 0.4 * e,
        tongueLacesY: 0.62 * e,
      });

      shadowMesh.position.x = current.shoeX;
      shadowMesh.scale.setScalar(current.shadowSc);
      shadowMat.opacity = current.shadowOp;

      // Determine whether damping still has remaining delta to settle
      const maxDelta = Math.max(
        Math.abs(current.camX - target.cameraPos.x),
        Math.abs(current.camY - target.cameraPos.y),
        Math.abs(current.camZ - targetCamZ),
        Math.abs(current.shoeX - target.shoePos.x),
        Math.abs(current.shoeY - target.shoePos.y),
        Math.abs(current.rotX - (target.shoeRot.x + orbitRef.current.currentPitch)),
        Math.abs(current.rotY - (target.shoeRot.y + orbitRef.current.currentYaw)),
        Math.abs(current.explode - target.explodeFactor),
        Math.abs(orbitRef.current.currentYaw - orbitRef.current.targetYaw),
        Math.abs(orbitRef.current.currentPitch - orbitRef.current.targetPitch),
      );
      return maxDelta > 0.002;
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const stillMoving = applyTransforms(now);
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || stillMoving)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;

    // First immediate settled render
    applyTransforms(performance.now());
    renderer.render(scene, camera);
    requestRender();

    // Pointer drag-to-orbit on canvas
    const onPointerDown = (e: PointerEvent) => {
      orbitRef.current.dragging = true;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!orbitRef.current.dragging) return;
      const dx = e.clientX - orbitRef.current.lastX;
      const dy = e.clientY - orbitRef.current.lastY;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      orbitRef.current.targetYaw += dx * 0.0085;
      orbitRef.current.targetPitch = Math.max(
        -0.85,
        Math.min(0.65, orbitRef.current.targetPitch + dy * 0.006),
      );
      if (!orbitRef.current.notifiedRotated && (Math.abs(orbitRef.current.targetYaw) > 0.06 || Math.abs(orbitRef.current.targetPitch) > 0.06)) {
        orbitRef.current.notifiedRotated = true;
        stateRef.current.onUserOrbitChange?.(true);
      }
      requestRender();
    };
    const onPointerUp = () => {
      orbitRef.current.dragging = false;
    };

    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => {
      setWebglUnavailable(false);
      requestRender();
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      requestRender();
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      requestRenderRef.current = null;
      rigRef.current = null;
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('resize', onResize);
      rig.dispose();
      textures.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#EAEAE6]">
        <img
          src={fallbackImageUrl}
          alt="Solen Stride performance sneaker"
          referrerPolicy="no-referrer"
          className="max-h-[70vh] max-w-[80vw] object-contain"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="sneaker-3d-canvas"
      className="absolute inset-0 cursor-grab active:cursor-grabbing select-none"
      aria-label="Interactive 3D sneaker model — drag to rotate"
    />
  );
}
