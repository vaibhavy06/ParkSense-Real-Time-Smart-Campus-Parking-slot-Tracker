'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.08, ease: 'easeOut' as const },
  }),
};

export function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      viewport={{ once: true, margin: '-80px' }}
      variants={fadeUp}
      custom={delay}
    >
      {children}
    </motion.div>
  );
}

export function CountUp({ to, suffix = '', prefix = '', duration = 1.6, className = '' }: { to: number; suffix?: string; prefix?: string; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduce) { setVal(to); return; }
    let start: number | null = null;
    let raf = 0;
    const step = (t: number) => {
      if (start === null) start = t;
      const p = Math.min((t - start) / (duration * 1000), 1);
      setVal(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration, reduce]);
  return <span ref={ref} className={className}>{prefix}{val}{suffix}</span>;
}

export function SectionHead({ kicker, title, sub }: { kicker: string; title: React.ReactNode; sub?: string }) {
  return (
    <Reveal className="text-center max-w-2xl mx-auto mb-14">
      <span className="inline-block text-[11px] font-mono font-bold tracking-[0.3em] uppercase text-cyan-300 bg-cyan-400/10 border border-cyan-400/30 rounded-full px-4 py-1.5 mb-4">
        {kicker}
      </span>
      <h2 className="text-3xl md:text-4xl font-bold font-display text-white tracking-tight">{title}</h2>
      {sub && <p className="mt-4 text-slate-400 text-sm md:text-base leading-relaxed">{sub}</p>}
    </Reveal>
  );
}

export function GlassCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl shadow-[0_8px_40px_rgba(2,8,30,0.6)] ${className}`}>
      {children}
    </div>
  );
}

export const gradientText =
  'text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400';

export const container = 'max-w-[1200px] mx-auto px-5 md:px-8';
