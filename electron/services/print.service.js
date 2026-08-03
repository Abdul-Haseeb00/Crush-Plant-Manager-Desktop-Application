// electron/services/print.service.js
import { BrowserWindow, app } from 'electron';
import fs from 'fs';
import path from 'path';
import PRINT_CONFIG from '../config/print.config.js';

/**
 * Silent printing – hidden window, direct to printer.
 */
export async function printReceiptSilent(html, printerName = '') {
  return new Promise((resolve, reject) => {
    const win = new BrowserWindow({
      width: 300,
      height: 400,
      show: false,
      webPreferences: { nodeIntegration: false, contextIsolation: true },
    });

    win.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(html)}`);

    win.webContents.on('did-finish-load', async () => {
      try {
        await win.webContents.print({
          silent: true,
          printBackground: false,
          deviceName: printerName || '',
        });
        resolve({ success: true });
      } catch (err) {
        reject(err);
      } finally {
        win.close();
      }
    });

    win.webContents.on('did-fail-load', (_event, _code, desc) => {
      reject(new Error(`Failed to load receipt: ${desc}`));
      win.close();
    });
  });
}

/**
 * Preview printing – hidden window, shows native print dialog.
 */
export async function printReceiptPreview(html) {
  return new Promise((resolve, reject) => {
    const win = new BrowserWindow({
      width: 300,
      height: 400,
      show: false,
      webPreferences: { nodeIntegration: false, contextIsolation: true },
    });

    win.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(html)}`);

    win.webContents.on('did-finish-load', async () => {
      try {
        // `silent: false` shows the OS print dialog
        await win.webContents.print({
          silent: false,
          printBackground: false,
        });
        resolve({ success: true });
      } catch (err) {
        reject(err);
      } finally {
        win.close();
      }
    });

    win.webContents.on('did-fail-load', (_event, _code, desc) => {
      reject(new Error(`Failed to load receipt: ${desc}`));
      win.close();
    });
  });
}

/**
 * Generate a PDF from the receipt HTML and save it to disk.
 */
export async function generateReceiptPDF(html) {
  return new Promise((resolve, reject) => {
    // Use a slightly wider window to avoid rendering quirks
    const win = new BrowserWindow({
      width: 400,
      height: 600,
      show: false,
      webPreferences: { nodeIntegration: false, contextIsolation: true },
    });

    win.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(html)}`);

    win.webContents.on('did-finish-load', async () => {
      try {
        const pdfBuffer = await win.webContents.printToPDF({
          // Use a standard page size – the receipt CSS will keep it narrow
          pageSize: 'A4',
          marginsType: 0,          // no default margins
          printBackground: false,
          landscape: false,
        });

        // Save to Documents/Receipt Tests folder
        const documentsPath = app.getPath('documents');
        const receiptFolder = path.join(documentsPath, 'Receipt Tests');
        if (!fs.existsSync(receiptFolder)) {
          fs.mkdirSync(receiptFolder, { recursive: true });
        }

        const now = new Date();
        const dateStr = now.toISOString().replace(/T/, '-').replace(/:/g, '-').split('.')[0];
        const filename = `Receipt-${dateStr}.pdf`;
        const filePath = path.join(receiptFolder, filename);

        fs.writeFileSync(filePath, pdfBuffer);
        console.log('[Print] PDF saved to:', filePath);
        resolve({ success: true, path: filePath });
      } catch (err) {
        console.error('[Print] PDF generation failed:', err);
        reject(new Error(`Failed to generate PDF: ${err.message}`));
      } finally {
        win.close();
      }
    });

    win.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
      reject(new Error(`Failed to load receipt: ${errorDescription}`));
      win.close();
    });
  });
}

/**
 * Main entry point – automatically chooses the right mode based on config.
 */
export async function printReceipt(html) {
  if (PRINT_CONFIG.environment === 'development' && !PRINT_CONFIG.silentPrinting) {
    console.log('[Print] Development mode – showing print dialog');
    return printReceiptPreview(html);
  }
  // Production or silent forced
  console.log('[Print] Production mode – silent printing');
  return printReceiptSilent(html, PRINT_CONFIG.printerName);
}