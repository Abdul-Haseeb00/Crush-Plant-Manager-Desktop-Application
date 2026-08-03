// electron/ipc/backup.ipc.js
import { ipcMain, dialog, app } from 'electron';
import fs from 'fs';
import backupRepository from '../repositories/backup.repository.js';

export function registerBackupIpcHandlers(mainWindow) {
  // Create backup (unchanged)
  ipcMain.handle('backup:create', async () => {
    try {
      const now = new Date().toISOString().replace('T', '_').replace(/:/g, '-').split('.')[0];
      const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
        title: 'Create Database Backup',
        defaultPath: `CrushPlant_Backup_${now}.db`,
        filters: [{ name: 'SQLite Database', extensions: ['db'] }],
      });
      if (canceled || !filePath) return { success: false, cancelled: true };
      backupRepository.createBackup(filePath);
      return { success: true, message: 'Database backed up successfully.', path: filePath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Restore via native dialog (kept for manual use)
  ipcMain.handle('backup:restore', async () => {
    try {
      const { filePaths, canceled } = await dialog.showOpenDialog(mainWindow, {
        title: 'Restore Database Backup',
        filters: [{ name: 'SQLite Database', extensions: ['db'] }],
        properties: ['openFile'],
      });
      if (canceled || !filePaths?.length) return { success: false, cancelled: true };
      const source = filePaths[0];
      validateAndRestore(source);
      return { success: true, message: 'Database restored. Restarting...' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Native file picker for restore card
  ipcMain.handle('backup:chooseRestoreFile', async () => {
    try {
      const { filePaths, canceled } = await dialog.showOpenDialog(mainWindow, {
        title: 'Select Backup File',
        filters: [{ name: 'SQLite Database', extensions: ['db'] }],
        properties: ['openFile'],
      });
      if (canceled || !filePaths?.length) return { success: false, cancelled: true };
      return { success: true, filePath: filePaths[0] };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Restore from explicit path (no restart – caller will trigger restart)
  ipcMain.handle('backup:restoreFromPath', async (_event, filePath) => {
    try {
      if (!filePath) throw new Error('No file path provided.');
      validateAndRestore(filePath);
      return { success: true, message: 'Database restored successfully.' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Restart app – first attempts app.relaunch(), falls back to app.quit()
  ipcMain.handle('backup:restartApp', () => {
    try {
      // In packaged apps, relaunch works; in development it may not.
      app.relaunch();
      app.quit();  // quit immediately after relaunch (if relaunch not supported, just quit)
    } catch (e) {
      // If relaunch is not available, at least quit so user can restart manually
      app.quit();
    }
    return { success: true };
  });

  // Get database path
  ipcMain.handle('backup:getDatabasePath', () => {
    try {
      return { success: true, path: backupRepository.getDatabasePath() };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
}

function validateAndRestore(source) {
  // 1. Validate source
  if (!fs.existsSync(source)) {
    throw new Error('Backup file not found.');
  }
  const fd = fs.openSync(source, 'r');
  const header = Buffer.alloc(16);
  fs.readSync(fd, header, 0, 16, 0);
  fs.closeSync(fd);
  if (!header.toString('utf8', 0, 16).includes('SQLite format 3')) {
    throw new Error('Invalid database file.');
  }

  // 2. Get current database path
  const dbPath = backupRepository.getDatabasePath();

  // 3. Verify the backup is not the same as current (optional safety)
  if (source === dbPath) {
    throw new Error('Backup file is the same as the current database.');
  }

  // 4. Close current database and replace
  backupRepository.restoreBackup(source);

  // 5. Verify the new file size matches backup size (quick integrity check)
  const backupSize = fs.statSync(source).size;
  const newSize = fs.statSync(dbPath).size;
  if (backupSize !== newSize) {
    throw new Error('Restore failed: file sizes do not match after copy.');
  }
}