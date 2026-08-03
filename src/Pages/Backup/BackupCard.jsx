// src/pages/Backup/BackupCard.jsx
import React, { memo, useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import { ConfirmationDialog } from '../../components/ConfirmationDialog';

const BackupCard = memo(function BackupCard({ onSuccess, onError }) {
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleBackup = async () => {
    setShowConfirm(false);
    setIsLoading(true);
    try {
      const result = await window.api.backup.create();
      if (result.cancelled) return;
      if (result.success) {
        onSuccess?.(result.message);
      } else {
        onError?.(result.error);
      }
    } catch (err) {
      onError?.('Unexpected error during backup.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary/10 text-primary shrink-0">
            <Save className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-on-surface mb-1">Create Backup</h3>
            <p className="text-sm text-on-surface-variant/80 mb-5">
              Create a complete backup of all your application data including customers, sales,
              payments, expenses, and products.
            </p>
            <button
              onClick={() => setShowConfirm(true)}
              disabled={isLoading}
              className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-lg text-sm font-semibold bg-primary text-on-primary hover:bg-primary/90 active:scale-95 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Creating...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" /> Create Backup
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <ConfirmationDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleBackup}
        title="Confirm Backup"
        description="A copy of your entire database will be saved to your chosen location. This may take a few moments."
        confirmLabel="Backup Now"
        cancelLabel="Cancel"
        variant="info"
        isLoading={isLoading}
      />
    </>
  );
});

export default BackupCard;