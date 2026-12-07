import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../lib/motion';

interface StarfieldCanvasProps {
  cameraZTarget?: number;
}

const STAR_COUNT = 900;
const FIELD_SIZE = 40;
const FAR = 20;
const NEAR = 0.3;
const STAR_SIZE = 85;
const MAX_STAR_PX = 36;
const SPRITE_SIZE = 64;
const FOCAL = 1 / Math.tan((75 * Math.PI) / 360); // cámara con 75° de campo visual
const ZOOM_MS = 1500;

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);

const createStars = () =>
  Array.from({ length: STAR_COUNT }, () => ({
    x: (Math.random() - 0.5) * FIELD_SIZE,
    y: (Math.random() - 0.5) * FIELD_SIZE,
    z: (Math.random() - 0.5) * FIELD_SIZE,
    seed: Math.random(),
  }));

/** Halo radial suave; se dibuja escalado para cada estrella. */
function createSprite(): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = SPRITE_SIZE;
  sprite.height = SPRITE_SIZE;
  const ctx = sprite.getContext('2d');
  if (ctx) {
    const c = SPRITE_SIZE / 2;
    const halo = ctx.createRadialGradient(c, c, 0, c, c, c);
    halo.addColorStop(0, 'rgba(255,255,255,1)');
    halo.addColorStop(0.1, 'rgba(255,255,255,1)');
    halo.addColorStop(0.35, 'rgba(255,255,255,0.8)');
    halo.addColorStop(0.55, 'rgba(255,255,255,0.5)');
    halo.addColorStop(0.8, 'rgba(255,255,255,0.12)');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  }
  return sprite;
}

/**
 * Campo de estrellas 3D proyectado en canvas 2D. Con "reducir movimiento"
 * solo pinta un fotograma estático; con la pestaña oculta no pinta.
 */
export default function StarfieldCanvas({ cameraZTarget = 7 }: StarfieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraZRef = useRef(cameraZTarget);
  const starsRef = useRef<ReturnType<typeof createStars> | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    starsRef.current ??= createStars();
    const stars = starsRef.current;
    const sprite = createSprite();
    const startZ = cameraZRef.current;
    const startTime = performance.now();
    let width = 0;
    let height = 0;
    let frame = 0;
    const mouse = { x: 0, y: 0 };
    const camera = { x: 0, y: 0 };

    const draw = (now: number) => {
      const seconds = now / 1000;
      const cameraZ = cameraZRef.current;
      // Rotación lenta + paralaje del ratón (la cámara siempre mira al centro).
      const yaw = seconds * 0.024 - camera.x / cameraZ;
      const pitch = seconds * 0.012 + camera.y / cameraZ;
      const [cosY, sinY] = [Math.cos(yaw), Math.sin(yaw)];
      const [cosX, sinX] = [Math.cos(pitch), Math.sin(pitch)];
      const scale = (FOCAL * height) / 2;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      for (const star of stars) {
        const x = star.x * cosY + star.z * sinY;
        const z1 = star.z * cosY - star.x * sinY;
        const y = star.y * cosX - z1 * sinX;
        const distance = cameraZ - (star.y * sinX + z1 * cosX);
        if (distance < NEAR || distance > FAR) continue;

        const twinkle = 0.55 + 0.45 * Math.sin(seconds * 1.4 + star.seed * Math.PI * 2);
        const size = Math.min(
          (STAR_SIZE * (0.5 + star.seed) * (0.7 + twinkle)) / distance,
          MAX_STAR_PX,
        );
        const px = width / 2 + (x * scale) / distance;
        const py = height / 2 - (y * scale) / distance;
        const r = size / 2;
        if (px < -r || px > width + r || py < -r || py > height + r) continue;

        const t = Math.max(0, (distance - FAR / 2) / (FAR / 2));
        const fade = 1 - t * t * (3 - 2 * t);
        ctx.globalAlpha = fade * (0.7 + 0.3 * star.seed);
        ctx.drawImage(sprite, px - r, py - r, size, size);
      }
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (reducedMotion) draw(0);
    };

    if (reducedMotion) cameraZRef.current = cameraZTarget;
    resize();
    window.addEventListener('resize', resize, { passive: true });
    if (reducedMotion) return () => window.removeEventListener('resize', resize);

    const onMouseMove = (e: MouseEvent) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    // requestAnimationFrame ya se detiene solo con la pestaña oculta.
    const animate = (now: number) => {
      const t = Math.min(Math.max((now - startTime) / ZOOM_MS, 0), 1);
      cameraZRef.current = startZ + (cameraZTarget - startZ) * easeInOut(t);
      camera.x += (mouse.x * 0.3 - camera.x) * 0.04;
      camera.y += (-mouse.y * 0.3 - camera.y) * 0.04;
      draw(now);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, [cameraZTarget, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 h-full w-full"
      id="mono-canvas"
      aria-hidden="true"
    />
  );
}
