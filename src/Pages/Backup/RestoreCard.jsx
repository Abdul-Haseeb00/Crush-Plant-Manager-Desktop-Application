// src/pages/Backup/RestoreCard.jsx
import { useState } from 'react';
import {
  RotateCcw,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FolderOpen,
} from 'lucide-react';
import { ConfirmationDialog } from '../../components/ConfirmationDialog';

const RestoreCard = ({ onSuccess, onError }) => {
  const [selectedPath, setSelectedPath] = useState(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [status, setStatus] = useState(null); // 'success' | 'error' | null
  const [statusMessage, setStatusMessage] = useState('');

  const handleChooseFile = async () => {
    try {
      const result = await window.api.backup.chooseRestoreFile();
      if (result.cancelled || !result.success) return;
      setSelectedPath(result.filePath);
      const parts = result.filePath.replace(/\\/g, '/').split('/');
      setSelectedFileName(parts[parts.length - 1]);
      setStatus(null);
      setStatusMessage('');
    } catch (err) {
      setStatus('error');
      setStatusMessage('Failed to open file dialog.');
    }
  };

  const handleRestoreRequest = () => {
    if (!selectedPath) return;
    setShowConfirm(true);
  };

  const handleConfirmRestore = async () => {
    setShowConfirm(false);
    setIsLoading(true);
    setStatus(null);
    setStatusMessage('');
    try {
      const res = await window.api.backup.restoreFromPath(selectedPath);
      if (res.success) {
        setStatus('success');
        setStatusMessage(
          'Database restored successfully. The application will now restart.'
        );
        onSuccess?.();
        setTimeout(() => window.api.backup.restartApp(), 2500);
      } else {
        setStatus('error');
        setStatusMessage(res.error || 'Restore failed.');
        onError?.(res.error);
      }
    } catch (err) {
      setStatus('error');
      setStatusMessage('Unexpected error during restore.');
      onError?.(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-secondary/10 text-secondary shrink-0">
            <RotateCcw className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-on-surface mb-1">Restore Backup</h3>
            <p className="text-sm text-on-surface-variant/80 mb-5">
              Restore your application data from a previously created backup file.
            </p>

            {/* Choose file button */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2">
                Choose Backup File
              </label>
              <button
                onClick={handleChooseFile}
                disabled={isLoading || status === 'success'}
                className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-lg text-sm font-semibold bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-container active:scale-95 transition-all disabled:opacity-50"
              >
                <FolderOpen className="w-4 h-4" />
                {selectedPath ? 'Change File' : 'Choose File'}
              </button>
            </div>

            {/* Selected file info */}
            {selectedPath && (
              <div className="flex items-center gap-2 px-3 py-2 mb-4 bg-primary/5 border border-primary/10 rounded-lg">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                <span className="text-sm text-primary font-medium">
                  Selected: {selectedFileName}
                </span>
              </div>
            )}

            {/* Status messages */}
            {status === 'success' && (
              <div className="flex items-center gap-2 px-3 py-2 mb-4 bg-success/10 border border-success/20 rounded-lg">
                <CheckCircle2 className="w-4 h-4 text-success" />
                <span className="text-sm text-success font-medium">{statusMessage}</span>
              </div>
            )}
            {status === 'error' && (
              <div className="flex items-center gap-2 px-3 py-2 mb-4 bg-error/10 border border-error/20 rounded-lg">
                <AlertCircle className="w-4 h-4 text-error" />
                <span className="text-sm text-error font-medium">{statusMessage}</span>
              </div>
            )}

            {/* Restore button */}
            <button
              onClick={handleRestoreRequest}
              disabled={!selectedPath || isLoading || status === 'success'}
              className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-lg text-sm font-semibold bg-primary text-on-primary hover:opacity-90 active:scale-95 shadow-sm transition-all disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Restoring...
                </>
              ) : status === 'success' ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Restarting...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Restore
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <ConfirmationDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmRestore}
        title="Confirm Restore"
        description="This will replace your current database with the selected backup. All existing data will be lost."
        confirmLabel="Restore Now"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isLoading}
        details={[{ label: 'File', value: selectedFileName }]}
      />
    </>
  );
};

export default RestoreCard;