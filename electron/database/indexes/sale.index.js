import databaseConnection from '../databaseConnection.js';

export function createSaleIndexes() {
  databaseConnection.exec(`
    CREATE INDEX IF NOT EXISTS idx_sales_invoice_number ON sales(invoice_number);
    CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON sales(customer_id);
    CREATE INDEX IF NOT EXISTS idx_sales_sale_date ON sales(sale_date);
    CREATE INDEX IF NOT EXISTS idx_sales_customer_invoice ON sales(customer_id, invoice_number);
  `);
}