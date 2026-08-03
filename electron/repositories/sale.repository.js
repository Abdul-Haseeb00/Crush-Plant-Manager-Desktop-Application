// electron/repositories/sale.repository.js
import databaseConnection from '../database/databaseConnection.js';

const SALES_COLUMNS = `
  s.id, s.customer_id, s.subtotal, s.total_trolley_rent, s.total_amount,
  s.trolley_rent, s.amount_paid_at_sale, s.sale_date, s.notes,
  s.invoice_number, s.invoice_status, s.created_at
`;

const CALCULATED_PAYMENT_FIELDS = `
  COALESCE(s.amount_paid_at_sale, 0) + COALESCE(SUM(pa.allocated_amount), 0) as total_paid,
  s.total_amount - COALESCE(s.amount_paid_at_sale, 0) - COALESCE(SUM(pa.allocated_amount), 0) as balance_due,
  CASE 
    WHEN s.total_amount - COALESCE(s.amount_paid_at_sale, 0) - COALESCE(SUM(pa.allocated_amount), 0) <= 0 THEN 'PAID'
    WHEN COALESCE(s.amount_paid_at_sale, 0) + COALESCE(SUM(pa.allocated_amount), 0) > 0 THEN 'PARTIALLY PAID'
    ELSE 'UNPAID'
  END as calculated_status
`;

export const insertSaleWithItems = (saleData, items) => {
  const insertSale = databaseConnection.prepare(`
    INSERT INTO sales (
      invoice_number, customer_id, sale_date, business_date, subtotal, total_trolley_rent,
      total_amount, trolley_rent, amount_paid_at_sale, invoice_status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertItem = databaseConnection.prepare(`
    INSERT INTO sale_items (
      sale_id, product_id, product_type, quantity, price_per_product,
      trolley_rent_per_product, product_total, trolley_rent_total, line_total
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const transaction = databaseConnection.transaction((sale, saleItems) => {
    const result = insertSale.run(
      sale.invoice_number,
      sale.customer_id,
      sale.sale_date,
      sale.business_date,
      sale.subtotal,
      sale.total_trolley_rent,
      sale.total_amount,
      sale.total_trolley_rent,   // maps to legacy trolley_rent column
      sale.amount_paid_at_sale,
      sale.invoice_status,
      sale.notes
    );

    const saleId = result.lastInsertRowid;

    for (const item of saleItems) {
      insertItem.run(
        saleId,
        item.product_id,
        item.product_type || 'trolley',    // new field
        item.quantity,
        item.price_per_product,
        item.trolley_rent_per_product,
        item.product_total,
        item.trolley_rent_total,
        item.line_total
      );
    }

    return saleId;
  });

  return transaction(saleData, items);
};

export const selectSaleItemsBySaleId = (saleId) => {
  return databaseConnection.prepare(`
    SELECT 
      si.id,
      si.sale_id,
      si.product_id,
      si.product_type,            -- new field
      si.quantity,
      si.price_per_product,
      si.trolley_rent_per_product,
      si.product_total,
      si.trolley_rent_total,
      si.line_total,
      p.name as product_name,
      p.category
    FROM sale_items si
    JOIN products p ON si.product_id = p.id
    WHERE si.sale_id = ?
    ORDER BY si.id ASC
  `).all(saleId);
};

export const selectAllSales = () => {
  return databaseConnection.prepare(`
    SELECT 
      ${SALES_COLUMNS},
      c.name as customer_name,
      c.phone as customer_phone,
      ${CALCULATED_PAYMENT_FIELDS}
    FROM sales s
    JOIN customers c ON s.customer_id = c.id
    LEFT JOIN payment_allocations pa ON pa.sale_id = s.id
    GROUP BY s.id
    ORDER BY s.created_at DESC
  `).all();
};

export const selectSalesByCustomerId = (customerId) => {
  return databaseConnection.prepare(`
    SELECT 
      ${SALES_COLUMNS},
      c.name as customer_name,
      ${CALCULATED_PAYMENT_FIELDS}
    FROM sales s
    JOIN customers c ON s.customer_id = c.id
    LEFT JOIN payment_allocations pa ON pa.sale_id = s.id
    WHERE s.customer_id = ?
    GROUP BY s.id
    ORDER BY s.sale_date DESC
  `).all(customerId);
};

export const selectSaleById = (saleId) => {
  return databaseConnection.prepare(`
    SELECT 
      ${SALES_COLUMNS},
      c.name as customer_name,
      c.phone as customer_phone,
      c.site_name as customer_site_name,
      c.address as customer_address,
      ${CALCULATED_PAYMENT_FIELDS}
    FROM sales s
    JOIN customers c ON s.customer_id = c.id
    LEFT JOIN payment_allocations pa ON pa.sale_id = s.id
    WHERE s.id = ?
    GROUP BY s.id
  `).get(saleId);
};

export const selectSaleByInvoiceNumber = (invoiceNumber) => {
  return databaseConnection.prepare(`
    SELECT 
      ${SALES_COLUMNS},
      c.name as customer_name,
      c.phone as customer_phone,
      c.site_name as customer_site_name,
      c.address as customer_address,
      ${CALCULATED_PAYMENT_FIELDS}
    FROM sales s
    JOIN customers c ON s.customer_id = c.id
    LEFT JOIN payment_allocations pa ON pa.sale_id = s.id
    WHERE s.invoice_number = ?
    GROUP BY s.id
  `).get(invoiceNumber);
};

export const searchSales = (searchTerm) => {
  return databaseConnection.prepare(`
    SELECT 
      ${SALES_COLUMNS},
      c.name as customer_name,
      ${CALCULATED_PAYMENT_FIELDS}
    FROM sales s
    JOIN customers c ON s.customer_id = c.id
    LEFT JOIN payment_allocations pa ON pa.sale_id = s.id
    WHERE c.name LIKE ? OR s.invoice_number LIKE ?
    GROUP BY s.id
    ORDER BY s.sale_date DESC
  `).all(`%${searchTerm}%`, `%${searchTerm}%`);
};

export const selectUnpaidSalesByCustomerId = (customerId) => {
  return databaseConnection.prepare(`
    SELECT 
      ${SALES_COLUMNS},
      c.name as customer_name,
      COALESCE(s.amount_paid_at_sale, 0) + COALESCE(SUM(pa.allocated_amount), 0) as total_paid,
      s.total_amount - COALESCE(s.amount_paid_at_sale, 0) - COALESCE(SUM(pa.allocated_amount), 0) as balance_due
    FROM sales s
    JOIN customers c ON s.customer_id = c.id
    LEFT JOIN payment_allocations pa ON pa.sale_id = s.id
    WHERE s.customer_id = ?
    GROUP BY s.id
    HAVING balance_due > 0
    ORDER BY s.sale_date ASC, s.id ASC
  `).all(customerId);
};

export const getSalePaymentSummary = (saleId) => {
  return databaseConnection.prepare(`
    SELECT 
      s.total_amount,
      s.amount_paid_at_sale,
      s.invoice_status,
      COALESCE(SUM(pa.allocated_amount), 0) as payments_total
    FROM sales s
    LEFT JOIN payment_allocations pa ON pa.sale_id = s.id
    WHERE s.id = ?
    GROUP BY s.id
  `).get(saleId);
};

export const updateSale = (saleId, saleData) => {
  const updateStatement = databaseConnection.prepare(`
    UPDATE sales 
    SET customer_id = ?, total_amount = ?, amount_paid_at_sale = ?,
        sale_date = ?, notes = ?, invoice_status = ?
    WHERE id = ?
  `);
  updateStatement.run(
    saleData.customer_id,
    saleData.total_amount,
    saleData.amount_paid_at_sale || 0,
    saleData.sale_date,
    saleData.notes || null,
    saleData.invoice_status || 'UNPAID',
    saleId
  );
  return { saleId, ...saleData };
};

export const deleteSale = (saleId) => {
  databaseConnection.prepare('DELETE FROM sales WHERE id = ?').run(saleId);
  return { success: true, saleId };
};

export const updateSaleInvoiceStatus = (saleId, invoiceStatus) => {
  databaseConnection.prepare(`
    UPDATE sales SET invoice_status = ? WHERE id = ?
  `).run(invoiceStatus, saleId);
  return { saleId, invoiceStatus };
};