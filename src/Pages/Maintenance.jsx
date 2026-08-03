// src/pages/Maintenance.jsx
import { useEffect, useState } from 'react';
import { Wrench, Clock, Mail, RefreshCw } from 'lucide-react';

const Maintenance = () => {
  const [dots, setDots] = useState('');
  const [appVersion, setAppVersion] = useState('1.0.0');

  // Animated dots effect
  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? '' : prev + '.'));
    }, 800);
    return () => clearInterval(interval);
  }, []);

  // Get app version safely
  useEffect(() => {
    if (window.api?.application?.getVersion) {
      window.api.application.getVersion().then(setAppVersion).catch(() => {});
    }
  }, []);

  const handleContact = () => {
    window.location.href = 'mailto:support@crushplant.pro';
  };

  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <div className="h-screen w-screen bg-surface flex flex-col items-center justify-center px-6 select-none">
      {/* Subtle background circles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-10 -left-20 w-80 h-80 rounded-full bg-primary/[0.02]" />
        <div className="absolute -bottom-20 right-10 w-96 h-96 rounded-full bg-primary/[0.03]" />
      </div>

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center max-w-sm w-full text-center">
        {/* Icon – simple and prominent */}
        <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-6">
          <Wrench className="w-9 h-9 text-primary" />
        </div>

        {/* Title and description */}
        <h1 className="text-2xl font-bold text-on-surface tracking-tight mb-2">
          Under Maintenance
        </h1>
        <p className="text-sm text-on-surface-variant leading-relaxed mb-8">
          We are making things better for you.
          <br />
          Please check back shortly{dots}
        </p>

        {/* Expected downtime */}
        <div className="flex items-center gap-3 bg-surface-container-lowest border border-outline-variant rounded-xl px-4 py-3 w-full mb-6">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 text-primary" />
          </div>
          <div className="text-left">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
              Expected Downtime
            </p>
            <p className="text-sm font-semibold text-on-surface mt-0.5">
              30 to 60 minutes
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-3 w-full">
          <button
            onClick={handleRetry}
            className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-on-primary rounded-lg text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Retry
          </button>
          <button
            onClick={handleContact}
            className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 bg-surface-container-low border border-outline-variant text-on-surface-variant rounded-lg text-sm font-semibold hover:bg-surface-container-high active:scale-95 transition-all"
          >
            <Mail className="w-4 h-4" />
            Contact Support
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="absolute bottom-6 left-0 right-0 text-center">
        <p className="text-[11px] text-on-surface-variant/60">
          CrushPlant Pro — v{appVersion}
        </p>
      </div>
    </div>
  );
};

export default Maintenance;