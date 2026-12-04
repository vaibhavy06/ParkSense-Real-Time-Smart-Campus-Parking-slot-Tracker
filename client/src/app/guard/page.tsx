'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSlots } from '../../hooks/useSlots';
import { useAuth } from '../../hooks/useAuth';
import { apiFetch } from '../../utils/api';
import { Html5Qrcode } from 'html5-qrcode';
import SlotInput from '../../components/guard/SlotInput';
import ActionButtons from '../../components/guard/ActionButtons';
import RecentActions, { GuardActionLog } from '../../components/guard/RecentActions';
import Sidebar from '../../components/layout/Sidebar';
import TopBar from '../../components/layout/TopBar';
import { Sparkles, ShieldCheck, Printer, KeyRound, QrCode, MonitorPlay, Keyboard, Ticket, ShieldAlert, Camera, CameraOff } from 'lucide-react';

export default function GuardGatePage() {
  const router = useRouter();
  const { slots, refetch: refetchSlots } = useSlots();
  const { user, isAuthenticated } = useAuth();

  // Tab State: TACTILE = original override desk, QR_PORTAL = new scanner desk
  const [activeTab, setActiveTab] = useState<'TACTILE' | 'QR_PORTAL'>('QR_PORTAL');

  // Manual Guard inputs
  const [slotCode, setSlotCode] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');

  // QR Validation inputs
  const [ticketId, setTicketId] = useState('');
  const [activeReservations, setActiveReservations] = useState<any[]>([]);
  const [isResLoading, setIsResLoading] = useState(false);

  const [error, setError] = useState<string | undefined>(undefined);
  const [success, setSuccess] = useState<string | undefined>(undefined);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recentLogs, setRecentLogs] = useState<GuardActionLog[]>([]);

  // Camera QR scanner state
  const [isScanning, setIsScanning] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  // Authenticate guard role
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    } else if (user && user.role !== 'GUARD' && user.role !== 'ADMIN') {
      router.push('/map'); // unauthorized redirect
    }
  }, [isAuthenticated, user, router]);

  // Load initial gate logs
  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await apiFetch('/logs?limit=10');
        // Map backend logs to our GuardActionLog structure
        const mappedLogs = data.logs.map((log: any) => ({
          id: log.id,
          slotCode: log.slot.slotCode,
          vehicleNo: log.vehicleNo || 'ANONYMOUS',
          action: log.action,
          timestamp: log.timestamp,
        }));
        setRecentLogs(mappedLogs);
      } catch (err) {}
    };

    if (isAuthenticated) fetchLogs();
  }, [isAuthenticated]);

  // Fetch active reservations for the simulated QR deck
  const fetchActiveReservations = async () => {
    setIsResLoading(true);
    try {
      const data = await apiFetch('/reservations/active');
      setActiveReservations(data || []);
    } catch (err) {
      console.error('Failed to fetch active reservations:', err);
    } finally {
      setIsResLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchActiveReservations();
      // Poll active holds every 10 seconds for real-time gate accuracy
      const interval = setInterval(fetchActiveReservations, 10000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  const findSlotByCode = (code: string) => {
    return slots.find((s: any) => s.slotCode.trim().toUpperCase() === code.trim().toUpperCase());
  };

  const handleEntry = async () => {
    setError(undefined);
    setSuccess(undefined);

    if (!slotCode.trim()) {
      setError('Please specify a slot code (e.g. A-01).');
      return;
    }

    if (!vehicleNo.trim()) {
      setError('Please provide a vehicle registration plate number.');
      return;
    }

    const slot = findSlotByCode(slotCode);
    if (!slot) {
      setError(`Slot "${slotCode}" not found on campus map.`);
      return;
    }

    if (slot.status === 'OCCUPIED') {
      setError(`Slot "${slotCode}" is already marked as OCCUPIED.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await apiFetch('/logs', {
        method: 'POST',
        body: JSON.stringify({
          slotId: slot.id,
          vehicleNo: vehicleNo.trim().toUpperCase(),
          action: 'ENTRY',
        }),
      });

      setSuccess(`✅ Successfully logged ENTRY for vehicle ${vehicleNo.toUpperCase()} at slot ${slotCode}!`);
      
      // Update shift audit feed locally
      const newLog: GuardActionLog = {
        id: data.log.id,
        slotCode,
        vehicleNo: vehicleNo.trim().toUpperCase(),
        action: 'ENTRY',
        timestamp: new Date().toISOString(),
      };
      setRecentLogs((prev) => [newLog, ...prev.slice(0, 9)]);

      // Reset fields
      setSlotCode('');
      setVehicleNo('');
      refetchSlots();
    } catch (err: any) {
      setError(err.message || 'Failed to submit entry event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExit = async () => {
    setError(undefined);
    setSuccess(undefined);

    if (!slotCode.trim()) {
      setError('Please specify a slot code (e.g. A-01).');
      return;
    }

    const slot = findSlotByCode(slotCode);
    if (!slot) {
      setError(`Slot "${slotCode}" not found on campus map.`);
      return;
    }

    if (slot.status === 'AVAILABLE') {
      setError(`Slot "${slotCode}" is already AVAILABLE.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await apiFetch('/logs', {
        method: 'POST',
        body: JSON.stringify({
          slotId: slot.id,
          action: 'EXIT',
          vehicleNo: vehicleNo.trim() || undefined,
        }),
      });

      setSuccess(`✅ Successfully logged EXIT at slot ${slotCode}. Spot is now AVAILABLE!`);
      
      const newLog: GuardActionLog = {
        id: data.log.id,
        slotCode,
        vehicleNo: data.log.vehicleNo || 'DEPARTED',
        action: 'EXIT',
        timestamp: new Date().toISOString(),
      };
      setRecentLogs((prev) => [newLog, ...prev.slice(0, 9)]);

      setSlotCode('');
      setVehicleNo('');
      refetchSlots();
    } catch (err: any) {
      setError(err.message || 'Failed to submit exit event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOverrideStatus = async (status: string) => {
    setError(undefined);
    setSuccess(undefined);

    if (!slotCode.trim()) {
      setError('Specify slot code to manually override (e.g. A-01).');
      return;
    }

    const slot = findSlotByCode(slotCode);
    if (!slot) {
      setError(`Slot "${slotCode}" not found.`);
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch(`/slots/${slot.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });

      setSuccess(`🔧 Overrode Slot ${slotCode} status manually to: ${status}!`);
      
      setSlotCode('');
      setVehicleNo('');
      refetchSlots();
    } catch (err: any) {
      setError(err.message || 'Status override failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyQr = async (scannedId?: string) => {
    setError(undefined);
    setSuccess(undefined);
    const idToVerify = scannedId || ticketId;

    if (!idToVerify.trim()) {
      setError('Please specify or scan a valid Ticket ID.');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await apiFetch('/logs/verify-qr', {
        method: 'POST',
        body: JSON.stringify({ ticketId: idToVerify.trim() }),
      });

      setSuccess(`✅ ${data.message}`);
      
      // Update shift audit logs locally
      const newLog: GuardActionLog = {
        id: data.log.id,
        slotCode: data.log.slotCode,
        vehicleNo: data.log.vehicleNo,
        action: 'ENTRY',
        timestamp: data.log.timestamp,
      };
      setRecentLogs((prev) => [newLog, ...prev.slice(0, 9)]);

      setTicketId('');
      fetchActiveReservations();
      refetchSlots();
    } catch (err: any) {
      setError(err.message || 'QR Ticket verification failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---- Camera QR scanner ----
  const stopScanner = async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    setIsScanning(false);
    if (scanner) {
      try {
        if (scanner.isScanning) await scanner.stop();
        scanner.clear();
      } catch {
        // scanner teardown errors are non-fatal
      }
    }
  };

  const startScanner = async () => {
    setError(undefined);
    setSuccess(undefined);
    setScannerError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerError('Camera access is not available in this browser.');
      return;
    }

    try {
      // Reveal the scanner container first — html5-qrcode measures it on start()
      setIsScanning(true);
      await new Promise((r) => setTimeout(r, 80));

      const scanner = new Html5Qrcode('qr-reader-scanner');
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 260, height: 260 } },
        (decodedText) => {
          const raw = String(decodedText || '').trim();
          if (raw) {
            void stopScanner();
            setTicketId(raw);
            handleVerifyQr(raw);
          }
        },
        () => {
          // per-frame decode misses are normal — keep scanning
        }
      );
    } catch (err: any) {
      scannerRef.current = null;
      setIsScanning(false);
      setScannerError(
        err?.name === 'NotAllowedError' || /permission/i.test(String(err?.message || ''))
          ? 'Camera permission denied. Allow camera access or use manual ticket entry.'
          : 'Could not start the camera. Check device permissions.'
      );
    }
  };

  // Stop the camera when leaving the page or switching tabs
  useEffect(() => {
    return () => { void stopScanner(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeTab === 'TACTILE') void stopScanner();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-bg-base flex transition-colors duration-300">
      {/* Collapsible Sidebar */}
      <Sidebar />

      {/* Main Content Area shifted left in desktop */}
      <div className="flex-1 md:pl-16 flex flex-col min-h-screen relative z-10">
        
        {/* Topbar HUD */}
        <TopBar />

        {/* Dash Grid */}
        <main className="flex-grow max-w-5xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 pb-24 lg:pb-12 no-print">
          
          {/* Left Column Access Card (Manual or QR) - Span 7 columns */}
          <div className="lg:col-span-7 flex flex-col space-y-6">
            
            {/* Glassmorphic Tab Selector */}
            <div className="flex p-1.5 rounded-2xl border border-glass-border bg-bg-surface/50 backdrop-blur-md">
              <button
                onClick={() => { setActiveTab('QR_PORTAL'); setError(undefined); setSuccess(undefined); }}
                className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 ${
                  activeTab === 'QR_PORTAL'
                    ? 'bg-accent text-white shadow-lg shadow-accent/20'
                    : 'text-text-secondary hover:text-text-primary hover:bg-bg-base/30'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>QR Clearance Scanner</span>
              </button>
              <button
                onClick={() => { setActiveTab('TACTILE'); setError(undefined); setSuccess(undefined); }}
                className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 ${
                  activeTab === 'TACTILE'
                    ? 'bg-accent text-white shadow-lg shadow-accent/20'
                    : 'text-text-secondary hover:text-text-primary hover:bg-bg-base/30'
                }`}
              >
                <Keyboard className="w-4 h-4" />
                <span>Tactile Override Desk</span>
              </button>
            </div>

            {/* Core Action Board */}
            <div className="p-6 sm:p-8 rounded-3xl border border-glass-border bg-bg-surface/60 backdrop-blur-md shadow-2xl flex flex-col justify-between flex-grow">
              
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="space-y-1">
                    <div className="inline-flex items-center space-x-2 bg-accent/10 border border-accent/30 px-3 py-1.5 rounded-full">
                      <Sparkles className="w-3.5 h-3.5 text-accent animate-pulse" />
                      <span className="text-[9px] font-black uppercase tracking-widest text-accent font-mono">
                        {activeTab === 'QR_PORTAL' ? 'Digital QR Terminal' : 'Tactile Access Desk'}
                      </span>
                    </div>
                    <h2 className="text-xl font-black text-text-primary uppercase tracking-tight font-display">
                      {activeTab === 'QR_PORTAL' ? 'QR Clearance Scanner' : 'Tactile Control Desk'}
                    </h2>
                  </div>

                  <button
                    onClick={() => window.print()}
                    className="p-2.5 rounded-xl border border-glass-border hover:border-glass-border-hover text-text-secondary hover:text-text-primary transition-all active:scale-95"
                    title="Print Slot Layout Grid"
                  >
                    <Printer className="w-4.5 h-4.5" />
                  </button>
                </div>

                {/* Validation Messages */}
                {success && (
                  <div className="p-4 mb-5 rounded-2xl bg-available/10 border border-available/20 text-xs font-black text-available shadow-md animate-pulse">
                    {success}
                  </div>
                )}
                {error && (
                  <div className="p-4 mb-5 rounded-2xl bg-occupied/10 border border-occupied/20 text-xs font-black text-occupied shadow-md">
                    {error}
                  </div>
                )}

                {activeTab === 'TACTILE' ? (
                  /* Original Tactile Override Controls */
                  <div className="space-y-6">
                    <SlotInput
                      value={slotCode}
                      onChange={setSlotCode}
                      vehicleNo={vehicleNo}
                      setVehicleNo={setVehicleNo}
                      error={undefined} // handled locally
                    />

                    <ActionButtons
                      onEntry={handleEntry}
                      onExit={handleExit}
                      onOverrideStatus={handleOverrideStatus}
                      isSubmitting={isSubmitting}
                      disabled={slots.length === 0}
                    />
                  </div>
                ) : (
                  /* Dynamic QR Ticket Validation */
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="block text-[10px] font-black uppercase tracking-widest text-text-secondary">
                        Scan or Type Passenger Ticket ID
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-grow">
                          <Ticket className="absolute left-4 top-3.5 w-4 h-4 text-text-muted" />
                          <input
                            type="text"
                            placeholder="e.g. clvn5... or paste QR data"
                            value={ticketId}
                            onChange={(e) => setTicketId(e.target.value)}
                            className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-glass-border bg-bg-base/30 text-text-primary text-sm focus:outline-none focus:border-accent transition-all font-mono"
                          />
                        </div>
                        <button
                          onClick={() => handleVerifyQr()}
                          disabled={isSubmitting || !ticketId}
                          className="px-6 rounded-2xl bg-accent text-white font-black text-xs uppercase tracking-widest hover:opacity-90 shadow-md transition-all duration-300 disabled:opacity-50 active:scale-95 flex items-center justify-center"
                        >
                          Verify Pass
                        </button>
                      </div>
                    </div>

                    {/* Live camera QR viewfinder */}
                    <div className="border border-glass-border bg-bg-base/40 rounded-2xl p-5 text-center flex flex-col items-center justify-center space-y-3 relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-accent rounded-tl-lg" />
                      <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-accent rounded-tr-lg" />
                      <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-accent rounded-bl-lg" />
                      <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-accent rounded-br-lg" />

                      <div id="qr-reader-scanner" className={`w-full max-w-xs aspect-square ${isScanning ? '' : 'hidden'}`} />

                      {isScanning ? (
                        <>
                          <span className="text-xs font-black uppercase text-available tracking-wider flex items-center">
                            <span className="w-2 h-2 rounded-full bg-available animate-pulse mr-2" />
                            Scanner Live — point at ticket QR
                          </span>
                          <button
                            onClick={stopScanner}
                            className="flex items-center space-x-2 py-2 px-4 rounded-xl border border-occupied/40 text-occupied text-[10px] font-black uppercase tracking-widest hover:bg-occupied/10 transition-all"
                          >
                            <CameraOff className="w-3.5 h-3.5" />
                            <span>Stop Camera</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <div className="w-12 h-12 rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center text-accent">
                            <QrCode className="w-6 h-6" />
                          </div>
                          <span className="text-xs font-black uppercase text-text-primary tracking-wider">
                            Dynamic Gate Decoder Engine
                          </span>
                          <span className="text-[10px] text-text-secondary uppercase tracking-widest leading-relaxed max-w-xs">
                            Point the camera at a student&apos;s ticket QR to verify and fulfill the hold instantly.
                          </span>
                          <button
                            onClick={startScanner}
                            className="flex items-center space-x-2 py-2.5 px-5 rounded-xl bg-accent text-white text-[10px] font-black uppercase tracking-widest hover:opacity-90 shadow-md transition-all active:scale-95"
                          >
                            <Camera className="w-4 h-4" />
                            <span>Scan QR with Camera</span>
                          </button>
                        </>
                      )}

                      {scannerError && (
                        <span className="text-[10px] font-bold text-occupied uppercase tracking-wider max-w-xs">
                          {scannerError}
                        </span>
                      )}
                    </div>

                    {/* Active holds simulator deck */}
                    <div className="space-y-3 mt-4">
                      <div className="flex items-center justify-between border-b border-glass-border/30 pb-2">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-text-secondary flex items-center">
                          <MonitorPlay className="w-3.5 h-3.5 text-accent mr-1.5 animate-pulse" />
                          <span>Active Campus Holds Monitor</span>
                        </h4>
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded border border-glass-border bg-bg-base text-text-secondary font-black">
                          {activeReservations.length} Queueing
                        </span>
                      </div>

                      {isResLoading && activeReservations.length === 0 ? (
                        <div className="py-8 text-center text-[10px] font-black uppercase text-text-muted">
                          Checking gate holds...
                        </div>
                      ) : activeReservations.length === 0 ? (
                        <div className="p-4 rounded-xl border border-glass-border/40 bg-bg-base/30 text-center flex flex-col items-center justify-center space-y-1.5">
                          <ShieldAlert className="w-4 h-4 text-text-muted" />
                          <span className="text-[10px] font-black uppercase text-text-secondary">No Active Gate Reservation holds</span>
                          <span className="text-[9px] text-text-muted">Students can reserve slot hold via live map page.</span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                          {activeReservations.map((resv: any) => (
                            <div
                              key={resv.id}
                              className="p-3 rounded-xl border border-glass-border hover:border-accent/40 bg-bg-base/60 hover:bg-bg-base/90 transition-all flex items-center justify-between group"
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center space-x-1.5">
                                  <span className="text-xs font-black font-mono text-accent">{resv.slot.slotCode}</span>
                                  <span className="text-[9px] font-black uppercase text-text-primary">{resv.user.name}</span>
                                </div>
                                <div className="text-[9px] font-mono text-text-secondary uppercase">
                                  Plate: {resv.user.vehicleNo || 'UNREGISTERED'} • ID: {resv.id.substring(0, 8)}...
                                </div>
                              </div>

                              <button
                                onClick={() => handleVerifyQr(resv.id)}
                                disabled={isSubmitting}
                                className="py-1.5 px-3 rounded-lg bg-available hover:bg-available/90 text-white font-black text-[9px] uppercase tracking-wider shadow-sm transition-all duration-300 group-hover:scale-105 active:scale-95"
                              >
                                Scan Clearance
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2 text-[10px] text-text-secondary/70 italic mt-8 border-t border-glass-border/30 pt-4">
                <ShieldCheck className="w-3.5 h-3.5 text-available animate-pulse" />
                <span>AKTU college network security protocol active. Audits synced in real-time.</span>
              </div>

            </div>
          </div>

          {/* Right Column Shift Logs - Span 5 columns */}
          <div className="lg:col-span-5 flex flex-col space-y-6">
            <RecentActions logs={recentLogs} />
          </div>

        </main>
      </div>

      {/* PRINT-ONLY MODE GRID VIEW */}
      <div className="hidden print:block p-8">
        <h1 className="text-xl font-bold mb-4 uppercase tracking-wider text-center border-b pb-2">
          ParkSense - AKTU Campus Parking Slot layout
        </h1>
        <div className="print-grid">
          {slots.map((s: any) => (
            <div key={s.id} className="p-2 border rounded font-mono text-center text-xs">
              <div className="font-bold">{s.slotCode}</div>
              <div className="text-[10px] mt-1">{s.status}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
