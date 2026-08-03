import databaseConnection from '../database/databaseConnection.js';

// Insert a new customer record
export const insertCustomer = (customerData) => {
  const insertStatement = databaseConnection.prepare(`
    INSERT INTO customers (name, phone, site_name, address)
    VALUES (?, ?, ?, ?)
  `);

  const insertResult = insertStatement.run(
    customerData.name,
    customerData.phone,
    customerData.site_name || null,
    customerData.address || null
  );

  return { customerId: insertResult.lastInsertRowid, ...customerData };
};

// Select all customers
export const selectAllCustomers = () => {
  const selectStatement = databaseConnection.prepare(`
    SELECT * FROM customers ORDER BY name ASC
  `);

  return selectStatement.all();
};

// Select a single customer by ID
export const selectCustomerById = (customerId) => {
  const selectStatement = databaseConnection.prepare(`
    SELECT * FROM customers WHERE id = ?
  `);

  return selectStatement.get(customerId);
};

// Update a customer record
export const updateCustomer = (customerId, customerData) => {
  const updateStatement = databaseConnection.prepare(`
    UPDATE customers 
    SET name = ?, phone = ?, site_name = ?, address = ?
    WHERE id = ?
  `);

  updateStatement.run(
    customerData.name,
    customerData.phone,
    customerData.site_name || null,
    customerData.address || null,
    customerId
  );

  return { customerId, ...customerData };
};

// Delete a customer record
export const deleteCustomer = (customerId) => {
  const deleteStatement = databaseConnection.prepare(`
    DELETE FROM customers WHERE id = ?
  `);

  deleteStatement.run(customerId);
  return { success: true, customerId };
};

// Search customers by name or phone
export const searchCustomers = (searchTerm) => {
  const selectStatement = databaseConnection.prepare(`
    SELECT * FROM customers 
    WHERE name LIKE ? OR phone LIKE ?
    ORDER BY name ASC
  `);

  return selectStatement.all(`%${searchTerm}%`, `%${searchTerm}%`);
};

// ═══════════════════════════════════════════════════════════════════
// FIXED: Use correlated subqueries instead of LEFT JOIN + GROUP BY
// This prevents JOIN multiplication (Cartesian product) when a
// customer has multiple sales AND multiple payments.
// ═══════════════════════════════════════════════════════════════════
export const selectCustomersWithTransactionTotals = () => {
  const selectStatement = databaseConnection.prepare(`
    SELECT 
      c.*,
      COALESCE((SELECT SUM(total_amount) FROM sales WHERE customer_id = c.id), 0) as total_purchases,
      COALESCE((SELECT SUM(amount_paid_at_sale) FROM sales WHERE customer_id = c.id), 0) as paid_at_sale,
      COALESCE((SELECT SUM(amount) FROM payments WHERE customer_id = c.id), 0) as total_payments
    FROM customers c
    ORDER BY c.name ASC
  `);

  return selectStatement.all();
};

// Single customer version with transaction totals
export const selectCustomerTransactionTotalsById = (customerId) => {
  const selectStatement = databaseConnection.prepare(`
    SELECT 
      c.*,
      COALESCE((SELECT SUM(total_amount) FROM sales WHERE customer_id = c.id), 0) as total_purchases,
      COALESCE((SELECT SUM(amount_paid_at_sale) FROM sales WHERE customer_id = c.id), 0) as paid_at_sale,
      COALESCE((SELECT SUM(amount) FROM payments WHERE customer_id = c.id), 0) as total_payments
    FROM customers c
    WHERE c.id = ?
  `);

  return selectStatement.get(customerId);
};