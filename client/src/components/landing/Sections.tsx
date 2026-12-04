'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Radar, CalendarCheck, QrCode, MapPin, BarChart3, ShieldCheck,
  Search, Ticket, ScanLine, Car, ChevronDown, Star, ArrowRight,
} from 'lucide-react';
import { Reveal, SectionHead, CountUp, GlassCard, gradientText, container } from './ui';

/* ---------- Marquee ---------- */
const COLLEGES = ['AKTU Lucknow','APJ Abdul Kalam TU','Kamla Nehru IT','United College of Tech','SRM IST Chennai','VIT Vellore','DTU Delhi','NIT Trichy','IIT Madras','Anna University'];
export function Marquee() {
  const row = [...COLLEGES, ...COLLEGES];
  return (
    <section className="py-10 border-y border-white/5 bg-[#070D1F] overflow-hidden">
      <p className="text-center text-[10px] font-mono tracking-[0.35em] uppercase text-slate-500 mb-6">Trusted across AKTU-affiliated campuses</p>
      <div className="relative [mask-image:linear-gradient(90deg,transparent,black_15%,black_85%,transparent)]">
        <motion.div className="flex gap-4 w-max" animate={{ x: ['0%', '-50%'] }} transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}>
          {row.map((c, i) => (
            <span key={i} className="px-5 py-2.5 rounded-xl border border-white/10 bg-white/5 text-slate-300 text-xs font-bold whitespace-nowrap grayscale opacity-70 hover:grayscale-0 hover:opacity-100 hover:border-cyan-400/40 transition-all">{c}</span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ---------- Features ---------- */
const FEATURES = [
  { icon: Radar, title: 'Real-time Slot Telemetry', desc: 'Live occupancy streamed from IoT sensor nodes and guard events — every slot updates the moment it changes.', g: 'from-cyan-400 to-blue-500' },
  { icon: CalendarCheck, title: 'Slot Reservation', desc: 'Book any compatible zone in seconds with a 15-minute hold that auto-releases if unused.', g: 'from-emerald-400 to-cyan-500' },
  { icon: QrCode, title: 'QR Gate Entry', desc: 'Digital QR passes scanned at the gate fulfill holds instantly — zero paperwork, full audit trail.', g: 'from-violet-400 to-fuchsia-500' },
  { icon: MapPin, title: 'Spatial Navigation', desc: 'An interactive campus map with zone filters and find-nearest guidance to the closest open bay.', g: 'from-amber-400 to-orange-500' },
  { icon: BarChart3, title: 'Occupancy Analytics', desc: 'Peak-hour heatmaps and utilization trends help admins balance load across campus zones.', g: 'from-blue-400 to-indigo-500' },
  { icon: ShieldCheck, title: 'Security Console', desc: 'A dedicated guard terminal for QR clearance, manual overrides and entry/exit logging.', g: 'from-rose-400 to-red-500' },
];
export function Features() {
  return (
    <section id="features" className="py-24 bg-[#050816]">
      <div className={container}>
        <SectionHead kicker="Platform" title={<>Everything your campus<br /><span className={gradientText}>parking operation needs</span></>} sub="One telemetry layer connecting drivers, guards and administrators in real time." />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.06}>
              <motion.div whileHover={{ y: -6 }} className="group h-full rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl p-6 hover:border-cyan-400/40 hover:shadow-[0_0_40px_rgba(34,211,238,0.15)] transition-all duration-300">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.g} flex items-center justify-center mb-5 shadow-lg`}>
                  <f.icon className="w-6 h-6 text-[#050816]" />
                </div>
                <h3 className="font-display font-bold text-white text-lg mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- How it works ---------- */
const STEPS = [
  { icon: Search, t: 'Find', d: 'Open the live map and see every bay\'s status — available, reserved or occupied.', mock: 'MAP' },
  { icon: Ticket, t: 'Reserve', d: 'Pick a zone and slot, confirm with your vehicle plate. Hold locks for 15 mins.', mock: 'HOLD' },
  { icon: ScanLine, t: 'Scan QR', d: 'Show your digital ticket at the gate. The guard scanner fulfills it instantly.', mock: 'QR' },
  { icon: Car, t: 'Park', d: 'Drive in — the slot flips to occupied and your session is logged automatically.', mock: 'DONE' },
];
function PhoneMock({ label }: { label: string }) {
  return (
    <div className="w-[110px] mx-auto rounded-[22px] border border-white/15 bg-[#0B1230] p-1.5 shadow-xl">
      <div className="rounded-[16px] bg-[#050816] border border-white/10 aspect-[9/16] flex flex-col items-center justify-center gap-2 p-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600" />
        <span className="text-[9px] font-mono font-bold tracking-widest text-cyan-300">{label}</span>
        <div className="w-full space-y-1.5 mt-2">
          {[0, 1, 2].map(i => <div key={i} className={`h-2 rounded ${i === 0 ? 'bg-emerald-400/70' : i === 1 ? 'bg-amber-400/70' : 'bg-red-400/70'}`} />)}
        </div>
      </div>
    </div>
  );
}
export function HowItWorks() {
  const reduce = useReducedMotion();
  return (
    <section id="how-it-works" className="py-24 bg-[#070D1F]">
      <div className={container}>
        <SectionHead kicker="Workflow" title="From curb to bay in four steps" />
        <div className="relative grid md:grid-cols-4 gap-8">
          {!reduce && <motion.div className="hidden md:block absolute top-8 left-[12%] right-[12%] h-px bg-gradient-to-r from-cyan-400/0 via-cyan-400/60 to-violet-400/0 origin-left" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.2 }} />}
          {STEPS.map((s, i) => (
            <Reveal key={s.t} delay={i * 0.12} className="text-center">
              <div className="relative z-10 w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#0B1230] to-[#111B3D] border border-cyan-400/30 flex items-center justify-center mb-5 shadow-[0_0_25px_rgba(34,211,238,0.2)]">
                <s.icon className="w-7 h-7 text-cyan-300" />
                <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-cyan-400 text-[#050816] text-[11px] font-bold font-mono flex items-center justify-center">{i + 1}</span>
              </div>
              <h3 className="font-display font-bold text-white text-lg mb-2">{s.t}</h3>
              <p className="text-sm text-slate-400 leading-relaxed mb-5">{s.d}</p>
              <PhoneMock label={s.mock} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Live telemetry preview ---------- */
export function TelemetryPreview() {
  const cells = Array.from({ length: 48 }, (_, i) => ['AVAILABLE', 'OCCUPIED', 'RESERVED', 'AVAILABLE'][i % 4]);
  const colors: Record<string, string> = { AVAILABLE: '#22C55E', OCCUPIED: '#EF4444', RESERVED: '#F59E0B' };
  return (
    <section id="telemetry" className="py-24 bg-[#050816]">
      <div className={container}>
        <SectionHead kicker="Live Telemetry" title={<>See the campus<br /><span className={gradientText}>breathe in real time</span></>} />
        <Reveal>
          <motion.div whileHover={{ rotateX: 2, rotateY: -2, scale: 1.01 }} transition={{ type: 'spring', stiffness: 200 }} className="rounded-2xl border border-white/10 bg-[#0B1230]/80 backdrop-blur-xl overflow-hidden shadow-[0_30px_80px_rgba(2,8,30,0.8)]" style={{ transformPerspective: 1200 }}>
            {/* browser chrome */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 bg-white/5">
              <span className="w-3 h-3 rounded-full bg-red-400/80" /><span className="w-3 h-3 rounded-full bg-amber-400/80" /><span className="w-3 h-3 rounded-full bg-emerald-400/80" />
              <span className="ml-3 flex-1 max-w-xs rounded-md bg-white/5 border border-white/10 px-3 py-1 text-[11px] font-mono text-slate-400">parksense.live/map</span>
              <span className="ml-auto flex items-center gap-1.5 text-[10px] font-mono font-bold text-emerald-400"><span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />LIVE</span>
            </div>
            <div className="grid md:grid-cols-5 gap-4 p-5">
              <div className="md:col-span-3 grid grid-cols-8 gap-1.5">
                {cells.map((s, i) => (
                  <motion.div key={i} className="aspect-square rounded-md" style={{ backgroundColor: colors[s], opacity: s === 'AVAILABLE' ? 0.9 : 0.55 }}
                    animate={{ opacity: [s === 'AVAILABLE' ? 0.9 : 0.55, s === 'AVAILABLE' ? 0.6 : 0.85, s === 'AVAILABLE' ? 0.9 : 0.55] }}
                    transition={{ duration: 2.5, repeat: Infinity, delay: (i % 8) * 0.2 }} />
                ))}
              </div>
              <div className="md:col-span-2 space-y-3">
                <div className="rounded-xl bg-white/5 border border-white/10 p-4">
                  <p className="text-[10px] font-mono tracking-widest text-slate-400 uppercase mb-2">Occupancy — last hour</p>
                  <svg viewBox="0 0 200 56" className="w-full h-14">
                    <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#22D3EE" stopOpacity="0.4" /><stop offset="1" stopColor="#22D3EE" stopOpacity="0" /></linearGradient></defs>
                    <path d="M0,44 C20,40 30,20 50,26 C70,32 80,10 100,16 C120,22 130,34 150,18 C170,8 185,20 200,14 L200,56 L0,56 Z" fill="url(#area)" />
                    <path d="M0,44 C20,40 30,20 50,26 C70,32 80,10 100,16 C120,22 130,34 150,18 C170,8 185,20 200,14" fill="none" stroke="#22D3EE" strokeWidth="2" />
                  </svg>
                </div>
                <div className="flex gap-3 text-[10px] font-mono">
                  {Object.entries(colors).map(([k, v]) => <span key={k} className="flex items-center gap-1.5 text-slate-300"><i className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: v }} />{k}</span>)}
                </div>
              </div>
            </div>
          </motion.div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- Stats band ---------- */
const STATS = [
  { v: 90, suffix: '+', label: 'Slots Monitored', icon: Radar },
  { v: 1, prefix: '<', suffix: 's', label: 'Update Latency', icon: BarChart3 },
  { v: 24, suffix: '/7', label: 'Monitoring', icon: ShieldCheck },
  { v: 100, suffix: '%', label: 'Contactless Entry', icon: QrCode },
];
export function StatsBand() {
  return (
    <section className="py-16 bg-gradient-to-r from-[#0B1230] via-[#101A3D] to-[#0B1230] border-y border-white/5">
      <div className={container}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {STATS.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.08}>
              <s.icon className="w-6 h-6 text-cyan-300 mx-auto mb-3" />
              <p className="text-4xl md:text-5xl font-bold font-mono text-white"><CountUp to={s.v} prefix={s.prefix || ''} suffix={s.suffix} /></p>
              <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Gate / QR ---------- */
export function GateSection() {
  const pts = ['Instant QR fulfillment at the gate', 'Full entry/exit audit log per vehicle', 'Guard override desk for edge cases', 'Role-aware zone access enforcement', 'Auto-release of unused 15-min holds', 'Live queue of all active campus holds'];
  return (
    <section className="py-24 bg-[#070D1F]">
      <div className={container}>
        <div className="grid lg:grid-cols-2 gap-14 items-center">
          <Reveal>
            <div className="relative max-w-sm mx-auto">
              <GlassCard className="p-6 rotate-[-3deg]">
                <p className="text-[10px] font-mono tracking-widest text-cyan-300 uppercase mb-3">PARKSENSE DIGITAL TICKET</p>
                <p className="text-4xl font-bold font-mono text-white">A-07</p>
                <p className="text-xs text-slate-400 mt-1">Zone A · Main Gate</p>
                <div className="my-5 mx-auto w-36 h-36 rounded-xl bg-white grid grid-cols-6 gap-[3px] p-2">
                  {Array.from({ length: 36 }).map((_, i) => <div key={i} className={`rounded-[2px] ${[0,1,2,6,7,8,30,31,32].includes(i) ? 'bg-[#0B1230]' : [3,4,9,10,15,16,21,22,27,28,33,34,35].includes(i) ? 'bg-[#0B1230]' : 'bg-white'}`} />)}
                </div>
                <div className="h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
                <p className="text-center text-[10px] font-mono text-slate-400 mt-3">HOLD EXPIRES 14:32:08</p>
              </GlassCard>
              <motion.div className="absolute inset-x-6 top-1/2 h-10 bg-gradient-to-b from-transparent via-cyan-300/40 to-transparent rounded-full blur-md" animate={{ y: [-60, 60] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }} />
            </div>
          </Reveal>
          <div>
            <SectionHead kicker="Security Gate" title={<>Contactless entry,<br /><span className={gradientText}>zero friction</span></>} sub="Every reservation becomes a scannable pass. Guards verify in one tap." />
            <ul className="space-y-3">
              {pts.map((p, i) => (
                <Reveal key={p} delay={i * 0.05}>
                  <li className="flex items-start gap-3 text-sm text-slate-300">
                    <span className="mt-0.5 w-5 h-5 rounded-md bg-cyan-400/15 border border-cyan-400/30 flex items-center justify-center shrink-0"><ShieldCheck className="w-3 h-3 text-cyan-300" /></span>
                    {p}
                  </li>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Testimonials ---------- */
const QUOTES = [
  { q: 'I used to circle the campus for 20 minutes every morning. Now I check the map, book A-12, and park in two minutes.', n: 'Rahul Verma', r: '3rd Year CSE', role: 'Student', stars: 5 },
  { q: 'The faculty zone was always chaotic. Dedicated slots plus QR clearance made my morning commute completely predictable.', n: 'Dr. Meera Iyer', r: 'Professor, Applied Physics', role: 'Faculty', stars: 5 },
  { q: 'The gate scanner settles every dispute instantly — I scan, the hold fulfills, the slot flips occupied. Audit trail included.', n: 'Subedar R. Singh', r: 'Head Security Guard', role: 'Guard', stars: 5 },
];
export function Testimonials() {
  const [idx, setIdx] = useState(0);
  const q = QUOTES[idx];
  return (
    <section className="py-24 bg-[#050816]">
      <div className={container}>
        <SectionHead kicker="Voices" title="Loved across the campus" />
        <Reveal>
          <div className="max-w-2xl mx-auto text-center">
            <div className="flex justify-center gap-1 mb-6">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />)}</div>
            <motion.blockquote key={idx} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-lg md:text-xl text-slate-200 leading-relaxed font-display">
              “{q.q}”
            </motion.blockquote>
            <p className="mt-5 text-sm font-bold text-white">{q.n} <span className="text-slate-500 font-normal">· {q.r}</span></p>
            <div className="mt-6 flex justify-center gap-2">
              {QUOTES.map((_, i) => (
                <button key={i} onClick={() => setIdx(i)} aria-label={`Quote ${i + 1}`} className={`h-2 rounded-full transition-all ${i === idx ? 'w-8 bg-cyan-400' : 'w-2 bg-white/20 hover:bg-white/40'}`} />
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */
const FAQS = [
  { q: 'How long is a reservation held?', a: 'Every booking locks the slot for exactly 15 minutes. If the vehicle doesn\'t clear the gate in time, the hold auto-expires and the slot returns to the pool.' },
  { q: 'Who can reserve which zones?', a: 'Students can book general zones (A, B, C). Faculty are restricted to the Faculty Block. Guards and admins have full access. Role rules are enforced server-side on every request.' },
  { q: 'How does the QR gate pass work?', a: 'Your reservation issues a QR encoding the ticket ID. The guard scans it (camera scanner or manual entry) and the backend verifies status + expiry, marks the hold fulfilled, and flips the slot to occupied.' },
  { q: 'What happens if a sensor reports a slot empty while a hold is active?', a: 'The sensor update is acknowledged but the RESERVED status is preserved until the hold resolves — preventing race conditions between physical sensing and digital holds.' },
  { q: 'Is my data safe?', a: 'Passwords are bcrypt-hashed, sessions use signed JWTs, all traffic is TLS-encrypted, and CORS is restricted to approved origins. No credentials are ever stored in plain text.' },
];
export function FAQ() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="py-24 bg-[#070D1F]">
      <div className={container}>
        <SectionHead kicker="FAQ" title="Questions, answered" />
        <div className="max-w-3xl mx-auto space-y-3">
          {FAQS.map((f, i) => (
            <Reveal key={f.q} delay={i * 0.04}>
              <div className={`rounded-2xl border backdrop-blur-xl transition-colors ${open === i ? 'border-cyan-400/40 bg-white/8' : 'border-white/10 bg-white/5'}`}>
                <button onClick={() => setOpen(open === i ? -1 : i)} className="w-full flex items-center justify-between px-6 py-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-2xl" aria-expanded={open === i}>
                  <span className="font-display font-bold text-white text-sm md:text-base">{f.q}</span>
                  <ChevronDown className={`w-5 h-5 text-cyan-300 transition-transform ${open === i ? 'rotate-180' : ''}`} />
                </button>
                <motion.div initial={false} animate={{ height: open === i ? 'auto' : 0, opacity: open === i ? 1 : 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
                  <p className="px-6 pb-5 text-sm text-slate-400 leading-relaxed">{f.a}</p>
                </motion.div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Final CTA ---------- */
export function FinalCTA() {
  return (
    <section className="py-24 bg-[#050816]">
      <div className={container}>
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-cyan-500/20 via-blue-600/20 to-violet-600/20 border border-white/10 p-10 md:p-16 text-center">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.15),transparent_60%)]" />
            <h2 className="relative text-3xl md:text-5xl font-bold font-display text-white tracking-tight">Stop cruising.<br /><span className={gradientText}>Start parking.</span></h2>
            <p className="relative mt-4 text-slate-300 max-w-md mx-auto text-sm md:text-base">Join AKTU campuses already running on live parking telemetry.</p>
            <Link href="/register" className="relative mt-8 inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-600 text-[#050816] font-bold text-sm hover:scale-[1.03] hover:shadow-[0_0_40px_rgba(34,211,238,0.5)] transition-all">
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- Footer ---------- */
const COLS = [
  { h: 'Product', l: [['Live Map', '/map'], ['Reserve', '/reserve'], ['Guard Console', '/login'], ['Admin', '/login']] },
  { h: 'Company', l: [['About', '#about'], ['FAQ', '#faq'], ['Features', '#features'], ['Telemetry', '#telemetry']] },
  { h: 'Developers', l: [['API Docs', '#'], ['IoT Gateway', '#'], ['GitHub', 'https://github.com/vaibhavy06/ParkSense-Real-Time-Smart-Campus-Parking-slot-Tracker'], ['Status', '#']] },
];
export function Footer() {
  return (
    <footer id="about" className="bg-[#03060F] border-t border-white/5 pt-16 pb-8">
      <div className={container}>
        <div className="grid md:grid-cols-5 gap-10">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center"><span className="font-display font-bold text-[#050816] text-lg">p</span></div>
              <span className="font-display font-bold text-white text-lg">parksense</span>
            </div>
            <p className="text-sm text-slate-400 max-w-xs leading-relaxed">Real-time IoT parking telemetry for AKTU-affiliated campuses. Built for students, faculty and security teams.</p>
            <span className="inline-block mt-4 text-[10px] font-mono tracking-[0.25em] uppercase text-cyan-300 border border-cyan-400/30 bg-cyan-400/10 rounded-full px-3 py-1">Built for AKTU campuses</span>
          </div>
          {COLS.map(c => (
            <div key={c.h}>
              <h4 className="text-[11px] font-mono font-bold tracking-[0.25em] uppercase text-slate-500 mb-4">{c.h}</h4>
              <ul className="space-y-2.5">
                {c.l.map(([t, h]) => <li key={t}><Link href={h} className="text-sm text-slate-300 hover:text-cyan-300 transition-colors">{t}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-mono text-slate-500">
          <span>© 2026 ParkSense IoT. All rights reserved.</span>
          <span className="text-cyan-400/70">AKTU Smart Campus Network</span>
        </div>
      </div>
    </footer>
  );
}
