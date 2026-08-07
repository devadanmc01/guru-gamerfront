import { useEffect, useRef } from 'react';

interface StarfieldCanvasProps {
  cameraZTarget?: number;
  enableBloom?: boolean;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ──── Shaders ─────────────────────────────────────────────────────────────────

const VERTEX_SHADER = /* glsl */ `
  attribute float aSeed;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;

  varying float vSeed;
  varying float vDistance;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Twinkle: parpadeo por estrella (cada una con su seed).
    float twinkle = 0.55 + 0.45 * sin(uTime * 1.4 + aSeed * 6.2832);
    // Tamaño base con jitter por seed.
    float size = uSize * (0.5 + aSeed) * (0.7 + twinkle);
    // Más lejos = más pequeño (perspectiva del punto).
    gl_PointSize = size * uPixelRatio * (1.0 / -mvPosition.z);

    vSeed = aSeed;
    vDistance = -mvPosition.z;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uFar;
  uniform vec3 uColor;

  varying float vSeed;
  varying float vDistance;

  void main() {
    // Halo radial dentro del sprite del punto.
    vec2 uv = gl_PointCoord - 0.5;
    float dist = length(uv);
    float alpha = smoothstep(0.5, 0.05, dist);

    // Distance fade: desvanecer estrellas lejanas para profundidad.
    float fade = 1.0 - smoothstep(uFar * 0.5, uFar, vDistance);
    alpha *= fade;

    if (alpha < 0.01) discard;

    // Ligera variación de brillo por estrella.
    float brightness = 0.7 + 0.3 * vSeed;
    gl_FragColor = vec4(uColor * brightness, alpha);
  }
`;

// ──── Componente ──────────────────────────────────────────────────────────────

const STAR_COUNT = 900;
const FIELD_SIZE = 40;
const FAR = 20;

export default function StarfieldCanvas({ cameraZTarget = 7, enableBloom = true }: StarfieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraRef = useRef<unknown>(null);
  const zoomFrameRef = useRef<number>(0);
  const initialZRef = useRef(cameraZTarget);

  // Three.js se importa dinámicamente para que no infle el bundle principal.
  // ~133KB gzipped (three) + ~36KB gzipped (gsap) se mueven fuera del
  // initial chunk y se cargan en paralelo al primer paint.
  useEffect(() => {
    if (!canvasRef.current) return;

    let disposed = false;
    let cleanup: (() => void) | null = null;

    void (async () => {
      const THREE = await import('three');
      const { EffectComposer } = await import('three/examples/jsm/postprocessing/EffectComposer.js');
      const { RenderPass } = await import('three/examples/jsm/postprocessing/RenderPass.js');
      const { UnrealBloomPass } = await import('three/examples/jsm/postprocessing/UnrealBloomPass.js');

      if (disposed || !canvasRef.current) return;

      const reduceMotion = prefersReducedMotion();
      const width = window.innerWidth;
      const height = window.innerHeight;
      const pixelRatio = Math.min(window.devicePixelRatio, 2);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({
        canvas: canvasRef.current,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(pixelRatio);
      renderer.setClearColor(0x000000, 0);

      // ──── Geometría con seed por estrella ─────────────────────────────────
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(STAR_COUNT * 3);
      const seeds = new Float32Array(STAR_COUNT);

      for (let i = 0; i < STAR_COUNT; i++) {
        positions[i * 3] = (Math.random() - 0.5) * FIELD_SIZE;
        positions[i * 3 + 1] = (Math.random() - 0.5) * FIELD_SIZE;
        positions[i * 3 + 2] = (Math.random() - 0.5) * FIELD_SIZE;
        seeds[i] = Math.random();
      }

      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

      // ──── Material con shader custom ────────────────────────────────────────
      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: pixelRatio },
          uSize: { value: 70 },
          uColor: { value: new THREE.Color(0xffffff) },
          uFar: { value: FAR },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const stars = new THREE.Points(geometry, material);
      scene.add(stars);
      camera.position.z = initialZRef.current;

      // ──── Post-processing: bloom sutil ──────────────────────────────────────
      let composer: InstanceType<typeof EffectComposer> | null = null;
      let bloomPass: InstanceType<typeof UnrealBloomPass> | null = null;
      if (enableBloom) {
        composer = new EffectComposer(renderer);
        composer.setSize(width, height);
        composer.setPixelRatio(pixelRatio);
        composer.addPass(new RenderPass(scene, camera));
        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(width, height),
          0.45, // strength
          0.7, // radius
          0.85, // threshold
        );
        composer.addPass(bloomPass);
      }

      // ──── Mouse + visibilidad ──────────────────────────────────────────────
      let mouseX = 0;
      let mouseY = 0;
      const onMouseMove = (e: MouseEvent) => {
        mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener('mousemove', onMouseMove, { passive: true });

      let isVisible = !document.hidden;
      const onVisibilityChange = () => {
        isVisible = !document.hidden;
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      // ──── Animation loop ────────────────────────────────────────────────────
      const clock = new THREE.Clock();
      let animFrame = 0;
      const animate = () => {
        animFrame = requestAnimationFrame(animate);
        const elapsed = clock.getElapsedTime();
        material.uniforms.uTime!.value = elapsed;

        if (isVisible && !reduceMotion) {
          stars.rotation.y += 0.0004;
          stars.rotation.x += 0.0002;
          camera.position.x += (mouseX * 0.3 - camera.position.x) * 0.04;
          camera.position.y += (-mouseY * 0.3 - camera.position.y) * 0.04;
        }
        camera.lookAt(scene.position);

        if (composer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }
      };
      animate();

      // ──── Resize ───────────────────────────────────────────────────────────
      const onResize = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const pr = Math.min(window.devicePixelRatio, 2);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.setPixelRatio(pr);
        material.uniforms.uPixelRatio!.value = pr;
        if (composer) {
          composer.setSize(w, h);
          composer.setPixelRatio(pr);
          bloomPass?.setSize(w, h);
        }
      };
      window.addEventListener('resize', onResize, { passive: true });

      // ──── Cleanup ──────────────────────────────────────────────────────────
      cleanup = () => {
        cancelAnimationFrame(animFrame);
        cancelAnimationFrame(zoomFrameRef.current);
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        geometry.dispose();
        material.dispose();
        bloomPass?.dispose();
        composer?.dispose();
        // Libera el WebGL context (importante en Safari/iOS).
        renderer.dispose();
        renderer.forceContextLoss();
      };
    })();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [enableBloom]);

  // Animate camera Z when target changes
  useEffect(() => {
    const cam = cameraRef.current as { position: { z: number } } | null;
    if (!cam) return;

    if (prefersReducedMotion()) {
      cam.position.z = cameraZTarget;
      return;
    }

    cancelAnimationFrame(zoomFrameRef.current);
    const startZ = cam.position.z;
    const endZ = cameraZTarget;
    const duration = 1500;
    const startTime = performance.now();
    const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);
    const tick = (now: number) => {
      const t = Math.min((now - startTime) / duration, 1);
      cam.position.z = startZ + (endZ - startZ) * easeInOut(t);
      if (t < 1) zoomFrameRef.current = requestAnimationFrame(tick);
    };
    zoomFrameRef.current = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(zoomFrameRef.current);
  }, [cameraZTarget]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 h-full w-full"
      id="mono-canvas"
      aria-hidden="true"
    />
  );
}
