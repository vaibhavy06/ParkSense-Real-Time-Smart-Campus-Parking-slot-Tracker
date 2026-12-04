'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/authStore';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { Menu, X, ArrowRight } from 'lucide-react';

const LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Telemetry', href: '#telemetry' },
  { label: 'About', href: '#about' },
  { label: 'FAQ', href: '#faq' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { guestLogin } = useAuth();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const quickEnter = async () => {
    if (!isAuthenticated) {
      try { await guestLogin(); } catch { router.push('/login'); return; }
    }
    router.push('/map');
  };

  return (
    <>
      <motion.div
        className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 origin-left z-[60]"
        style={{ scaleX: progress }}
      />
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-[#050816]/80 backdrop-blur-xl border-b border-white/10 shadow-[0_8px_30px_rgba(2,8,30,0.5)]'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 h-[72px] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-[0_0_18px_rgba(34,211,238,0.45)]">
              <span className="font-display font-bold text-[#050816] text-lg leading-none">p</span>
            </div>
            <div className="leading-tight">
              <span className="font-display font-bold text-white tracking-tight text-lg">parksense</span>
              <span className="block text-[8px] font-mono font-bold tracking-[0.28em] text-cyan-300 uppercase">
                AKTU Smart Campus
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-8">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="text-[13px] font-semibold text-slate-300 hover:text-white transition-colors tracking-wide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-4">
            <Link href="/login" className="text-[13px] font-semibold text-slate-300 hover:text-white transition-colors">
              Sign In
            </Link>
            <button
              onClick={quickEnter}
              className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 text-[#050816] font-bold text-[13px] tracking-wide shadow-[0_0_24px_rgba(34,211,238,0.35)] hover:shadow-[0_0_36px_rgba(34,211,238,0.55)] hover:scale-[1.03] active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Enter Telemetry
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          <button
            className="lg:hidden p-2 rounded-lg text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[55] lg:hidden"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="fixed top-0 right-0 h-full w-[280px] bg-[#0B1230]/95 backdrop-blur-2xl border-l border-white/10 z-[56] lg:hidden flex flex-col p-6"
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            >
              <div className="flex items-center justify-between mb-10">
                <span className="font-display font-bold text-white">parksense</span>
                <button onClick={() => setOpen(false)} className="p-2 rounded-lg text-slate-300 hover:bg-white/10" aria-label="Close menu">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex flex-col gap-2">
                {LINKS.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="px-4 py-3 rounded-xl text-slate-200 font-semibold hover:bg-white/10 hover:text-white transition-colors"
                  >
                    {l.label}
                  </a>
                ))}
              </nav>
              <div className="mt-auto flex flex-col gap-3">
                <Link href="/login" onClick={() => setOpen(false)} className="px-4 py-3 rounded-xl border border-white/15 text-center text-slate-200 font-semibold">
                  Sign In
                </Link>
                <button
                  onClick={() => { setOpen(false); quickEnter(); }}
                  className="px-4 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 text-[#050816] font-bold text-center"
                >
                  Enter Telemetry
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
