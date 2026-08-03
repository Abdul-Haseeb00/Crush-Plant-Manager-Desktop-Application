// src/components/ConfirmationDialog.jsx
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Trash2,
  CheckCircle2,
  Info,
  X,
  Loader2,
} from 'lucide-react';

const variantStyles = {
  danger: {
    icon: Trash2,
    iconBg: 'bg-error/10',
    iconColor: 'text-error',
    button: 'bg-error hover:bg-error/90 focus:ring-error text-on-error',
    detailBorder: 'border-error/20',
    warningText: 'text-error/80',
  },
  warning: {
    icon: AlertTriangle,
    iconBg: 'bg-warning/10',
    iconColor: 'text-warning',
    button: 'bg-warning hover:bg-warning/90 focus:ring-warning text-on-warning',
    detailBorder: 'border-warning/20',
    warningText: 'text-warning/80',
  },
  info: {
    icon: Info,
    iconBg: 'bg-primary/10',
    iconColor: 'text-primary',
    button: 'bg-primary hover:bg-primary/90 focus:ring-primary text-on-primary',
    detailBorder: 'border-primary/20',
    warningText: '',
  },
  success: {
    icon: CheckCircle2,
    iconBg: 'bg-success/10',
    iconColor: 'text-success',
    button: 'bg-success hover:bg-success/90 focus:ring-success text-on-success',
    detailBorder: 'border-success/20',
    warningText: '',
  },
};

export const ConfirmationDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'info',
  icon: CustomIcon,
  isLoading = false,
  details = [],
}) => {
  const dialogRef = useRef(null);
  const confirmButtonRef = useRef(null);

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

  // Keyboard handling: ESC closes, Enter confirms
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isLoading) {
        onClose();
      }
      if (event.key === 'Enter' && !isLoading) {
        event.preventDefault();
        onConfirm();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      confirmButtonRef.current?.focus();
    }, 50);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
      clearTimeout(focusTimer);
    };
  }, [isOpen, onClose, onConfirm, isLoading]);

  // Focus trap (Tab cycles inside dialog)
  useEffect(() => {
    if (!isOpen || !dialogRef.current) return;

    const dialog = dialogRef.current;
    const focusable = dialog.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    const handleTab = (event) => {
      if (event.key !== 'Tab') return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    dialog.addEventListener('keydown', handleTab);
    return () => dialog.removeEventListener('keydown', handleTab);
  }, [isOpen]);

  if (!isOpen) return null;

  const style = variantStyles[variant] || variantStyles.info;
  const Icon = CustomIcon || style.icon;

  const dialogContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center font-[Inter]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/25 backdrop-blur-[3px] transition-opacity duration-150"
        style={{ animation: 'confirmBackdropFadeIn 150ms ease-out' }}
        onClick={() => !isLoading && onClose()}
        aria-hidden="true"
      />

      {/* Dialog Panel */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="relative w-full max-w-md mx-4 bg-surface-container-lowest rounded-[20px] 
                   shadow-[0_24px_48px_-12px_rgba(0,0,0,0.18),0_12px_24px_-8px_rgba(0,0,0,0.12)] 
                   border border-outline-variant/40 overflow-hidden"
        style={{ animation: 'confirmEnter 180ms cubic-bezier(0.16, 1, 0.3, 1)' }}
      >
        {/* Close Button */}
        <button
          onClick={() => !isLoading && onClose()}
          className="absolute top-4 right-4 p-1.5 rounded-full text-on-surface-variant/50 
                     hover:text-on-surface-variant hover:bg-surface-container-high 
                     transition-all duration-150"
          aria-label="Close dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6">
          {/* Header: Icon + Text */}
          <div className="flex items-start gap-4">
            <div
              className={`flex-shrink-0 w-12 h-12 rounded-[14px] ${style.iconBg} 
                          flex items-center justify-center`}
            >
              <Icon className={`w-6 h-6 ${style.iconColor}`} />
            </div>

            <div className="flex-1 min-w-0 pt-0.5 pr-6">
              <h3
                id="confirm-title"
                className="text-lg font-semibold text-on-surface leading-tight tracking-tight"
              >
                {title}
              </h3>

              {description && (
                <p className="mt-1.5 text-sm text-on-surface-variant/80 leading-relaxed">
                  {description}
                </p>
              )}
            </div>
          </div>

          {/* Details Preview */}
          {details.length > 0 && (
            <div
              className={`mt-5 rounded-xl border ${style.detailBorder} 
                          bg-surface-container-low p-4`}
            >
              <div className="space-y-2.5">
                {details.map((item, index) => (
                  <div key={index} className="flex justify-between items-center text-sm">
                    <span className="text-on-surface-variant/70 font-medium">
                      {item.label}
                    </span>
                    <span
                      className="text-on-surface font-mono-amount font-semibold tabular-nums"
                    >
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Irreversible action warning */}
          {variant === 'danger' && (
            <p
              className={`mt-4 text-xs ${style.warningText} flex items-center gap-1.5 
                          font-medium`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              This action cannot be undone.
            </p>
          )}
        </div>

        {/* Actions Footer */}
        <div
          className="flex items-center justify-end gap-3 px-6 py-4 
                     bg-surface-container-low/50 border-t border-outline-variant/30"
        >
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2.5 rounded-lg text-sm font-semibold text-on-surface-variant 
                       bg-surface-container-high hover:bg-surface-container 
                       border border-outline-variant focus:outline-none 
                       focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 
                       focus:ring-offset-surface-container-lowest
                       disabled:opacity-50 disabled:cursor-not-allowed
                       transition-all active:scale-95"
          >
            {cancelLabel}
          </button>

          <button
            ref={confirmButtonRef}
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2.5 rounded-lg text-sm font-semibold 
                       focus:outline-none focus:ring-2 focus:ring-offset-2 
                       focus:ring-offset-surface-container-lowest
                       disabled:opacity-70 disabled:cursor-not-allowed 
                       transition-all active:scale-95 
                       flex items-center gap-2 ${style.button}`}
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>

      <style>{`
        @keyframes confirmBackdropFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes confirmEnter {
          from {
            opacity: 0;
            transform: scale(0.96) translateY(8px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
    </div>
  );

  return createPortal(dialogContent, document.body);
};