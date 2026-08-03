// electron/database/databaseConnection.js
import path from 'path';
import { app } from 'electron';
import Database from 'better-sqlite3';
import fs from 'fs';

// Use app name from package.json — if you changed it, the path changes
const APP_NAME = 'crush-plant-manager'; // Match your package.json name exactly
const USER_DATA_PATH = app.getPath('userData');
const DATABASE_FILE_PATH = path.join(USER_DATA_PATH, 'crushplant-data.db');

console.log('[DB] Connecting to:', DATABASE_FILE_PATH);

const databaseConnection = new Database(DATABASE_FILE_PATH, {
  timeout: 5000,
  verbose: process.env.NODE_ENV === 'development' ? console.log : null,
});

databaseConnection.pragma('journal_mode = WAL');
databaseConnection.pragma('busy_timeout = 5000');
databaseConnection.pragma('foreign_keys = ON');

export default databaseConnection;