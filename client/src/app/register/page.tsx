'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import HeroCarIllustration from '../../components/vehicles/HeroCarIllustration';
import GoogleSimulatorModal from '../../components/auth/GoogleSimulatorModal';
import { User, Mail, Lock, ShieldAlert, Sparkles, Car, Shield } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const { register, isRegistering, registerError, isAuthenticated, googleLogin, isGoogleLoggingIn } = useAuth();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('STUDENT'); // default
  const [vehicleNo, setVehicleNo] = useState('');
  const [isGoogleOpen, setIsGoogleOpen] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/map');
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register({
        name,
        email,
        password,
        role,
        vehicleNo: vehicleNo.trim().toUpperCase() || null,
      });
    } catch (err) {}
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-bg-base overflow-x-hidden selection:bg-accent selection:text-white font-body bg-glow-radial">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff02_1px,transparent_1px),linear-gradient(to_bottom,#ffffff02_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

      {/* Left Screen: Premium Brand Telemetry Dashboard */}
      <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-12 border-r border-glass-border bg-bg-base/30 backdrop-blur-sm overflow-hidden">
        {/* Glow orb */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-accent-glow/5 rounded-full blur-[120px] pointer-events-none" />

        {/* Brand logo header */}
        <Link href="/" className="flex items-center space-x-3 relative z-10 hover:opacity-90 transition-opacity">
          <span className="font-display font-black lowercase tracking-tight text-xl text-[#F0F2FF]">
            park<span className="text-accent">sense</span>
          </span>
          <span className="text-[7px] font-black tracking-[0.25em] text-accent uppercase font-mono border-l border-glass-border pl-3">
            AKTU Smart Campus
          </span>
        </Link>

        {/* Center content car model */}
        <div className="relative z-10 my-auto py-12 flex flex-col items-center text-center space-y-8">
          <div className="inline-flex items-center space-x-2 bg-accent/10 border border-accent/30 px-3 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-accent animate-pulse" />
            <span className="text-[9px] font-black uppercase tracking-widest text-accent font-mono">
              Live Vector Model Track
            </span>
          </div>

          <div className="w-full max-w-lg">
            <HeroCarIllustration />
          </div>

          <div className="space-y-3 max-w-md">
            <h2 className="text-2xl font-black font-display tracking-tight text-text-primary uppercase">
              Join the Telemetry Stream
            </h2>
            <p className="text-xs text-text-secondary leading-relaxed">
              Create an account to reserve spaces, check real-time availability rings, and track peak hours in real-time. Connect your campus vehicle now.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 text-[10px] text-text-muted font-mono tracking-wider">
          PARKSENSE TELEMETRY DECK v2.0 • LIVE DATA STREAM ACTIVE
        </div>
      </div>

      {/* Right Screen: Frosted Glass Form Card */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12 relative z-10">
        <div className="w-full max-w-md p-8 sm:p-10 rounded-3xl border border-glass-border bg-bg-surface/85 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          
          {/* Logo for mobile view */}
          <div className="flex lg:hidden items-center justify-center mb-8">
            <span className="font-display font-black lowercase tracking-tight text-2xl text-[#F0F2FF]">
              park<span className="text-accent">sense</span>
            </span>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-2xl sm:text-3xl font-black font-display text-text-primary uppercase tracking-tight">
              Create Account
            </h1>
            <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-accent mt-1.5 font-mono">
              Register to track & book campus slots
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div className="space-y-1">
              <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-4 top-3 w-4 h-4 text-text-muted" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Vaibhav Yadav"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-glass-border bg-bg-base/30 text-white text-sm focus:outline-none focus:border-accent hover:border-glass-border-hover transition-all"
                />
              </div>
            </div>

            {/* Email Address */}
            <div className="space-y-1">
              <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-3 w-4 h-4 text-text-muted" />
                <input
                  type="email"
                  required
                  placeholder="e.g. student@parksense.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-glass-border bg-bg-base/30 text-white text-sm focus:outline-none focus:border-accent hover:border-glass-border-hover transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-3 w-4 h-4 text-text-muted" />
                <input
                  type="password"
                  required
                  placeholder="Min 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-glass-border bg-bg-base/30 text-white text-sm focus:outline-none focus:border-accent hover:border-glass-border-hover transition-all"
                />
              </div>
            </div>

            {/* Role selector */}
            <div className="space-y-1">
              <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary">
                Select Role
              </label>
              <div className="relative">
                <Shield className="absolute left-4 top-3 w-4 h-4 text-text-muted pointer-events-none" />
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-glass-border bg-bg-surface text-text-primary text-sm focus:outline-none focus:border-accent appearance-none hover:border-glass-border-hover transition-all"
                >
                  <option value="STUDENT">Student (AKTU College)</option>
                  <option value="FACULTY">Faculty Member</option>
                </select>
                <div className="absolute right-4 top-4 w-2 h-2 border-r border-b border-text-muted transform rotate-45 pointer-events-none" />
              </div>
            </div>

            {/* Vehicle Registration */}
            <div className="space-y-1">
              <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary">
                Vehicle Plate Number (Optional)
              </label>
              <div className="relative">
                <Car className="absolute left-4 top-3 w-4 h-4 text-text-muted" />
                <input
                  type="text"
                  placeholder="e.g. UP32AB1234"
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-glass-border bg-bg-base/30 text-white text-sm font-mono uppercase tracking-wider focus:outline-none focus:border-accent hover:border-glass-border-hover transition-all"
                />
              </div>
            </div>

            {registerError && (
              <div className="flex items-start space-x-2 p-3 rounded-2xl bg-occupied/10 border border-occupied/20 text-xs font-bold text-occupied">
                <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{registerError.message || 'Registration details failed.'}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isRegistering || isGoogleLoggingIn}
              className="w-full py-3.5 mt-2 rounded-2xl bg-accent text-[#F0F2FF] font-black text-xs tracking-widest uppercase shadow-[0_4px_20px_rgba(79,142,247,0.25)] hover:bg-opacity-90 hover:shadow-[0_0_20px_var(--accent-glow)] transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {isRegistering ? 'Creating profile...' : 'Register Account'}
            </button>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-glass-border"></div>
              <span className="flex-shrink mx-4 text-[9px] font-black uppercase tracking-widest text-text-muted">or</span>
              <div className="flex-grow border-t border-glass-border"></div>
            </div>

            <button
              type="button"
              onClick={() => setIsGoogleOpen(true)}
              disabled={isRegistering || isGoogleLoggingIn}
              className="w-full py-3.5 rounded-2xl border border-glass-border bg-bg-surface/50 text-[#F0F2FF] hover:text-white font-black text-xs tracking-widest uppercase transition-all flex items-center justify-center space-x-3 active:scale-[0.98] group hover:bg-white/5 hover:border-glass-border-hover disabled:opacity-50"
            >
              <svg className="w-4 h-4 transition-transform group-hover:scale-110" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114A5.99 5.99 0 0 1 8 12.527a5.99 5.99 0 0 1 5.99-5.99c2.39 0 4.347 1.34 5.3 3.3l3.864-2.25C21.2 4.16 17.06 1.732 12.24 1.732a10.77 10.77 0 0 0-10.74 10.795a10.77 10.77 0 0 0 10.74 10.795c5.845 0 10.535-4.22 10.535-10.795a9.8 9.8 0 0 0-.25-2.247H12.24Z"
                />
              </svg>
              <span>{isGoogleLoggingIn ? 'Connecting...' : 'Continue with Google'}</span>
            </button>
          </form>

          <GoogleSimulatorModal
            isOpen={isGoogleOpen}
            onClose={() => setIsGoogleOpen(false)}
            onSuccess={async (profile) => {
              await googleLogin({ profile });
            }}
          />

          <div className="text-center mt-6 text-xs">
            <span className="text-text-secondary">Already registered? </span>
            <Link href="/login" className="text-accent font-black hover:underline tracking-wide">
              Login here
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}

