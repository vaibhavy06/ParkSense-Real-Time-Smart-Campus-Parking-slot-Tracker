'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { ArrowRight, Radar, QrCode, CalendarCheck } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useAuth } from '../../hooks/useAuth';
import { useSlots } from '../../hooks/useSlots';
import { CountUp, gradientText } from './ui';

function Slot({ x, y, s, delay = 0 }: { x: number; y: number; s: string; delay?: number }) {
  const color = s === 'AVAILABLE' ? '#22C55E' : s === 'RESERVED' ? '#F59E0B' : '#EF4444';
  return (
    <motion.rect
      x={x} y={y} width="30" height="16" rx="4"
      fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.4"
      animate={s === 'RESERVED' ? { opacity: [1, 0.45, 1] } : { opacity: [0.85, 1, 0.85] }}
      transition={{ duration: 2.2, repeat: Infinity, delay, ease: 'easeInOut' }}
    />
  );
}

function HeroArt() {
  const reduce = useReducedMotion();
  const statuses = ['AVAILABLE','OCCUPIED','RESERVED','AVAILABLE','OCCUPIED','AVAILABLE','RESERVED','AVAILABLE','OCCUPIED','AVAILABLE','AVAILABLE','RESERVED'];
  return (
    <div className="relative w-full aspect-[5/4]">
      {/* isometric lot */}
      <svg viewBox="0 0 420 330" className="w-full h-full" aria-hidden>
        <defs>
          <linearGradient id="road" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1E293B" /><stop offset="1" stopColor="#0B1230" />
          </linearGradient>
        </defs>
        <polygon points="60,290 360,120 400,140 100,310" fill="url(#road)" opacity="0.9" />
        <line x1="70" y1="283" x2="370" y2="113" stroke="#22D3EE" strokeWidth="1.5" strokeDasharray="8 10" opacity="0.5">
          {!reduce && <animate attributeName="stroke-dashoffset" from="0" to="-36" dur="1.4s" repeatCount="indefinite" />}
        </line>
        {statuses.map((s, i) => {
          const row = Math.floor(i / 4), col = i % 4;
          return <Slot key={i} x={90 + col * 78} y={30 + row * 62} s={s} delay={i * 0.25} />;
        })}
        {/* car */}
        {!reduce && (
          <motion.g
            initial={{ x: -160, y: 60 }}
            animate={{ x: [ -160, 40 ], y: [60, 120] }}
            transition={{ duration: 4, repeat: Infinity, repeatDelay: 1.5, ease: 'easeInOut' }}
          >
            <polygon points="-26,-4 -14,-14 14,-14 26,-4 26,8 -26,8" fill="#3B82F6" stroke="#93C5FD" strokeWidth="1.5" />
            <rect x="-12" y="-11" width="24" height="6" rx="2" fill="#0B1230" />
            <polygon points="-26,8 -48,2 -48,10" fill="#FDE68A" opacity="0.5" />
          </motion.g>
        )}
      </svg>
      {/* floating tooltip */}
      <motion.div
        className="absolute top-4 right-2 glass rounded-xl px-3 py-2 text-[11px] font-mono"
        animate={reduce ? {} : { y: [0, -10, 0] }} transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <span className="text-emerald-400 font-bold">●</span> Slot A1 · Available
      </motion.div>
      {['QR Gate Clearance', 'Live Occupancy', 'Slot Reservation'].map((t, i) => (
        <motion.div
          key={t}
          className="absolute glass rounded-full px-3 py-1.5 text-[10px] font-mono text-cyan-200 border border-cyan-400/20"
          style={{ left: `${8 + i * 30}%`, top: `${60 + i * 12}%` }}
          animate={reduce ? {} : { y: [0, -12 - i * 4, 0] }}
          transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut', delay: i * 0.6 }}
        >
          {t}
        </motion.div>
      ))}
      <style>{`.glass{background:rgba(255,255,255,.06);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.12);box-shadow:0 8px 30px rgba(2,8,30,.5)}`}</style>
    </div>
  );
}

export default function Hero() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { guestLogin } = useAuth();
  const { slots, zones } = useSlots();
  const [stats, setStats] = useState({ total: 90, available: 0, occupiedPct: 0 });
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const artY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (slots.length) {
      const total = slots.length;
      const available = slots.filter((s: any) => s.status === 'AVAILABLE' && !s.isDisabled).length;
      const occ = slots.filter((s: any) => s.status === 'OCCUPIED').length;
      setStats({ total, available, occupiedPct: Math.round((occ / total) * 100) });
    }
  }, [slots]);

  const enter = async () => {
    if (!isAuthenticated) { try { await guestLogin(); } catch { router.push('/login'); return; } }
    router.push('/map');
  };

  const cards = [
    { label: 'Total Slots', val: stats.total, color: 'text-cyan-300', ring: stats.total ? (stats.available / stats.total) * 100 : 0 },
    { label: 'Available Now', val: stats.available, color: 'text-emerald-400', ring: stats.total ? (stats.available / stats.total) * 100 : 0 },
    { label: 'Occupied', val: stats.occupiedPct, suffix: '%', color: 'text-red-400', ring: stats.occupiedPct },
  ];

  return (
    <section ref={ref} className="relative min-h-screen flex items-center pt-24 pb-16 overflow-hidden bg-[#050816]">
      {/* bg grid + glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_70%_20%,rgba(59,130,246,0.15),transparent),radial-gradient(ellipse_40%_40%_at_20%_80%,rgba(139,92,246,0.12),transparent)]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,black,transparent)]" />

      <div className="relative max-w-[1200px] mx-auto px-5 md:px-8 grid lg:grid-cols-2 gap-12 items-center w-full">
        <div>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-1.5 mb-6"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <span className="text-[11px] font-mono font-bold tracking-[0.25em] text-emerald-300 uppercase">Live IoT Smart Campus Parking</span>
          </motion.div>

          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.08 }}
            className="text-4xl md:text-6xl font-bold font-display text-white tracking-tight leading-[1.05]"
          >
            Smart College<br />
            <span className={gradientText}>Parking Telemetry</span>
          </motion.h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.16 }}
            className="mt-6 text-slate-400 text-base md:text-lg leading-relaxed max-w-xl"
          >
            ParkSense delivers real-time spatial navigation and slot telemetry for AKTU-affiliated
            engineering colleges in India. Say goodbye to endless cruising — reserve slots, track
            occupancy, and enter with digital QR gate clearance.
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.24 }}
            className="mt-8 flex flex-col sm:flex-row gap-4"
          >
            <button
              onClick={enter}
              className="group inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 text-white font-bold text-sm tracking-wide shadow-[0_0_35px_rgba(59,130,246,0.4)] hover:shadow-[0_0_55px_rgba(59,130,246,0.65)] hover:scale-[1.03] active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              View Telemetry Map
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
            </button>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl border border-white/15 bg-white/5 backdrop-blur-xl text-slate-200 font-bold text-sm tracking-wide hover:bg-white/10 hover:border-cyan-400/40 hover:text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Security Gate Console
            </Link>
          </motion.div>

          <div className="mt-10 grid grid-cols-3 gap-3 max-w-lg">
            {cards.map((c, i) => (
              <motion.div
                key={c.label}
                initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.32 + i * 0.08 }}
                className="rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl p-4"
              >
                <div className="flex items-center justify-between">
                  <span className={`text-2xl font-bold font-mono ${c.color}`}>
                    <CountUp to={c.val} suffix={c.suffix || ''} />
                  </span>
                  <svg viewBox="0 0 36 36" className="w-9 h-9 -rotate-90">
                    <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3.5" />
                    <motion.circle
                      cx="18" cy="18" r="15.5" fill="none" stroke={c.color.includes('emerald') ? '#22C55E' : c.color.includes('red') ? '#EF4444' : '#22D3EE'}
                      strokeWidth="3.5" strokeLinecap="round" strokeDasharray="97.4"
                      initial={{ strokeDashoffset: 97.4 }} animate={{ strokeDashoffset: 97.4 * (1 - c.ring / 100) }}
                      transition={{ duration: 1.4, delay: 0.6 + i * 0.15 }}
                    />
                  </svg>
                </div>
                <span className="block mt-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">{c.label}</span>
              </motion.div>
            ))}
          </div>
        </div>

        <motion.div style={reduce ? {} : { y: artY }} className="relative">
          <HeroArt />
        </motion.div>
      </div>

      <motion.div
        className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-slate-500"
        animate={reduce ? {} : { y: [0, 8, 0] }} transition={{ duration: 1.8, repeat: Infinity }}
      >
        <span className="text-[10px] font-mono tracking-[0.3em] uppercase">Scroll</span>
        <div className="w-px h-8 bg-gradient-to-b from-cyan-400 to-transparent" />
      </motion.div>
    </section>
  );
}
