import { useRef } from 'react';
import gsap from 'gsap';
import { COPY } from '../data/copy';
import { usePrefersReducedMotion } from '../lib/motion';
import { useGsapContext } from '../hooks/useGsapContext';

interface HeroViewProps {
  onStart: () => void;
}

export default function HeroView({ onStart }: HeroViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useGsapContext(() => {
    if (!containerRef.current || reducedMotion) return;
    const children = Array.from(containerRef.current.children) as HTMLElement[];
    gsap.fromTo(
      children,
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 0.7, stagger: 0.12, ease: 'power2.out', delay: 0.2 },
    );
  }, containerRef);

  const handleStart = () => {
    if (!containerRef.current || reducedMotion) {
      onStart();
      return;
    }
    gsap.to(containerRef.current, {
      opacity: 0,
      y: -20,
      duration: 0.5,
      ease: 'power2.in',
      onComplete: onStart,
    });
  };

  return (
    <section
      id="hero-view"
      className="max-w-4xl w-full text-center space-y-8 my-auto"
    >
      <div ref={containerRef} className="space-y-8">
        {/* Logo */}
        <div className="relative w-80 h-80 mx-auto flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-white/10 blur-3xl animate-pulse-slow" aria-hidden="true" />
          <img
            src="/logo/logo-640.webp"
            width={640}
            height={640}
            alt="GuruGamer — logotipo"
            className="relative w-full h-full object-contain logo-mask opacity-90 drop-shadow-[0_0_20px_rgba(255,255,255,0.4)]"
            decoding="async"
            fetchPriority="high"
          />
        </div>

        {/* Text */}
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/20 bg-white/5 code-font text-xs text-mono-subtext tracking-widest uppercase">
            <svg aria-hidden="true" className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l1.912 5.813a2 2 0 0 0 1.275 1.275L21 12l-5.813 1.912a2 2 0 0 0-1.275 1.275L12 21l-1.912-5.813a2 2 0 0 0-1.275-1.275L3 12l5.813-1.912a2 2 0 0 0 1.275-1.275L12 3z" />
            </svg>
            {COPY.hero.badge}
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white leading-tight">
            {COPY.hero.titleLine1}<br />
            <span className="text-mono-subtext">{COPY.hero.titleLine2}</span>
          </h1>

          <p className="text-mono-subtext text-lg md:text-xl max-w-2xl mx-auto font-light leading-relaxed">
            {COPY.hero.subtitle}
          </p>
        </div>

        {/* CTA */}
        <div className="pt-2">
          <button
            id="start-btn"
            onClick={handleStart}
            className="group relative inline-flex items-center gap-4 px-10 py-5 rounded-2xl bg-white text-black font-extrabold text-sm tracking-wider transition-all duration-300 hover:bg-slate-200 hover:scale-105 hover:shadow-[0_0_40px_rgba(255,255,255,0.3)]"
          >
            {COPY.hero.startButton}
            <svg
              aria-hidden="true"
              className="w-4 h-4 transition-transform group-hover:translate-x-1"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Stats row */}
        <div className="flex items-center justify-center gap-8 pt-2">
          {COPY.hero.stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="code-font text-xl font-bold text-white">{stat.value}</p>
              <p className="code-font text-xs text-mono-subtext uppercase tracking-widest">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
