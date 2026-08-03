import fs from 'fs';
import path from 'path';
import databaseConnection from '../database/databaseConnection.js';

class BackupRepository {
  getDatabasePath() {
    const dbPath = databaseConnection.name;
    if (!dbPath || dbPath === ':memory:') {
      throw new Error('Database is not file-based.');
    }
    return dbPath;
  }

  /** Force checkpoint and backup safely */
  createBackup(destinationPath) {
    const dbPath = this.getDatabasePath();

    // 1. Force WAL to be merged into the main database file
    databaseConnection.pragma('wal_checkpoint(TRUNCATE)');

    const destDir = path.dirname(destinationPath);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    // 2. Copy only the main database file (WAL & SHM are empty after TRUNCATE)
    fs.copyFileSync(dbPath, destinationPath);
    return destinationPath;
  }

  restoreBackup(sourcePath) {
    const dbPath = this.getDatabasePath();
    if (!fs.existsSync(sourcePath)) {
      throw new Error('Backup file not found.');
    }

    // 1. Close the current database connection
    databaseConnection.close();

    // 2. Remove any leftover WAL and SHM files
    const walPath = dbPath + '-wal';
    const shmPath = dbPath + '-shm';
    try { if (fs.existsSync(walPath)) fs.unlinkSync(walPath); } catch (_) {}
    try { if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath); } catch (_) {}

    // 3. Now copy the backup file in place
    fs.copyFileSync(sourcePath, dbPath);

    return { relaunched: true };
  }
}

export default new BackupRepository();