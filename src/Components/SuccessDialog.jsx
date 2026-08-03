// src/components/SuccessDialog.jsx
import { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, X } from 'lucide-react';

export const SuccessDialog = ({
  isOpen,
  onClose,
  title = 'Success',
  message,
  details = [],
  autoClose = true,
  autoCloseDuration = 3000,
  showOkButton = false,
}) => {
  const dialogRef = useRef(null);
  const okButtonRef = useRef(null);
  const [progress, setProgress] = useState(100);

  // ── Blur the entire app behind the dialog ──
  useEffect(() => {
    if (!isOpen) return;

    const rootEl = document.getElementById('root');
    if (rootEl) {
      rootEl.style.filter = 'blur(4px) brightness(0.7)';
      rootEl.style.transition = 'filter 150ms ease-out';
    }

    return () => {
      if (rootEl) {
        rootEl.style.filter = '';
        rootEl.style.transition = '';
      }
    };
  }, [isOpen]);

  // ── Auto‑close countdown with smooth progress update ──
  useEffect(() => {
    if (!isOpen) return;

    let timer;
    let progressTimer;

    if (autoClose && !showOkButton) {
      const startTime = Date.now();
      const duration = autoCloseDuration;

      const updateProgress = () => {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
        setProgress(remaining);

        if (remaining > 0) {
          progressTimer = requestAnimationFrame(updateProgress);
        }
      };

      progressTimer = requestAnimationFrame(updateProgress);
      timer = setTimeout(() => onClose(), autoCloseDuration);
    }

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(progressTimer);
    };
  }, [isOpen, onClose, autoClose, autoCloseDuration, showOkButton]);

  // ── Keyboard handling: Esc closes, Enter confirms ──
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' || event.key === 'Enter') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      okButtonRef.current?.focus();
    }, 100);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
      clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  // ── Focus trap: keep Tab cycling within the dialog ──
  const handleTabKey = useCallback((event) => {
    if (event.key !== 'Tab') return;

    const focusableElements = dialogRef.current?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusableElements?.length) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  }, []);

  if (!isOpen) return null;

  const secondsRemaining = Math.ceil((progress / 100) * (autoCloseDuration / 1000));

  const dialogContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 font-[Inter]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/25 backdrop-blur-[3px] transition-opacity duration-150"
        style={{ animation: 'backdropFadeIn 150ms ease-out' }}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog Panel */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="success-dialog-title"
        aria-describedby={message ? 'success-dialog-message' : undefined}
        onKeyDown={handleTabKey}
        className="relative w-full max-w-[440px] bg-surface-container-lowest rounded-[20px] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.18),0_12px_24px_-8px_rgba(0,0,0,0.12)] border border-outline-variant/40 overflow-hidden"
        style={{ animation: 'dialogEnter 180ms cubic-bezier(0.16, 1, 0.3, 1)', fontFamily: "'Inter', sans-serif" }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full text-on-surface-variant/50 hover:text-on-surface-variant hover:bg-surface-container-high transition-all duration-150"
          aria-label="Dismiss dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="px-8 pt-8 pb-7">
          {/* Success Icon */}
          <div
            className="w-12 h-12 rounded-[14px] bg-success/10 flex items-center justify-center mb-5"
            style={{ animation: 'iconEnter 150ms cubic-bezier(0.16, 1, 0.3, 1) 40ms both' }}
          >
            <CheckCircle2
              className="w-6 h-6 text-success"
              style={{ animation: 'iconScale 150ms cubic-bezier(0.16, 1, 0.3, 1) 60ms both' }}
            />
          </div>

          {/* Title */}
          <h2
            id="success-dialog-title"
            className="text-[22px] font-bold text-on-surface tracking-tight leading-tight mb-2"
          >
            {title}
          </h2>

          {/* Message */}
          {message && (
            <p
              id="success-dialog-message"
              className="text-[15px] text-on-surface-variant/80 leading-relaxed"
            >
              {message}
            </p>
          )}
        </div>

        {/* Details Card */}
        {details.length > 0 && (
          <div className="px-8 pb-2">
            <div className="rounded-xl bg-surface-container-low border border-outline-variant/30 overflow-hidden">
              {details.map((item, index) => (
                <div
                  key={index}
                  className={[
                    'flex items-center justify-between px-4 py-3',
                    index !== details.length - 1 ? 'border-b border-outline-variant/20' : '',
                  ].join(' ')}
                >
                  <span className="text-sm text-on-surface-variant/70">
                    {item.label}
                  </span>
                  <span className="text-sm font-semibold text-on-surface font-mono tabular-nums">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-8 pt-5 pb-7">
          {showOkButton ? (
            <button
              ref={okButtonRef}
              onClick={onClose}
              className="w-full h-[42px] flex items-center justify-center rounded-xl bg-primary text-on-primary text-sm font-semibold hover:shadow-md hover:shadow-primary/20 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 focus:ring-offset-surface-container-lowest transition-all duration-150"
            >
              OK
            </button>
          ) : autoClose ? (
            <div className="space-y-2">
              {/* Countdown text */}
              <p className="text-xs text-center text-on-surface-variant/50">
                Closing automatically in {secondsRemaining}s
              </p>
              {/* Subtle progress indicator */}
              <div className="h-[3px] bg-surface-container-high rounded-full overflow-hidden">
                <div
                  className="h-full bg-success/60 rounded-full transition-none"
                  style={{
                    width: `${progress}%`,
                    transition: 'width 100ms linear',
                  }}
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Inline Animations */}
      <style>{`
        @keyframes backdropFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes dialogEnter {
          from {
            opacity: 0;
            transform: scale(0.96) translateY(8px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        @keyframes iconEnter {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        @keyframes iconScale {
          from {
            opacity: 0;
            transform: scale(0.8);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </div>
  );

  return createPortal(dialogContent, document.body);
};