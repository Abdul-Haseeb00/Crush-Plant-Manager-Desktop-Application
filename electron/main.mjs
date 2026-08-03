// electron/main.mjs
import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeDatabaseSchema } from './database/initializeDatabase.js';
import { registerAllIpcHandlers } from './ipc/registerHandlers.js';
import { seedDemoData } from './database/seedDatabase.js';
import { printReceipt, generateReceiptPDF } from './services/print.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindowInstance = null;

const createMainWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    titleBarStyle: 'hidden',
    frame: false,
    show: false,
    icon: path.join(__dirname, 'assets', 'favicon.ico'),

    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const isDevelopment = !app.isPackaged;

  if (isDevelopment) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  return mainWindow;
};

app.whenReady().then(() => {
  try {
    initializeDatabaseSchema();
    // seedDemoData();   // uncomment to auto‑seed on start
  } catch (err) {
    console.error('=== DATABASE SCHEMA INITIALIZATION FAILED ===');
    console.error(err.message);
    console.error(err.stack);
  }

  // Pass the main window instance to IPC handlers
  registerAllIpcHandlers(mainWindowInstance);

  mainWindowInstance = createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindowInstance = createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// ── Window controls ──
ipcMain.on('window:minimize', () => {
  mainWindowInstance?.minimize();
});

ipcMain.on('window:maximize', () => {
  if (!mainWindowInstance) return;
  if (mainWindowInstance.isMaximized()) {
    mainWindowInstance.unmaximize();
  } else {
    mainWindowInstance.maximize();
  }
});

ipcMain.on('window:close', () => {
  mainWindowInstance?.close();
});

// ── App version ──
ipcMain.handle('application:getVersion', () => {
  return app.getVersion();
});

// ── PDF export ──
ipcMain.handle('export-to-pdf', async (event, { filename, data }) => {
  console.log('=== [MAIN] export-to-pdf handler called ===');
  console.log('[MAIN] Received filename:', filename);
  console.log('[MAIN] Data length (base64):', data?.length);

  try {
    const documentsPath = app.getPath('documents');
    const defaultPath = path.join(documentsPath, filename);
    console.log('[MAIN] Default save path:', defaultPath);

    const { filePath, canceled } = await dialog.showSaveDialog({
      title: 'Save PDF Report',
      defaultPath: defaultPath,
      filters: [
        { name: 'PDF Documents', extensions: ['pdf'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });

    console.log('[MAIN] Dialog canceled:', canceled);
    console.log('[MAIN] Dialog filePath:', filePath);

    if (canceled || !filePath) {
      console.log('[MAIN] User cancelled save dialog');
      return { cancelled: true };
    }

    console.log('[MAIN] Writing PDF buffer to disk...');
    const buffer = Buffer.from(data, 'base64');
    console.log('[MAIN] Buffer size:', buffer.length, 'bytes');

    fs.writeFileSync(filePath, buffer);
    console.log('[MAIN] PDF successfully saved to:', filePath);

    return { success: true, path: filePath };
  } catch (error) {
    console.error('[MAIN] PDF export error:', error);
    return { success: false, error: error.message };
  }
});

// Seed data IPC handler
ipcMain.handle('seed:run', async () => {
  try {
    seedDemoData();
    return { success: true };
  } catch (error) {
    console.error('[SEED] Failed to seed data:', error);
    return { success: false, error: error.message };
  }
});

// ── Thermal Printer (Smart: dev → preview, prod → silent) ──
ipcMain.handle('thermal-print', async (_event, htmlContent) => {
  try {
    const result = await printReceipt(htmlContent);
    return result;
  } catch (error) {
    console.error('[Thermal Print] Error:', error);
    return { success: false, error: error.message };
  }
});

// ── Generate receipt PDF (testing) ──
ipcMain.handle('thermal-print-pdf', async (_event, htmlContent) => {
  try {
    const result = await generateReceiptPDF(htmlContent);
    return result;
  } catch (error) {
    console.error('[Thermal PDF] Error:', error);
    return { success: false, error: error.message };
  }
});