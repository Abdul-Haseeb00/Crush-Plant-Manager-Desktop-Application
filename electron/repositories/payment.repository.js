// electron/repositories/payment.repository.js
import databaseConnection from '../database/databaseConnection.js';

export const insertPayment = (paymentData) => {
  const stmt = databaseConnection.prepare(`
    INSERT INTO payments (customer_id, sale_id, amount, payment_method, payment_date, business_date, reference_number, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    paymentData.customer_id,
    paymentData.sale_id || null,
    paymentData.amount,
    paymentData.payment_method,
    paymentData.payment_date,
    paymentData.business_date,   // business date = payment date
    paymentData.reference_number || null,
    paymentData.notes || null
  );
  return { paymentId: result.lastInsertRowid, ...paymentData };
};

export const insertPaymentWithAllocations = (paymentData, allocations) => {
  const insertPayment = databaseConnection.prepare(`
    INSERT INTO payments (customer_id, sale_id, amount, payment_method, payment_date, business_date, reference_number, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertAllocation = databaseConnection.prepare(`
    INSERT INTO payment_allocations (payment_id, sale_id, allocated_amount)
    VALUES (?, ?, ?)
  `);

  const transaction = databaseConnection.transaction((payment, allocs) => {
    const paymentResult = insertPayment.run(
      payment.customer_id,
      payment.sale_id || null,
      payment.amount,
      payment.payment_method,
      payment.payment_date,
      payment.business_date,   // business date
      payment.reference_number || null,
      payment.notes || null
    );
    const paymentId = paymentResult.lastInsertRowid;

    for (const alloc of allocs) {
      insertAllocation.run(paymentId, alloc.sale_id, alloc.allocated_amount);
    }

    return paymentId;
  });

  const paymentId = transaction(paymentData, allocations);
  return { paymentId, ...paymentData, allocations };
};

export const getTotalPaymentsBySaleId = (saleId) => {
  return databaseConnection.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE sale_id = ?
  `).get(saleId).total;
};

export const selectAllPayments = () => {
  return databaseConnection.prepare(`
    SELECT p.*, c.name as customer_name
    FROM payments p
    JOIN customers c ON p.customer_id = c.id
    ORDER BY p.business_date DESC
  `).all();
};

export const selectPaymentById = (paymentId) => {
  return databaseConnection.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
};

export const selectPaymentsByCustomerId = (customerId) => {
  try {
    const rows = databaseConnection.prepare(`
      SELECT
        p.id, p.customer_id, p.sale_id, p.amount,
        p.payment_method, p.business_date as payment_date, p.reference_number,
        p.notes, p.created_at,
        c.name as customer_name,
        COALESCE(
          (
            SELECT json_group_array(
              json_object(
                'sale_id', pa.sale_id,
                'allocated_amount', pa.allocated_amount
              )
            )
            FROM payment_allocations pa
            WHERE pa.payment_id = p.id
          ),
          '[]'
        ) as allocations_json
      FROM payments p
      JOIN customers c ON p.customer_id = c.id
      WHERE p.customer_id = ?
      ORDER BY p.business_date DESC
    `).all(customerId);

    return rows.map((row) => ({
      ...row,
      allocations: JSON.parse(row.allocations_json || '[]'),
    }));
  } catch (err) {
    console.warn('[payment.repository] json_group_array not available, returning raw payments:', err.message);

    return databaseConnection.prepare(`
      SELECT p.*, c.name as customer_name
      FROM payments p
      JOIN customers c ON p.customer_id = c.id
      WHERE p.customer_id = ?
      ORDER BY p.business_date DESC
    `).all(customerId);
  }
};

export const selectPaymentsBySaleId = (saleId) => {
  return databaseConnection.prepare(`
    SELECT
      p.id, p.customer_id, p.amount as payment_amount, p.payment_method,
      p.business_date as payment_date, p.reference_number, p.notes, p.created_at,
      pa.allocated_amount as amount_allocated_to_sale,
      c.name as customer_name
    FROM payments p
    JOIN payment_allocations pa ON pa.payment_id = p.id
    JOIN customers c ON p.customer_id = c.id
    WHERE pa.sale_id = ?
    ORDER BY p.business_date DESC
  `).all(saleId);
};

export const deletePayment = (paymentId) => {
  databaseConnection.prepare('DELETE FROM payment_allocations WHERE payment_id = ?').run(paymentId);
  databaseConnection.prepare('DELETE FROM payments WHERE id = ?').run(paymentId);
  return { success: true, paymentId };
};

export const getAllocationsByPaymentId = (paymentId) => {
  return databaseConnection.prepare(`
    SELECT * FROM payment_allocations WHERE payment_id = ?
  `).all(paymentId);
};

export const getAllocationsBySaleId = (saleId) => {
  return databaseConnection.prepare(`
    SELECT pa.*, p.business_date as payment_date, p.amount as payment_amount, p.payment_method
    FROM payment_allocations pa
    JOIN payments p ON pa.payment_id = p.id
    WHERE pa.sale_id = ?
    ORDER BY p.business_date ASC
  `).all(saleId);
};

export const getCustomerBalance = (customerId) => {
  const salesResult = databaseConnection.prepare(`
    SELECT COALESCE(SUM(total_amount), 0) as total_sales
    FROM sales
    WHERE customer_id = ?
  `).get(customerId);

  const paymentsResult = databaseConnection.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total_payments
    FROM payments
    WHERE customer_id = ?
  `).get(customerId);

  const paidAtSaleResult = databaseConnection.prepare(`
    SELECT COALESCE(SUM(amount_paid_at_sale), 0) as paid_at_sale
    FROM sales
    WHERE customer_id = ?
  `).get(customerId);

  const totalSales = salesResult?.total_sales || 0;
  const totalPayments = paymentsResult?.total_payments || 0;
  const paidAtSale = paidAtSaleResult?.paid_at_sale || 0;

  const totalPaid = paidAtSale + totalPayments;
  const balanceDue = totalSales - totalPaid;

  return {
    customerId,
    totalSales,
    totalPayments,
    paidAtSale,
    totalPaid,
    balanceDue,
  };
};

// NEW helpers for business date validation
export const getLatestPaymentDateForSale = (saleId) => {
  const result = databaseConnection.prepare(`
    SELECT MAX(business_date) as latest_date
    FROM payments
    WHERE sale_id = ?
  `).get(saleId);
  return result?.latest_date || null;
};

export const getSaleBusinessDate = (saleId) => {
  const sale = databaseConnection.prepare(`
    SELECT business_date FROM sales WHERE id = ?
  `).get(saleId);
  return sale?.business_date || null;
};

export const getEarliestUnpaidSaleBusinessDate = (customerId) => {
  const result = databaseConnection.prepare(`
    SELECT MIN(s.business_date) as earliest_date
    FROM sales s
    LEFT JOIN payment_allocations pa ON pa.sale_id = s.id
    LEFT JOIN payments p ON pa.payment_id = p.id
    WHERE s.customer_id = ?
      AND s.total_amount > COALESCE(s.amount_paid_at_sale, 0) + COALESCE(SUM(pa.allocated_amount), 0)
    GROUP BY s.id
    ORDER BY s.business_date ASC
    LIMIT 1
  `).get(customerId);
  return result?.earliest_date || null;
};