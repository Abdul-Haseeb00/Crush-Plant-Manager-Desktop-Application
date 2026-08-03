// src/pages/Backup.jsx
import { useState, useEffect } from 'react';
import { FolderOpen, Copy, Check } from 'lucide-react';
import BackupCard from './BackupCard';
import RestoreCard from './RestoreCard';
import { SuccessDialog } from '../../components/SuccessDialog';

const Backup = () => {
  const [dbPath, setDbPath] = useState('');
  const [copied, setCopied] = useState(false);

  // Shared success dialog state
  const [successDialog, setSuccessDialog] = useState({
    open: false,
    title: '',
    message: '',
  });

  useEffect(() => {
    window.api.backup.databasePath().then((r) => r.success && setDbPath(r.path));
  }, []);

  const handleCopy = async () => {
    if (!dbPath) return;
    await navigator.clipboard.writeText(dbPath);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleBackupSuccess = () => {
    setSuccessDialog({
      open: true,
      title: 'Backup Created',
      message: 'Your database has been backed up successfully.',
    });
  };

  const handleRestoreSuccess = () => {
    setSuccessDialog({
      open: true,
      title: 'Restore Complete',
      message: 'The database has been restored. The application will now restart.',
    });
  };

  const closeSuccess = () => setSuccessDialog((prev) => ({ ...prev, open: false }));

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-on-surface mb-1">Backup & Restore</h1>
        <p className="text-sm text-on-surface-variant">Backup your data regularly to keep it safe.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <BackupCard onSuccess={handleBackupSuccess} />
        <RestoreCard onSuccess={handleRestoreSuccess} />
      </div>

      <div className="bg-surface-container-low rounded-xl border border-outline-variant/50 p-5">
        <div className="flex items-center gap-2 mb-3">
          <FolderOpen className="w-4 h-4 text-on-surface-variant" />
          <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">Current Database</h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex-1 bg-surface-container-high rounded-lg px-4 py-2.5 border border-outline-variant/40">
            <p className="text-xs text-on-surface-variant/60 mb-0.5">Database Location</p>
            <p className="text-sm font-mono text-on-surface truncate">{dbPath || 'Loading...'}</p>
          </div>
          <button
            onClick={handleCopy}
            disabled={!dbPath || copied}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-all ${
              copied
                ? 'bg-success/10 text-success border-success/30'
                : 'bg-surface-container-high text-on-surface-variant border-outline-variant/50 hover:bg-surface-container'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" /> Copied
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" /> Copy
              </>
            )}
          </button>
        </div>
      </div>

      <SuccessDialog
        isOpen={successDialog.open}
        onClose={closeSuccess}
        title={successDialog.title}
        message={successDialog.message}
        autoClose={true}
        autoCloseDuration={3000}
      />
    </div>
  );
};

export default Backup;