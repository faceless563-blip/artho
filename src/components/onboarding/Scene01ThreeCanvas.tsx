import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { ARTHO_LOGO_PRIMARY } from "../../constants/assets";

interface Scene01ThreeCanvasProps {
  reducedMotion: boolean;
  progress: number; // 0..1 across Scene 01
  logoUrl?: string;
}

const _bgColorStart = new THREE.Color(0x060a09);
const _bgColorMid = new THREE.Color(0x0a1612);
const _bgColorEnd = new THREE.Color(0x162922);
const _bgScratch = new THREE.Color();

function createBrushedMetalTexture(
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#888888";
    ctx.fillRect(0, 0, 256, 256);
    for (let r = 124; r >= 6; r -= 2) {
      const shade = 118 + Math.round(Math.sin(r * 0.47) * 24);
      ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.needsUpdate = true;
  return tex;
}

function createArchitecturalLedgerShape(
  outerR: number,
  innerR: number,
): THREE.Shape {
  const shape = new THREE.Shape();
  const sides = 12;
  for (let i = 0; i <= sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const hole = new THREE.Path();
  for (let i = 0; i <= sides; i++) {
    const a = -(i / sides) * Math.PI * 2 + Math.PI / sides;
    const x = Math.cos(a) * innerR;
    const y = Math.sin(a) * innerR;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  shape.holes.push(hole);
  return shape;
}

function createTakaMonogramGroup(
  goldMat: THREE.Material,
  emeraldAccentMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();

  // Vertical architectural pillar of Taka emblem
  const stemShape = new THREE.Shape();
  stemShape.moveTo(-0.075, -0.44);
  stemShape.lineTo(0.075, -0.44);
  stemShape.lineTo(0.075, 0.44);
  stemShape.lineTo(-0.075, 0.44);
  stemShape.closePath();

  const stemGeo = new THREE.ExtrudeGeometry(stemShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  stemGeo.center();
  const stemMesh = new THREE.Mesh(stemGeo, goldMat);
  stemMesh.position.set(-0.06, 0, 0);
  group.add(stemMesh);

  // Horizontal precision crossbar
  const barGeo = new THREE.BoxGeometry(0.56, 0.095, 0.075);
  const barMesh = new THREE.Mesh(barGeo, goldMat);
  barMesh.position.set(0.02, 0.14, 0.01);
  group.add(barMesh);

  // Lower curved arc representing currency vault / balance arc
  const arcGeo = new THREE.TorusGeometry(0.24, 0.048, 14, 36, Math.PI * 1.15);
  const arcMesh = new THREE.Mesh(arcGeo, emeraldAccentMat);
  arcMesh.position.set(0.06, -0.13, 0);
  arcMesh.rotation.z = -Math.PI * 0.92;
  group.add(arcMesh);

  // Upper crest dot / jewel
  const crownGeo = new THREE.OctahedronGeometry(0.075, 0);
  const crownMesh = new THREE.Mesh(crownGeo, goldMat);
  crownMesh.position.set(-0.18, 0.38, 0.02);
  group.add(crownMesh);

  return group;
}

const Scene01FallbackVisual: React.FC<{ logoUrl?: string; progress: number }> = ({
  logoUrl,
  progress,
}) => {
  const glowOpacity = 0.25 + progress * 0.4;
  return (
    <div
      data-testid="scene01-fallback"
      className="absolute inset-0 flex items-center justify-center overflow-hidden bg-[#060a09]"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: glowOpacity,
          background:
            "radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.34) 0%, rgba(11, 93, 70, 0.18) 38%, rgba(6, 10, 9, 0.98) 76%)",
        }}
      />
      <div className="relative flex items-center justify-center">
        <div className="w-48 h-48 tablet:w-64 tablet:h-64 rounded-full border border-emerald-400/25 flex items-center justify-center shadow-[0_0_80px_rgba(16,185,129,0.18)]">
          <div className="w-36 h-36 tablet:w-48 tablet:h-48 rounded-full border border-amber-200/30 bg-gradient-to-br from-[#0e2922] via-[#091815] to-[#060b0a] flex items-center justify-center p-6">
            <img
              src={logoUrl || ARTHO_LOGO_PRIMARY}
              alt="Artho emblem"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-contain opacity-95 shadow-lg"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export const Scene01ThreeCanvas: React.FC<Scene01ThreeCanvasProps> = ({
  reducedMotion,
  progress,
  logoUrl,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === "undefined") return;

    // Detect software WebGL vs GPU safely
    let isSoftwareGl = false;
    let hasWebGl = false;
    try {
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2") || probe.getContext("webgl");
      if (gl) {
        hasWebGl = true;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || "");
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
          gpu,
        );
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    } catch {
      hasWebGl = false;
    }

    if (!hasWebGl) {
      setWebglFailed(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    canvas.addEventListener("webglcontextlost", handleContextLost, false);

    // Scene, camera, studio IBL & fog (guarded so any mobile GPU shader issue falls back cleanly)
    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];
    let brushedTex: THREE.CanvasTexture | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;

    let disposed = false;
    let frameId = 0;
    let resizeObserver: ResizeObserver | null = null;
    let handleVisibilityChange: (() => void) | null = null;
    let handleResize: (() => void) | null = null;

    try {
      const scene = new THREE.Scene();
      scene.background = _bgColorStart.clone();
      scene.fog = new THREE.FogExp2(0x060a09, 0.075);

      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 45);
      camera.position.set(-0.55, 0.55, 6.4);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      // 3-Point Warm/Emerald Studio Lighting
      const hemi = new THREE.HemisphereLight(0xa7e3cf, 0x0b1210, 0.88);
      scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4dd, 2.7);
    keyLight.position.set(4.5, 5.2, 4.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -3.2;
      keyLight.shadow.camera.right = 3.2;
      keyLight.shadow.camera.top = 3.2;
      keyLight.shadow.camera.bottom = -3.2;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const emeraldRim = new THREE.PointLight(0x10b981, 8.2, 15, 2);
    emeraldRim.position.set(-2.4, 1.4, -1.9);
    scene.add(emeraldRim);

    const warmFill = new THREE.PointLight(0xedd090, 3.6, 13, 2);
    warmFill.position.set(2.5, -1.3, 2.6);
    scene.add(warmFill);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xd1fae5, 3.4, 4.5, 1.6);
      softbox.position.set(0, 3.6, 2.6);
      softbox.lookAt(0, 0, 0);
      scene.add(softbox);
    }

    // Procedural brushed texture
    brushedTex = createBrushedMetalTexture(renderer);

    // Materials (varied roughness >= 0.25 between adjacent elements)

    const obsidianRingMat = new THREE.MeshStandardMaterial({
      color: 0x0f1f1a,
      metalness: 0.78,
      roughness: 0.56,
      bumpMap: brushedTex,
      bumpScale: 0.012,
    });
    disposableMaterials.push(obsidianRingMat);

    const emeraldAnodizedMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b7d5f,
      metalness: 0.82,
      roughness: 0.28,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
      bumpMap: brushedTex,
      bumpScale: 0.008,
    });
    disposableMaterials.push(emeraldAnodizedMat);

    const brushedGoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9b468,
      metalness: 0.94,
      roughness: 0.16,
      anisotropy: 0.75,
      clearcoat: 0.35,
    });
    disposableMaterials.push(brushedGoldMat);

    const opticalGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdffaf0,
      metalness: 0.04,
      roughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.88,
      transparent: true,
      opacity: isSoftwareGl ? 0.32 : 0.96,
      ior: 1.54,
      thickness: 1.1,
      attenuationColor: new THREE.Color(0x10b981),
      attenuationDistance: 2.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false,
    });
    disposableMaterials.push(opticalGlassMat);

    const slateMat = new THREE.MeshStandardMaterial({
      color: 0x162923,
      metalness: 0.62,
      roughness: 0.42,
    });
    disposableMaterials.push(slateMat);

    // Composite Hero Group
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // 1. Outer 12-facet beveled obsidian collar
    const outerShape = createArchitecturalLedgerShape(1.42, 1.12);
    const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    outerGeo.center();
    disposableGeometries.push(outerGeo);
    const outerMesh = new THREE.Mesh(outerGeo, obsidianRingMat);
    outerMesh.castShadow = !isSoftwareGl;
    outerMesh.receiveShadow = !isSoftwareGl;
    heroGroup.add(outerMesh);

    // 2. Inner precision emerald bezel
    const innerRingShape = createArchitecturalLedgerShape(1.08, 0.92);
    const innerRingGeo = new THREE.ExtrudeGeometry(innerRingShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    innerRingGeo.center();
    disposableGeometries.push(innerRingGeo);
    const innerRingMesh = new THREE.Mesh(innerRingGeo, emeraldAnodizedMat);
    innerRingMesh.position.z = 0.02;
    heroGroup.add(innerRingMesh);

    // 3. Lathe precision champagne-gold chamfer trim
    const lathePts = [
      new THREE.Vector2(0.88, -0.11),
      new THREE.Vector2(0.92, -0.09),
      new THREE.Vector2(0.92, 0.09),
      new THREE.Vector2(0.88, 0.11),
      new THREE.Vector2(0.85, 0.08),
      new THREE.Vector2(0.85, -0.08),
    ];
    const latheGeo = new THREE.LatheGeometry(lathePts, 48);
    latheGeo.rotateX(Math.PI / 2);
    disposableGeometries.push(latheGeo);
    const collarMesh = new THREE.Mesh(latheGeo, brushedGoldMat);
    heroGroup.add(collarMesh);

    // 4. Sculpted Taka Emblem inside optical glass core
    const emblemGroup = createTakaMonogramGroup(
      brushedGoldMat,
      emeraldAnodizedMat,
    );
    emblemGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        disposableGeometries.push(child.geometry);
      }
    });
    heroGroup.add(emblemGroup);

    // 5. Optical glass medallion core
    const glassDiscGeo = new THREE.CylinderGeometry(0.84, 0.84, 0.14, 48);
    glassDiscGeo.rotateX(Math.PI / 2);
    disposableGeometries.push(glassDiscGeo);
    const glassDiscMesh = new THREE.Mesh(glassDiscGeo, opticalGlassMat);
    glassDiscMesh.renderOrder = 2;
    heroGroup.add(glassDiscMesh);

    // 6. Three staggered precision orbital rings (Income / Spending / Goals)
    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);

    const ringSpecs = [
      { radius: 1.88, tube: 0.016, tiltX: 1.15, tiltY: 0.32, mat: brushedGoldMat },
      { radius: 2.24, tube: 0.013, tiltX: -0.78, tiltY: 0.58, mat: emeraldAnodizedMat },
      { radius: 2.65, tube: 0.011, tiltX: 0.44, tiltY: -0.68, mat: slateMat },
    ];
    const orbitRingMeshes: THREE.Mesh[] = [];
    ringSpecs.forEach((spec) => {
      const geo = new THREE.TorusGeometry(spec.radius, spec.tube, 12, 96);
      disposableGeometries.push(geo);
      const mesh = new THREE.Mesh(geo, spec.mat);
      mesh.rotation.set(spec.tiltX, spec.tiltY, 0);
      orbitGroup.add(mesh);
      orbitRingMeshes.push(mesh);
    });

    // 7. Instanced translucent architectural ledger plates in depth
    const tileCount = 16;
    const tileGeo = new THREE.BoxGeometry(0.32, 0.2, 0.028);
    disposableGeometries.push(tileGeo);
    const tileMat = new THREE.MeshPhysicalMaterial({
      color: 0x16382d,
      metalness: 0.45,
      roughness: 0.22,
      clearcoat: 0.8,
      transparent: true,
      opacity: 0.85,
    });
    disposableMaterials.push(tileMat);

    const tileInstances = new THREE.InstancedMesh(tileGeo, tileMat, tileCount);
    tileInstances.frustumCulled = false;
    const dummy = new THREE.Object3D();
    const tileMeta: Array<{
      angle: number;
      radius: number;
      yBase: number;
      speed: number;
      tilt: number;
    }> = [];

    for (let i = 0; i < tileCount; i++) {
      const angle = (i / tileCount) * Math.PI * 2;
      const radius = 2.0 + (i % 4) * 0.45;
      const yBase = ((i % 5) - 2) * 0.42;
      const speed = 0.08 + (i % 3) * 0.035;
      const tilt = ((i % 2) * 2 - 1) * 0.25;
      tileMeta.push({ angle, radius, yBase, speed, tilt });

      dummy.position.set(
        Math.cos(angle) * radius,
        yBase,
        Math.sin(angle) * radius - 0.6,
      );
      dummy.rotation.set(tilt, -angle, 0.08);
      const s = 0.72 + (i % 3) * 0.16;
      dummy.scale.set(s, s, 1);
      dummy.updateMatrix();
      tileInstances.setMatrixAt(i, dummy.matrix);
    }
    tileInstances.instanceMatrix.needsUpdate = true;
    tileInstances.computeBoundingSphere();
    scene.add(tileInstances);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Lifecycle & animation loop with software-WebGL pacing and visibility pause
    const startTimeMs = performance.now();
    let lastTimeMs = startTimeMs;
    // Slight negative Y look target lifts the 3D composition into upper-middle stage above typography
    const _lookTarget = new THREE.Vector3(0, -0.48, 0);

    const updateScene = (elapsed: number, delta: number) => {
      const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
      const isStatic = reducedMotionRef.current;

      // Smooth dark charcoal -> warm emerald dusk progression across Scene 01
      if (p < 0.6) {
        _bgScratch.copy(_bgColorStart).lerp(_bgColorMid, p / 0.6);
      } else {
        _bgScratch.copy(_bgColorMid).lerp(_bgColorEnd, (p - 0.6) / 0.4);
      }
      if (scene.background instanceof THREE.Color) {
        scene.background.copy(_bgScratch);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_bgScratch);
      }

      // Exponential camera choreography
      const targetCamX = isStatic ? 0 : THREE.MathUtils.lerp(-0.55, 0.18, p);
      const targetCamY = isStatic ? -0.18 : THREE.MathUtils.lerp(0.42, -0.16, p);
      const targetCamZ = isStatic ? 4.85 : THREE.MathUtils.lerp(6.4, 4.55, p);

      const dampFactor = 1 - Math.exp(-3.2 * Math.min(delta, 0.1));
      camera.position.x = THREE.MathUtils.lerp(
        camera.position.x,
        targetCamX,
        dampFactor,
      );
      camera.position.y = THREE.MathUtils.lerp(
        camera.position.y,
        targetCamY,
        dampFactor,
      );
      camera.position.z = THREE.MathUtils.lerp(
        camera.position.z,
        targetCamZ,
        dampFactor,
      );
      camera.lookAt(_lookTarget);

      if (!isStatic) {
        heroGroup.rotation.y = Math.sin(elapsed * 0.48) * 0.28 + p * 0.35;
        heroGroup.rotation.x = Math.cos(elapsed * 0.35) * 0.1;
        heroGroup.position.y = Math.sin(elapsed * 1.1) * 0.055;

        orbitRingMeshes.forEach((mesh, idx) => {
          mesh.rotation.z += delta * (0.14 + idx * 0.05) * (idx % 2 === 0 ? 1 : -1);
          mesh.rotation.y += delta * 0.08;
        });

        for (let i = 0; i < tileCount; i++) {
          const meta = tileMeta[i];
          const a = meta.angle + elapsed * meta.speed;
          dummy.position.set(
            Math.cos(a) * meta.radius,
            meta.yBase + Math.sin(elapsed * 0.9 + i) * 0.08,
            Math.sin(a) * meta.radius - 0.55,
          );
          dummy.rotation.set(meta.tilt, -a + Math.PI / 2, 0.06);
          const s = 0.72 + (i % 3) * 0.16;
          dummy.scale.set(s, s, 1);
          dummy.updateMatrix();
          tileInstances.setMatrixAt(i, dummy.matrix);
        }
        tileInstances.instanceMatrix.needsUpdate = true;

        emeraldRim.intensity = 6.8 + Math.sin(elapsed * 1.2) * 1.1 + p * 2.5;
        warmFill.intensity = 3.0 + p * 3.2;
      } else {
        heroGroup.rotation.set(0.1, 0.22, 0);
      }
    };

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === "function") {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed || document.hidden) return;
      const now = performance.now();
      const delta = Math.min(0.1, Math.max(0.001, (now - lastTimeMs) / 1000));
      const elapsed = (now - startTimeMs) / 1000;
      lastTimeMs = now;
      updateScene(elapsed, delta);
      renderer.render(scene, camera);

      if (reducedMotionRef.current) {
        return; // single calm static frame when reduced motion is active
      }
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    // Initial render
    updateScene(0, 0.016);
    renderer.render(scene, camera);
    if (!reducedMotionRef.current) {
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    handleVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
      } else if (!disposed && !reducedMotionRef.current) {
        lastTimeMs = performance.now();
        tick();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    handleResize = () => {
      if (disposed || !container) return;
      const nextW = container.clientWidth || window.innerWidth;
      const nextH = container.clientHeight || window.innerHeight;
      if (nextW <= 0 || nextH <= 0) return;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
      if (reducedMotionRef.current) {
        renderer.render(scene, camera);
      }
    };
    window.addEventListener("resize", handleResize);
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => handleResize?.());
      resizeObserver.observe(container);
    }
    } catch {
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      renderer.dispose();
      setWebglFailed(true);
      return;
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      if (handleVisibilityChange) {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
      if (handleResize) {
        window.removeEventListener("resize", handleResize);
      }
      canvas.removeEventListener("webglcontextlost", handleContextLost);

      brushedTex?.dispose();
      envRT?.dispose();
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      renderer.dispose();

      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      data-testid="scene01-stage"
      className="absolute inset-0 overflow-hidden"
    >
      {webglFailed ? (
        <Scene01FallbackVisual logoUrl={logoUrl} progress={progress} />
      ) : (
        <div
          ref={mountRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full"
        />
      )}
      {/* Subtle radial contrast vignette so editorial typography remains effortlessly legible */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, transparent 32%, rgba(5, 8, 7, 0.62) 100%)",
        }}
      />
    </div>
  );
};
