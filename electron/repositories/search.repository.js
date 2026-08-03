/**
 * Search Repository
 * Centralized search across all entities using efficient SQLite LIKE queries.
 * Returns grouped results with only required columns.
 * 
 * FIXED: All column names now match the actual database schema.
 */

import databaseConnection from '../database/databaseConnection.js';

class SearchRepository {
  constructor() {
    this.db = databaseConnection;
  }

  /**
   * Search across all entities.
   * @param {string} query - The search query
   * @returns {Promise<{customers: [], sales: [], payments: [], invoices: [], products: []}>}
   */
  async searchEverything(query) {
    const q = query?.trim() || '';
    const searchTerm = `%${q.toLowerCase()}%`;

    const results = await Promise.all([
      this.searchCustomers(searchTerm, q),
      this.searchSales(searchTerm),
      this.searchPayments(searchTerm),
      this.searchInvoices(searchTerm),
      this.searchProducts(searchTerm),
    ]);

    return {
      customers: results[0],
      sales: results[1],
      payments: results[2],
      invoices: results[3],
      products: results[4],
    };
  }

  /**
   * Search customers by name, phone, or address.
   * FIXED: c.id (was c.customer_id). c.id is the PK in customers table.
   */
  async searchCustomers(searchTerm, rawQuery) {
    try {
      const exactTerm = `%${rawQuery.toLowerCase()}%`;
      const stmt = this.db.prepare(`
        SELECT 
          c.id,
          c.name,
          c.phone,
          c.address,
          COALESCE((
            SELECT SUM(total_amount) FROM sales WHERE customer_id = c.id
          ), 0) - COALESCE((
            SELECT SUM(amount) FROM payments WHERE customer_id = c.id
          ), 0) AS outstanding_balance
        FROM customers c
        WHERE LOWER(c.name) LIKE ? 
           OR LOWER(c.phone) LIKE ? 
           OR LOWER(COALESCE(c.address, '')) LIKE ?
        ORDER BY 
          CASE WHEN LOWER(c.name) LIKE ? THEN 0 ELSE 1 END,
          c.name ASC
        LIMIT 5
      `);

      const rows = stmt.all(searchTerm, searchTerm, searchTerm, exactTerm);
      return rows;
    } catch (err) {
      console.error('[SearchRepository] Error searching customers:', err);
      return [];
    }
  }

  /**
   * Search sales by invoice number, customer name, or notes.
   * FIXED: s.id (was s.sale_id). c.id (was c.customer_id). invoice_status aliased as payment_status.
   */
  async searchSales(searchTerm) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          s.id,
          s.invoice_number,
          s.sale_date,
          s.total_amount,
          s.amount_paid_at_sale,
          s.invoice_status AS payment_status,
          c.name AS customer_name
        FROM sales s
        JOIN customers c ON s.customer_id = c.id
        WHERE LOWER(s.invoice_number) LIKE ? 
           OR LOWER(c.name) LIKE ? 
           OR LOWER(COALESCE(s.notes, '')) LIKE ?
        ORDER BY s.sale_date DESC
        LIMIT 5
      `);

      const rows = stmt.all(searchTerm, searchTerm, searchTerm);
      return rows;
    } catch (err) {
      console.error('[SearchRepository] Error searching sales:', err);
      return [];
    }
  }

  /**
   * Search payments by method, customer name, or amount.
   * FIXED: p.id (was p.payment_id). c.id (was c.customer_id).
   */
  async searchPayments(searchTerm) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          p.id,
          p.amount,
          p.payment_method,
          p.payment_date,
          p.reference_number,
          c.name AS customer_name
        FROM payments p
        JOIN customers c ON p.customer_id = c.id
        WHERE LOWER(p.payment_method) LIKE ? 
           OR LOWER(c.name) LIKE ? 
           OR CAST(p.amount AS TEXT) LIKE ?
           OR LOWER(COALESCE(p.reference_number, '')) LIKE ?
        ORDER BY p.payment_date DESC
        LIMIT 5
      `);

      const rows = stmt.all(searchTerm, searchTerm, searchTerm, searchTerm);
      return rows;
    } catch (err) {
      console.error('[SearchRepository] Error searching payments:', err);
      return [];
    }
  }

  /**
   * Search invoices by invoice number or customer name.
   * FIXED: s.id (was s.sale_id). c.id (was c.customer_id). invoice_status aliased as payment_status.
   */
  async searchInvoices(searchTerm) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          s.id,
          s.invoice_number,
          s.sale_date,
          s.total_amount,
          s.amount_paid_at_sale,
          s.invoice_status AS payment_status,
          c.name AS customer_name
        FROM sales s
        JOIN customers c ON s.customer_id = c.id
        WHERE LOWER(s.invoice_number) LIKE ? 
           OR LOWER(c.name) LIKE ?
        ORDER BY s.sale_date DESC
        LIMIT 5
      `);

      const rows = stmt.all(searchTerm, searchTerm);
      return rows;
    } catch (err) {
      console.error('[SearchRepository] Error searching invoices:', err);
      return [];
    }
  }

  /**
   * Search products by name or category.
   * FIXED: p.id (was p.product_id). price_per_trolley aliased as current_price.
   * REMOVED broken total_sold subquery (sales table has no product_id column).
   */
  async searchProducts(searchTerm) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          p.id,
          p.name,
          p.category,
          p.price_per_trolley AS current_price
        FROM products p
        WHERE LOWER(p.name) LIKE ? 
           OR LOWER(p.category) LIKE ?
        ORDER BY p.name ASC
        LIMIT 5
      `);

      const rows = stmt.all(searchTerm, searchTerm);
      return rows;
    } catch (err) {
      console.error('[SearchRepository] Error searching products:', err);
      return [];
    }
  }

  // ───────────────────────────────────────────────
  // Recent Records (for empty state)
  // ───────────────────────────────────────────────

  async getRecentCustomers(limit = 3) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          id,
          name,
          phone,
          address,
          created_at
        FROM customers
        ORDER BY created_at DESC
        LIMIT ?
      `);
      return stmt.all(limit);
    } catch (err) {
      console.error('[SearchRepository] Error fetching recent customers:', err);
      return [];
    }
  }

  async getRecentSales(limit = 3) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          s.id,
          s.invoice_number,
          s.sale_date,
          s.total_amount,
          s.invoice_status AS payment_status,
          c.name AS customer_name
        FROM sales s
        JOIN customers c ON s.customer_id = c.id
        ORDER BY s.sale_date DESC
        LIMIT ?
      `);
      return stmt.all(limit);
    } catch (err) {
      console.error('[SearchRepository] Error fetching recent sales:', err);
      return [];
    }
  }

  async getRecentInvoices(limit = 3) {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          s.id,
          s.invoice_number,
          s.sale_date,
          s.total_amount,
          s.invoice_status AS payment_status,
          c.name AS customer_name
        FROM sales s
        JOIN customers c ON s.customer_id = c.id
        WHERE s.invoice_number IS NOT NULL
        ORDER BY s.sale_date DESC
        LIMIT ?
      `);
      return stmt.all(limit);
    } catch (err) {
      console.error('[SearchRepository] Error fetching recent invoices:', err);
      return [];
    }
  }
}

export default new SearchRepository();