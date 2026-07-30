import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface StarfieldCanvasProps {
  cameraZTarget?: number;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function StarfieldCanvas({ cameraZTarget = 7 }: StarfieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const zoomFrameRef = useRef<number>(0);
  const initialZRef = useRef(cameraZTarget);

  useEffect(() => {
    if (!canvasRef.current) return;

    const reducedMotion = prefersReducedMotion();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true,
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Starfield
    const starCount = 1000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      size: 0.055,
      color: 0xffffff,
      transparent: true,
      opacity: 0.5,
    });

    const stars = new THREE.Points(geometry, material);
    scene.add(stars);
    camera.position.z = initialZRef.current;

    let mouseX = 0;
    let mouseY = 0;
    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMouseMove);

    let animFrame = 0;
    const animate = () => {
      animFrame = requestAnimationFrame(animate);
      if (!reducedMotion) {
        stars.rotation.y += 0.0004;
        stars.rotation.x += 0.0002;
        camera.position.x += (mouseX * 0.3 - camera.position.x) * 0.04;
        camera.position.y += (-mouseY * 0.3 - camera.position.y) * 0.04;
      }
      camera.lookAt(scene.position);
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animFrame);
      cancelAnimationFrame(zoomFrameRef.current);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  // Animate camera Z when target changes
  useEffect(() => {
    const cam = cameraRef.current;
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
    const easeInOut = (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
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
