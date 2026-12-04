'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Shield, User, ArrowRight, Globe, RefreshCw, AlertCircle, CheckCircle2, X } from 'lucide-react';

interface GoogleProfile {
  email: string;
  name: string;
  role: 'STUDENT' | 'FACULTY' | 'GUARD' | 'ADMIN';
}

interface GoogleSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (profile: GoogleProfile) => Promise<void>;
}

export default function GoogleSimulatorModal({ isOpen, onClose, onSuccess }: GoogleSimulatorModalProps) {
  const [customEmail, setCustomEmail] = useState('');
  const [customName, setCustomName] = useState('');
  const [customRole, setCustomRole] = useState<'STUDENT' | 'FACULTY' | 'GUARD' | 'ADMIN'>('STUDENT');
  const [isCustomMode, setIsCustomMode] = useState(false);
  
  // Verification states: 'idle' | 'connecting' | 'verifying' | 'success' | 'error'
  const [step, setStep] = useState<'idle' | 'connecting' | 'verifying' | 'success' | 'error'>('idle');
  const [activeProfile, setActiveProfile] = useState<GoogleProfile | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Default simulated Google accounts on user's device
  const deviceAccounts: GoogleProfile[] = [
    { email: 'vaibhavyadav.student@gmail.com', name: 'Vaibhav Yadav', role: 'STUDENT' },
    { email: 'singh.faculty@gmail.com', name: 'Dr. A. P. Singh', role: 'FACULTY' },
    { email: 'securitas.guard@parksense.in', name: 'Officer Rajesh Kumar', role: 'GUARD' },
    { email: 'parksense.admin@parksense.in', name: 'System Administrator', role: 'ADMIN' },
  ];

  // Reset state on close
  useEffect(() => {
    if (!isOpen) {
      setStep('idle');
      setActiveProfile(null);
      setErrorMsg('');
      setCustomEmail('');
      setCustomName('');
      setCustomRole('STUDENT');
      setIsCustomMode(false);
    }
  }, [isOpen]);

  const handleSelectAccount = async (profile: GoogleProfile) => {
    setActiveProfile(profile);
    setStep('connecting');
    
    // Simulate beautiful authentic Google flow times
    setTimeout(() => {
      setStep('verifying');
      setTimeout(async () => {
        try {
          setStep('success');
          // Wait briefly for success animation, then hit onSuccess callback
          setTimeout(async () => {
            await onSuccess(profile);
            onClose();
          }, 1200);
        } catch (err: any) {
          setErrorMsg(err.message || 'Verification failed.');
          setStep('error');
        }
      }, 1500);
    }, 1000);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customEmail || !customEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      setStep('error');
      return;
    }
    const nameToUse = customName || customEmail.split('@')[0].replace('.', ' ');
    const formattedName = nameToUse.charAt(0).toUpperCase() + nameToUse.slice(1);
    
    handleSelectAccount({
      email: customEmail.toLowerCase().trim(),
      name: formattedName,
      role: customRole,
    });
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop glassmorphism overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#04060a]/80 backdrop-blur-md"
        />

        {/* Google Popup Card container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="relative w-full max-w-[460px] overflow-hidden rounded-[28px] border border-glass-border bg-bg-surface p-8 shadow-[0_25px_60px_rgba(0,0,0,0.8)] z-10"
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between border-b border-glass-border pb-4 mb-6">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-white/5 border border-glass-border flex items-center justify-center">
                <Globe className="w-4.5 h-4.5 text-accent" />
              </div>
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-text-primary font-mono">
                  Google Identity Service
                </h3>
                <p className="text-[9px] text-[#00E676] font-bold tracking-widest font-mono">
                  SIMULATOR ACTIVE
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/5 border border-transparent hover:border-glass-border transition-all"
            >
              <X className="w-4 h-4 text-text-secondary hover:text-text-primary" />
            </button>
          </div>

          {/* SIMULATOR SCREEN SWITCHER */}
          <AnimatePresence mode="wait">
            {step === 'idle' && (
              <motion.div
                key="idle"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="space-y-6"
              >
                {/* Brand Showcase */}
                <div className="text-center space-y-2">
                  <div className="flex justify-center space-x-1.5 items-center mb-1">
                    <span className="text-[#4285F4] text-3xl font-black font-display tracking-tight">G</span>
                    <span className="text-[#EA4335] text-3xl font-black font-display tracking-tight">o</span>
                    <span className="text-[#FBBC05] text-3xl font-black font-display tracking-tight">o</span>
                    <span className="text-[#4285F4] text-3xl font-black font-display tracking-tight">g</span>
                    <span className="text-[#34A853] text-3xl font-black font-display tracking-tight">l</span>
                    <span className="text-[#EA4335] text-3xl font-black font-display tracking-tight">e</span>
                  </div>
                  <h2 className="text-lg font-black text-text-primary uppercase tracking-tight font-display">
                    Sign in with Google
                  </h2>
                  <p className="text-xs text-text-secondary">
                    to continue to <span className="text-accent font-bold">ParkSense Aktu Terminal</span>
                  </p>
                </div>

                {!isCustomMode ? (
                  /* Account List Mode */
                  <div className="space-y-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-text-secondary mb-2 font-mono">
                      Choose simulated account:
                    </p>
                    
                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                      {deviceAccounts.map((acc) => (
                        <button
                          key={acc.email}
                          onClick={() => handleSelectAccount(acc)}
                          className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-glass-border bg-bg-base/30 hover:bg-accent/5 hover:border-accent/40 text-left transition-all active:scale-[0.99] group"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-9 h-9 rounded-xl bg-accent-glow/20 border border-accent/20 flex items-center justify-center text-accent text-sm font-black uppercase font-mono shadow-[0_0_10px_rgba(79,142,247,0.1)]">
                              {acc.name.charAt(0)}
                            </div>
                            <div>
                              <div className="text-xs font-black text-text-primary group-hover:text-accent transition-colors">
                                {acc.name}
                              </div>
                              <div className="text-[10px] text-text-secondary font-mono">
                                {acc.email}
                              </div>
                            </div>
                          </div>
                          <span className={`text-[8px] font-black tracking-widest uppercase px-2 py-1 rounded-md font-mono ${
                            acc.role === 'ADMIN' ? 'bg-rose-950/30 border border-rose-500/20 text-rose-400' :
                            acc.role === 'GUARD' ? 'bg-indigo-950/30 border border-indigo-500/20 text-indigo-400' :
                            acc.role === 'FACULTY' ? 'bg-purple-950/30 border border-purple-500/20 text-purple-400' :
                            'bg-blue-950/30 border border-blue-500/20 text-blue-400'
                          }`}>
                            {acc.role}
                          </span>
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => setIsCustomMode(true)}
                      className="w-full py-3.5 mt-2 rounded-2xl border border-dashed border-glass-border hover:border-accent text-text-secondary hover:text-accent font-black text-xs uppercase tracking-widest transition-all text-center flex items-center justify-center space-x-2"
                    >
                      <User className="w-4 h-4" />
                      <span>Use another Google account</span>
                    </button>
                  </div>
                ) : (
                  /* Custom Input Mode */
                  <form onSubmit={handleCustomSubmit} className="space-y-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-text-secondary mb-2 font-mono">
                      Enter Custom Gmail Profile:
                    </p>

                    <div className="space-y-1.5">
                      <label className="block text-[9px] font-black uppercase tracking-widest text-text-secondary font-mono">
                        Google Full Name
                      </label>
                      <div className="relative">
                        <User className="absolute left-4 top-3 w-4 h-4 text-text-muted" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Vaibhav Yadav"
                          value={customName}
                          onChange={(e) => setCustomName(e.target.value)}
                          className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-glass-border bg-bg-base/30 text-text-primary text-sm focus:outline-none focus:border-accent transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[9px] font-black uppercase tracking-widest text-text-secondary font-mono">
                        Google Email Address
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-3 w-4 h-4 text-text-muted" />
                        <input
                          type="email"
                          required
                          placeholder="e.g. yourname@gmail.com"
                          value={customEmail}
                          onChange={(e) => setCustomEmail(e.target.value)}
                          className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-glass-border bg-bg-base/30 text-text-primary text-sm focus:outline-none focus:border-accent transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[9px] font-black uppercase tracking-widest text-text-secondary font-mono">
                        Assigned Campus Role
                      </label>
                      <div className="relative">
                        <Shield className="absolute left-4 top-3 w-4 h-4 text-text-muted pointer-events-none" />
                        <select
                          value={customRole}
                          onChange={(e) => setCustomRole(e.target.value as any)}
                          className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-glass-border bg-bg-surface text-text-primary text-sm focus:outline-none focus:border-accent appearance-none transition-all"
                        >
                          <option value="STUDENT">Student (AKTU Campus)</option>
                          <option value="FACULTY">Faculty Member</option>
                          <option value="GUARD">Gate Security / Guard</option>
                          <option value="ADMIN">System Administrator</option>
                        </select>
                        <div className="absolute right-4 top-4.5 w-2 h-2 border-r border-b border-text-muted transform rotate-45 pointer-events-none" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsCustomMode(false)}
                        className="py-3.5 rounded-2xl border border-glass-border hover:bg-white/5 text-text-secondary font-black text-xs uppercase tracking-widest transition-all"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        className="py-3.5 rounded-2xl bg-accent hover:bg-opacity-90 text-white font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center space-x-2 shadow-lg shadow-accent/20 hover:shadow-accent/40"
                      >
                        <span>Continue</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            )}

            {/* Connecting State */}
            {step === 'connecting' && (
              <motion.div
                key="connecting"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="py-12 flex flex-col items-center justify-center text-center space-y-6"
              >
                <div className="relative flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full border-4 border-accent-glow border-t-accent animate-spin" />
                  <Globe className="absolute w-6 h-6 text-accent animate-pulse" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-black text-text-primary uppercase font-display tracking-tight">
                    Connecting Account
                  </h3>
                  <p className="text-xs text-text-secondary font-mono max-w-xs leading-relaxed">
                    Accessing Google User profile keys for<br />
                    <span className="text-accent font-bold">{activeProfile?.email}</span>
                  </p>
                  <p className="text-[9px] text-text-muted font-mono tracking-widest animate-pulse uppercase">
                    calling accounts.google.com/o/oauth2...
                  </p>
                </div>
              </motion.div>
            )}

            {/* Verifying State */}
            {step === 'verifying' && (
              <motion.div
                key="verifying"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="py-12 flex flex-col items-center justify-center text-center space-y-6"
              >
                <div className="relative flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full border-4 border-dashed border-accent animate-spin [animation-duration:8s]" />
                  <RefreshCw className="absolute w-6 h-6 text-accent animate-spin" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-black text-text-primary uppercase font-display tracking-tight">
                    Authorizing Credentials
                  </h3>
                  <p className="text-xs text-text-secondary font-mono max-w-xs leading-relaxed">
                    Verifying OAuth payload with ParkSense secure backend server...
                  </p>
                  <p className="text-[9px] text-[#00E676] font-mono tracking-widest animate-pulse uppercase">
                    POST /api/auth/google in progress...
                  </p>
                </div>
              </motion.div>
            )}

            {/* Success State */}
            {step === 'success' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="py-12 flex flex-col items-center justify-center text-center space-y-6"
              >
                <div className="w-16 h-16 rounded-full bg-[#00E676]/10 border border-[#00E676]/40 flex items-center justify-center text-[#00E676] shadow-[0_0_20px_rgba(0,230,118,0.2)]">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-black text-[#00E676] uppercase font-display tracking-tight">
                    Authorized!
                  </h3>
                  <p className="text-xs text-text-secondary leading-relaxed font-mono">
                    Welcome back, <span className="text-text-primary font-bold">{activeProfile?.name}</span>!<br />
                    Redirecting you to the telemetry dashboard...
                  </p>
                </div>
              </motion.div>
            )}

            {/* Error State */}
            {step === 'error' && (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="py-8 flex flex-col items-center justify-center text-center space-y-5"
              >
                <div className="w-14 h-14 rounded-full bg-occupied/10 border border-occupied/30 flex items-center justify-center text-occupied">
                  <AlertCircle className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-black text-occupied uppercase font-mono">
                    Authentication Failed
                  </h3>
                  <p className="text-xs text-text-secondary font-mono max-w-xs">
                    {errorMsg || 'Something went wrong while communicating with Google OAuth.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('idle')}
                  className="px-6 py-2.5 rounded-xl border border-glass-border hover:border-accent text-text-primary hover:text-accent font-black text-[10px] uppercase tracking-widest transition-all"
                >
                  Try Again
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Privacy Disclaimer footer */}
          <div className="mt-8 pt-4 border-t border-glass-border text-center">
            <p className="text-[9px] text-text-muted font-mono leading-normal">
              ParkSense strictly complies with Google OAuth policies. No credentials or passwords are ever stored. Live token signature generated in developer mode.
            </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
