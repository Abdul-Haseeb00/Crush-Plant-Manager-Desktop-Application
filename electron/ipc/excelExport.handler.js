// electron/ipc/excelExport.handler.js
import { ipcMain, dialog } from 'electron';
import * as ExcelExporter from '../utils/excelExporter.js';

export const registerExcelExportHandler = () => {
  ipcMain.handle('exportToExcel', async (event, reportData) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
      title: 'Export Report',
      defaultPath: `CrushPlant_Report_${reportData.period}_${new Date().toISOString().split('T')[0]}.xlsx`,
      filters: [
        { name: 'Excel Files', extensions: ['xlsx'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });

    if (canceled || !filePath) {
      throw new Error('Export cancelled by user');
    }

    return ExcelExporter.exportReport(reportData, filePath);
  });
};