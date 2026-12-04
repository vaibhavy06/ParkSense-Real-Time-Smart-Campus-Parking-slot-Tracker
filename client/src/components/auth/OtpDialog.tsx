'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, ShieldCheck, ArrowRight, RefreshCw, AlertCircle, CheckCircle2, X } from 'lucide-react';

interface OtpDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSendOtp: (phone: string) => Promise<{ otp?: string }>;
  onVerifyOtp: (phone: string, code: string) => Promise<void>;
  isSending: boolean;
  isVerifying: boolean;
}

export default function OtpDialog({
  isOpen,
  onClose,
  onSendOtp,
  onVerifyOtp,
  isSending,
  isVerifying,
}: OtpDialogProps) {
  const [phone, setPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(Array(6).fill(''));
  
  // States: 'input_phone' | 'input_otp' | 'success' | 'error'
  const [step, setStep] = useState<'input_phone' | 'input_otp' | 'success' | 'error'>('input_phone');
  const [errorMsg, setErrorMsg] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [devOtpCode, setDevOtpCode] = useState('');

  const digitRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Focus digital grid helper
  useEffect(() => {
    if (step === 'input_otp') {
      setTimeout(() => {
        digitRefs.current[0]?.focus();
      }, 300);
    }
  }, [step]);

  // Resend Countdown
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [resendTimer]);

  // Reset dialog on close
  useEffect(() => {
    if (!isOpen) {
      setPhone('');
      setOtpDigits(Array(6).fill(''));
      setStep('input_phone');
      setErrorMsg('');
      setResendTimer(0);
      setDevOtpCode('');
    }
  }, [isOpen]);

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const rawPhone = phone.trim().replace(/\D/g, '');
    if (rawPhone.length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      setStep('error');
      return;
    }

    try {
      const res = await onSendOtp(rawPhone);
      if (res && res.otp) {
        setDevOtpCode(res.otp); // Save the developer code for copy-paste test ease!
      }
      setStep('input_otp');
      setResendTimer(59);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to dispatch security code.');
      setStep('error');
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    setErrorMsg('');
    try {
      const res = await onSendOtp(phone);
      if (res && res.otp) {
        setDevOtpCode(res.otp);
      }
      setResendTimer(59);
      setOtpDigits(Array(6).fill(''));
      setTimeout(() => {
        digitRefs.current[0]?.focus();
      }, 100);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to resend security code.');
      setStep('error');
    }
  };

  const handleDigitChange = (index: number, value: string) => {
    const cleanValue = value.replace(/\D/g, '');
    if (!cleanValue) return;

    const newDigits = [...otpDigits];
    newDigits[index] = cleanValue.substring(cleanValue.length - 1);
    setOtpDigits(newDigits);

    // Auto-focus next digit
    if (index < 5 && cleanValue) {
      digitRefs.current[index + 1]?.focus();
    }

    // Auto-trigger validation if 6 digits entered
    if (index === 5 && newDigits.every((d) => d !== '')) {
      handleOtpVerification(newDigits.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!otpDigits[index] && index > 0) {
        const newDigits = [...otpDigits];
        newDigits[index - 1] = '';
        setOtpDigits(newDigits);
        digitRefs.current[index - 1]?.focus();
      } else {
        const newDigits = [...otpDigits];
        newDigits[index] = '';
        setOtpDigits(newDigits);
      }
    }
  };

  const handleOtpVerification = async (code: string) => {
    setErrorMsg('');
    try {
      await onVerifyOtp(phone, code);
      setStep('success');
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || 'OTP verification matched failed.');
      setOtpDigits(Array(6).fill(''));
      setStep('error');
    }
  };

  const prefillDevCode = () => {
    if (!devOtpCode) return;
    const digits = devOtpCode.split('');
    setOtpDigits(digits);
    handleOtpVerification(devOtpCode);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdropglass overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#04060a]/80 backdrop-blur-md"
        />

        {/* Modal Card container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 15 }}
          className="relative w-full max-w-[440px] overflow-hidden rounded-[28px] border border-glass-border bg-bg-surface p-8 shadow-[0_25px_60px_rgba(0,0,0,0.8)] z-10"
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between border-b border-glass-border pb-4 mb-6">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#4F8EF7]/10 border border-[#4F8EF7]/20 flex items-center justify-center">
                <ShieldCheck className="w-4.5 h-4.5 text-[#4F8EF7]" />
              </div>
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-text-primary font-mono">
                  Secure Access Terminal
                </h3>
                <p className="text-[8px] text-text-secondary font-mono tracking-wider uppercase">
                  One-Time Code Gateway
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

          {/* SCREEN SWITCHER */}
          <AnimatePresence mode="wait">
            {step === 'input_phone' && (
              <motion.div
                key="input_phone"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="space-y-6"
              >
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-accent/10 border border-accent/30 flex items-center justify-center mx-auto text-accent shadow-[0_0_15px_rgba(79,142,247,0.15)]">
                    <Phone className="w-5.5 h-5.5" />
                  </div>
                  <h2 className="text-lg font-black text-text-primary uppercase tracking-tight font-display">
                    Phone Verification
                  </h2>
                  <p className="text-xs text-text-secondary">
                    Enter your campus mobile number to sign in or register instantly.
                  </p>
                </div>

                <form onSubmit={handlePhoneSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-[9px] font-black uppercase tracking-widest text-text-secondary font-mono">
                      Mobile Number (+91)
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-3.5 text-sm font-black font-mono text-text-muted">
                        +91
                      </span>
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 9876543210"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                        className="w-full pl-14 pr-4 py-3 rounded-2xl border border-glass-border bg-bg-base/30 text-text-primary text-sm font-mono tracking-wider focus:outline-none focus:border-accent hover:border-glass-border-hover transition-all"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSending}
                    className="w-full py-4 rounded-2xl bg-accent hover:bg-opacity-90 text-[#F0F2FF] font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center space-x-2 shadow-lg shadow-accent/25 active:scale-[0.98] disabled:opacity-50"
                  >
                    <span>{isSending ? 'Sending Code...' : 'Request Verification Code'}</span>
                    {!isSending && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>
              </motion.div>
            )}

            {step === 'input_otp' && (
              <motion.div
                key="input_otp"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="space-y-6"
              >
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-[#00E676]/10 border border-[#00E676]/30 flex items-center justify-center mx-auto text-[#00E676] shadow-[0_0_15px_rgba(0,230,118,0.15)] animate-pulse">
                    <ShieldCheck className="w-5.5 h-5.5" />
                  </div>
                  <h2 className="text-lg font-black text-text-primary uppercase tracking-tight font-display">
                    Verification Code Sent
                  </h2>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    We've dispatched a 6-digit code to <br />
                    <span className="text-text-primary font-bold font-mono">+91 {phone}</span>
                  </p>
                </div>

                {/* Developer Copy-Paste helper */}
                {devOtpCode && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={prefillDevCode}
                    className="p-3 rounded-xl border border-dashed border-[#FBBC05]/30 bg-[#FBBC05]/5 text-[10px] font-mono text-[#FBBC05] text-center cursor-pointer hover:bg-[#FBBC05]/10 hover:border-[#FBBC05]/60 transition-all flex items-center justify-center space-x-1.5"
                  >
                    <span className="animate-pulse">⚡</span>
                    <span>Developer OTP Code: <strong className="underline font-bold text-xs">{devOtpCode}</strong> (Click to Auto-Verify)</span>
                  </motion.div>
                )}

                {/* 6 Digits OTP Grid */}
                <div className="flex justify-between gap-2 max-w-sm mx-auto">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      type="text"
                      maxLength={1}
                      pattern="\d*"
                      inputMode="numeric"
                      ref={(el) => { digitRefs.current[idx] = el; }}
                      value={digit}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(idx, e)}
                      className="w-12 h-12 rounded-xl border border-glass-border bg-bg-base/30 text-text-primary text-center font-mono text-lg font-black focus:outline-none focus:border-accent hover:border-glass-border-hover focus:ring-1 focus:ring-accent-glow transition-all"
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep('input_phone')}
                    className="text-xs text-text-secondary hover:text-text-primary hover:underline transition-colors"
                  >
                    Change phone number
                  </button>

                  <button
                    type="button"
                    disabled={resendTimer > 0}
                    onClick={handleResend}
                    className={`flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider font-mono ${
                      resendTimer > 0
                        ? 'text-text-muted cursor-not-allowed'
                        : 'text-accent hover:underline hover:text-[#7bb3ff]'
                    }`}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSending ? 'animate-spin' : ''}`} />
                    <span>{resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend Code'}</span>
                  </button>
                </div>
              </motion.div>
            )}

            {step === 'success' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="py-10 flex flex-col items-center justify-center text-center space-y-6"
              >
                <div className="w-16 h-16 rounded-full bg-[#00E676]/10 border border-[#00E676]/40 flex items-center justify-center text-[#00E676] shadow-[0_0_20px_rgba(0,230,118,0.2)]">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-black text-[#00E676] uppercase font-display tracking-tight">
                    Access Granted!
                  </h3>
                  <p className="text-xs text-text-secondary leading-relaxed font-mono">
                    Phone verification was successful.<br />
                    Redirecting you to active telemetry deck...
                  </p>
                </div>
              </motion.div>
            )}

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
                    Gateway Error
                  </h3>
                  <p className="text-xs text-text-secondary font-mono max-w-xs leading-relaxed">
                    {errorMsg || 'Failed to authenticate phone number.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('input_phone')}
                  className="px-6 py-2.5 rounded-xl border border-glass-border hover:border-accent text-text-primary hover:text-accent font-black text-[10px] uppercase tracking-widest transition-all font-mono"
                >
                  Return to Gateway
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Privacy Disclaimer footer */}
          <div className="mt-8 pt-4 border-t border-glass-border text-center">
            <p className="text-[9px] text-text-muted font-mono leading-normal">
              Authentication secured with AES-256 equivalent keys. OTP code expires automatically after 300 seconds. No storage of secondary telephone data.
            </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
