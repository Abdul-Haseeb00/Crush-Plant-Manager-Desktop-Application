// electron/repositories/product.repository.js
import databaseConnection from '../database/databaseConnection.js';

// Insert a new product into the database
export const insertProduct = (productData) => {
  const insertStatement = databaseConnection.prepare(`
    INSERT INTO products (name, category, price_per_trolley, price_per_dumper)
    VALUES (?, ?, ?, ?)
  `);

  const insertResult = insertStatement.run(
    productData.name,
    productData.category,
    productData.price_per_trolley,
    productData.price_per_dumper    // new field name
  );

  return { productId: insertResult.lastInsertRowid, ...productData };
};

// Select all products ordered by category and name
export const selectAllProducts = () => {
  const selectStatement = databaseConnection.prepare(`
    SELECT id, name, category, price_per_trolley, price_per_dumper, created_at, updated_at
    FROM products ORDER BY category, name
  `);

  return selectStatement.all();
};

// Select a single product by its unique identifier
export const selectProductById = (productId) => {
  const selectStatement = databaseConnection.prepare(`
    SELECT id, name, category, price_per_trolley, price_per_dumper, created_at, updated_at
    FROM products WHERE id = ?
  `);

  return selectStatement.get(productId);
};

// Update an existing product record
export const updateProduct = (productId, productData) => {
  const updateStatement = databaseConnection.prepare(`
    UPDATE products 
    SET name = ?, category = ?, price_per_trolley = ?, price_per_dumper = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);

  updateStatement.run(
    productData.name,
    productData.category,
    productData.price_per_trolley,
    productData.price_per_dumper,   // new field name
    productId
  );

  return { productId, ...productData };
};

// Delete a product and its price history from the database
export const deleteProduct = (productId) => {
  const deleteHistoryStatement = databaseConnection.prepare(`
    DELETE FROM price_history WHERE product_id = ?
  `);
  deleteHistoryStatement.run(productId);

  const deleteProductStatement = databaseConnection.prepare(`
    DELETE FROM products WHERE id = ?
  `);
  deleteProductStatement.run(productId);

  return { success: true, productId };
};

// Insert a price change record into the price history audit trail
export const insertPriceHistory = (priceHistoryData) => {
  const insertStatement = databaseConnection.prepare(`
    INSERT INTO price_history (
      product_id, old_price_per_trolley, new_price_per_trolley,
      old_price_per_dumper, new_price_per_dumper, reason
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertStatement.run(
    priceHistoryData.productId,
    priceHistoryData.oldPricePerTrolley,
    priceHistoryData.newPricePerTrolley,
    priceHistoryData.oldPricePerDumper,      // changed
    priceHistoryData.newPricePerDumper,      // changed
    priceHistoryData.changeReason
  );

  return { success: true };
};

// Select price history for a specific product
export const selectPriceHistoryByProductId = (productId) => {
  const selectStatement = databaseConnection.prepare(`
    SELECT * FROM price_history 
    WHERE product_id = ?
    ORDER BY changed_at DESC
  `);

  return selectStatement.all(productId);
};