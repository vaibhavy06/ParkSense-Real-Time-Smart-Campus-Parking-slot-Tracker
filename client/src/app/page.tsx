'use client';

import React from 'react';
import { MotionConfig } from 'framer-motion';
import Navbar from '../components/landing/Navbar';
import Hero from '../components/landing/Hero';
import { Marquee, Features, HowItWorks, TelemetryPreview, StatsBand, GateSection, Testimonials, FAQ, FinalCTA, Footer } from '../components/landing/Sections';

export default function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#050816] text-slate-100 font-body selection:bg-cyan-400/30">
        <Navbar />
        <main>
          <Hero />
          <Marquee />
          <Features />
          <HowItWorks />
          <TelemetryPreview />
          <StatsBand />
          <GateSection />
          <Testimonials />
          <FAQ />
          <FinalCTA />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
