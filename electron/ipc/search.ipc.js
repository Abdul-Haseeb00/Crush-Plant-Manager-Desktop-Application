/**
 * Search IPC Handlers
 * Bridges renderer search requests to the SearchRepository in main process.
 * 
 * FIXED: Channel names now match preload: search:everything and search:recent.
 * Must be registered inside registerAllIpcHandlers() in registerHandlers.js.
 */

import { ipcMain } from 'electron';
import searchRepository from '../repositories/search.repository.js';

const SEARCH_CHANNEL = 'search:everything';
const RECENT_CHANNEL = 'search:recent';

function registerSearchIpcHandlers() {
  /**
   * Handler: search:everything
   * Searches across all entities and returns grouped results.
   */
  ipcMain.handle(SEARCH_CHANNEL, async (_event, query) => {
    try {
      const results = await searchRepository.searchEverything(query);
      return { success: true, data: results };
    } catch (error) {
      console.error(`[IPC] ${SEARCH_CHANNEL} failed:`, error);
      return { success: false, error: error.message };
    }
  });

  /**
   * Handler: search:recent
   * Returns recent records for empty-state display.
   */
  ipcMain.handle(RECENT_CHANNEL, async () => {
    try {
      const [customers, sales, invoices] = await Promise.all([
        searchRepository.getRecentCustomers(3),
        searchRepository.getRecentSales(3),
        searchRepository.getRecentInvoices(3),
      ]);
      return {
        success: true,
        data: { customers, sales, invoices },
      };
    } catch (error) {
      console.error(`[IPC] ${RECENT_CHANNEL} failed:`, error);
      return { success: false, error: error.message };
    }
  });

  console.log('[IPC] Search handlers registered');
}

export { registerSearchIpcHandlers, SEARCH_CHANNEL, RECENT_CHANNEL };