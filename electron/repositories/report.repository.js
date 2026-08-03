// electron/repositories/report.repository.js
import databaseConnection from '../database/databaseConnection.js';

// ═══════════════════════════════════════════════════════════════════
// DATE RANGE HELPERS – now accepts options for custom periods
// ═══════════════════════════════════════════════════════════════════
const getDateRange = (options) => {
  const now = new Date();
  const today = now.toISOString().split('T')[0];

  // Destructure with defaults
  const { period = 'daily', year, month, startDate, endDate } = options || {};

  switch (period) {
    case 'daily':
      return { startDate: today, endDate: today };

    case 'weekly': {
      const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
      const daysSinceMonday = (dayOfWeek + 6) % 7;
      const monday = new Date(now);
      monday.setDate(now.getDate() - daysSinceMonday);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      return {
        startDate: monday.toISOString().split('T')[0],
        endDate: sunday.toISOString().split('T')[0],
      };
    }

    case 'monthly': {
      const yearVal = now.getFullYear();
      const monthVal = now.getMonth();
      const start = `${yearVal}-${String(monthVal + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(yearVal, monthVal + 1, 0).getDate();
      const end = `${yearVal}-${String(monthVal + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      return { startDate: start, endDate: end };
    }

    case 'yearly': {
      const yearVal = now.getFullYear();
      return { startDate: `${yearVal}-01-01`, endDate: `${yearVal}-12-31` };
    }

    case 'customMonth': {
      const y = year || now.getFullYear();
      const m = month != null ? month : now.getMonth(); // 0-indexed
      const start = `${y}-${String(m + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(y, m + 1, 0).getDate();
      const end = `${y}-${String(m + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      return { startDate: start, endDate: end };
    }

    case 'customRange': {
      return {
        startDate: startDate || today,
        endDate: endDate || today,
      };
    }

    default:
      return { startDate: today, endDate: today };
  }
};

// ═══════════════════════════════════════════════════════════════════
// DASHBOARD SUMMARY – unchanged except date range call
// ═══════════════════════════════════════════════════════════════════
export const getDashboardSummary = (options) => {
  const { startDate, endDate } = getDateRange(options);

  const salesResult = databaseConnection.prepare(`
    WITH sale_items_agg AS (
      SELECT sale_id, COALESCE(SUM(quantity), 0) as total_quantity
      FROM sale_items
      GROUP BY sale_id
    )
    SELECT 
      COALESCE(SUM(s.total_amount), 0) as total_sales,
      COALESCE(SUM(s.amount_paid_at_sale), 0) as total_paid_at_sale,
      COALESCE(SUM(COALESCE(si.total_quantity, 0)), 0) as total_trolleys,
      COUNT(*) as invoice_count
    FROM sales s
    LEFT JOIN sale_items_agg si ON si.sale_id = s.id
    WHERE s.business_date >= ? AND s.business_date <= ?
  `).get(startDate, endDate);

  const paymentsResult = databaseConnection.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total_payments,
           COUNT(*) as payment_count
    FROM payments
    WHERE business_date >= ? AND business_date <= ?
  `).get(startDate, endDate);

  const expensesResult = databaseConnection.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total_expenses,
           COUNT(*) as expense_count
    FROM expenses
    WHERE business_date >= ? AND business_date <= ?
  `).get(startDate, endDate);

  const customersResult = databaseConnection.prepare(`
    SELECT COUNT(DISTINCT customer_id) as active_customers
    FROM sales
    WHERE business_date >= ? AND business_date <= ?
  `).get(startDate, endDate);

  const outstandingResult = databaseConnection.prepare(`
    WITH sale_payments AS (
      SELECT sale_id, COALESCE(SUM(allocated_amount), 0) as allocated_total
      FROM payment_allocations
      GROUP BY sale_id
    )
    SELECT COALESCE(SUM(s.total_amount), 0) 
         - COALESCE(SUM(s.amount_paid_at_sale), 0) 
         - COALESCE(SUM(sp.allocated_total), 0) as outstanding
    FROM sales s
    LEFT JOIN sale_payments sp ON sp.sale_id = s.id
  `).get();

  const avgSaleResult = databaseConnection.prepare(`
    SELECT COALESCE(AVG(total_amount), 0) as avg_sale_value
    FROM sales
    WHERE business_date >= ? AND business_date <= ?
  `).get(startDate, endDate);

  const totalPayments = (salesResult.total_paid_at_sale || 0) + (paymentsResult.total_payments || 0);

  return {
    period: options.period,
    dateRange: { startDate, endDate },
    totalSales: salesResult.total_sales || 0,
    totalPayments,
    totalExpenses: expensesResult.total_expenses || 0,
    outstandingBalance: outstandingResult.outstanding || 0,
    totalTrolleys: salesResult.total_trolleys || 0,
    invoiceCount: salesResult.invoice_count || 0,
    paymentCount: paymentsResult.payment_count || 0,
    expenseCount: expensesResult.expense_count || 0,
    activeCustomers: customersResult.active_customers || 0,
    averageSaleValue: avgSaleResult.avg_sale_value || 0,
  };
};

// ═══════════════════════════════════════════════════════════════════
// SALES REPORT – uses business_date and options
// ═══════════════════════════════════════════════════════════════════
export const getSalesReport = (options) => {
  const { startDate, endDate } = getDateRange(options);

  return databaseConnection.prepare(`
    WITH sale_payments AS (
      SELECT sale_id, COALESCE(SUM(allocated_amount), 0) as allocated_total
      FROM payment_allocations
      GROUP BY sale_id
    ),
    sale_items_agg AS (
      SELECT
        si.sale_id,
        COALESCE(SUM(si.quantity), 0) as total_quantity,
        GROUP_CONCAT(p.name, ', ') as product_names,
        (SELECT si2.price_per_product
         FROM sale_items si2
         JOIN products p2 ON p2.id = si2.product_id
         WHERE si2.sale_id = si.sale_id
         ORDER BY si2.id
         LIMIT 1) as first_product_price
      FROM sale_items si
      JOIN products p ON p.id = si.product_id
      GROUP BY si.sale_id
    )
    SELECT
      s.id,
      s.invoice_number,
      s.business_date as sale_date,
      s.business_date as invoice_date,
      s.customer_id,
      c.name as customer_name,
      c.phone as customer_phone,
      s.total_amount,
      s.amount_paid_at_sale,
      COALESCE(si.first_product_price, 0) as price_per_trolley,
      s.invoice_status,
      s.notes,
      COALESCE(s.amount_paid_at_sale, 0) + COALESCE(sp.allocated_total, 0) as total_paid,
      s.total_amount - COALESCE(s.amount_paid_at_sale, 0) - COALESCE(sp.allocated_total, 0) as balance_due,
      CASE
        WHEN s.total_amount - COALESCE(s.amount_paid_at_sale, 0) - COALESCE(sp.allocated_total, 0) <= 0 THEN 'PAID'
        WHEN COALESCE(s.amount_paid_at_sale, 0) + COALESCE(sp.allocated_total, 0) > 0 THEN 'PARTIALLY PAID'
        ELSE 'UNPAID'
      END as calculated_status,
      COALESCE(si.total_quantity, 0) as trolley_quantity,
      COALESCE(si.product_names, 'General') as product_type
    FROM sales s
    JOIN customers c ON s.customer_id = c.id
    LEFT JOIN sale_payments sp ON sp.sale_id = s.id
    LEFT JOIN sale_items_agg si ON si.sale_id = s.id
    WHERE s.business_date >= ? AND s.business_date <= ?
    ORDER BY s.business_date DESC, s.id DESC
  `).all(startDate, endDate);
};

// ═══════════════════════════════════════════════════════════════════
// OUTSTANDING REPORT – unchanged
// ═══════════════════════════════════════════════════════════════════
export const getOutstandingReport = () => {
  return databaseConnection.prepare(`
    WITH sale_payments AS (
      SELECT sale_id, COALESCE(SUM(allocated_amount), 0) as allocated_total
      FROM payment_allocations
      GROUP BY sale_id
    )
    SELECT 
      c.id as customer_id,
      c.name as customer_name,
      c.phone as customer_phone,
      c.site_name,
      c.address,
      COALESCE(sales_data.total_sales, 0) as total_sales,
      COALESCE(sales_data.paid_at_sale, 0) as paid_at_sale,
      COALESCE(sales_data.allocated_payments, 0) as allocated_payments,
      COALESCE(sales_data.total_sales, 0) 
        - COALESCE(sales_data.paid_at_sale, 0) 
        - COALESCE(sales_data.allocated_payments, 0) as outstanding_balance,
      COALESCE(sales_data.total_invoices, 0) as total_invoices,
      COALESCE(sales_data.unpaid_invoices, 0) as unpaid_invoices
    FROM customers c
    LEFT JOIN (
      SELECT 
        s.customer_id,
        COALESCE(SUM(s.total_amount), 0) as total_sales,
        COALESCE(SUM(s.amount_paid_at_sale), 0) as paid_at_sale,
        COALESCE(SUM(sp.allocated_total), 0) as allocated_payments,
        COUNT(*) as total_invoices,
        COUNT(CASE 
          WHEN s.total_amount - COALESCE(s.amount_paid_at_sale, 0) - COALESCE(sp.allocated_total, 0) > 0 
          THEN 1 
        END) as unpaid_invoices
      FROM sales s
      LEFT JOIN sale_payments sp ON sp.sale_id = s.id
      GROUP BY s.customer_id
    ) sales_data ON sales_data.customer_id = c.id
    WHERE (COALESCE(sales_data.total_sales, 0) - COALESCE(sales_data.paid_at_sale, 0) - COALESCE(sales_data.allocated_payments, 0)) > 0
    ORDER BY outstanding_balance DESC
  `).all();
};

// ═══════════════════════════════════════════════════════════════════
// PAYMENTS REPORT – uses business_date and options
// ═══════════════════════════════════════════════════════════════════
export const getPaymentsReport = (options) => {
  const { startDate, endDate } = getDateRange(options);

  return databaseConnection.prepare(`
    SELECT 
      p.id,
      p.amount,
      p.payment_method,
      p.business_date as payment_date,
      p.reference_number,
      p.notes,
      p.sale_id,
      c.name as customer_name,
      c.phone as customer_phone,
      s.invoice_number as sale_invoice_number,
      COALESCE(
        (SELECT GROUP_CONCAT(pr.name, ', ')
         FROM sale_items si2
         JOIN products pr ON pr.id = si2.product_id
         WHERE si2.sale_id = p.sale_id),
        'General'
      ) as sale_product_type
    FROM payments p
    JOIN customers c ON p.customer_id = c.id
    LEFT JOIN sales s ON p.sale_id = s.id
    WHERE p.business_date >= ? AND p.business_date <= ?
    ORDER BY p.business_date DESC, p.id DESC
  `).all(startDate, endDate);
};

// ═══════════════════════════════════════════════════════════════════
// EXPENSES REPORT – uses business_date and options
// ═══════════════════════════════════════════════════════════════════
export const getExpensesReport = (options) => {
  const { startDate, endDate } = getDateRange(options);

  return databaseConnection.prepare(`
    SELECT 
      id,
      description,
      category,
      business_date as expense_date,
      amount,
      payment_method,
      notes
    FROM expenses
    WHERE business_date >= ? AND business_date <= ?
    ORDER BY business_date DESC, id DESC
  `).all(startDate, endDate);
};

// ═══════════════════════════════════════════════════════════════════
// PREVIOUS PERIOD SUMMARY – uses business_date and options
// ═══════════════════════════════════════════════════════════════════
export const getPreviousPeriodSummary = (options) => {
  const { period = 'daily', year, month, startDate, endDate } = options || {};
  const now = new Date();

  let prevStart, prevEnd;

  // Calculate the previous period boundaries
  switch (period) {
    case 'daily': {
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      prevStart = prevEnd = yesterday.toISOString().split('T')[0];
      break;
    }
    case 'weekly': {
      const dayOfWeek = now.getDay();
      const daysSinceMonday = (dayOfWeek + 6) % 7;
      const thisMonday = new Date(now);
      thisMonday.setDate(now.getDate() - daysSinceMonday);
      const lastMonday = new Date(thisMonday);
      lastMonday.setDate(thisMonday.getDate() - 7);
      const lastSunday = new Date(lastMonday);
      lastSunday.setDate(lastMonday.getDate() + 6);
      prevStart = lastMonday.toISOString().split('T')[0];
      prevEnd = lastSunday.toISOString().split('T')[0];
      break;
    }
    case 'monthly': {
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
      prevStart = lastMonth.toISOString().split('T')[0];
      prevEnd = lastMonthEnd.toISOString().split('T')[0];
      break;
    }
    case 'yearly': {
      const lastYear = now.getFullYear() - 1;
      prevStart = `${lastYear}-01-01`;
      prevEnd = `${lastYear}-12-31`;
      break;
    }
    case 'customMonth': {
      const y = year || now.getFullYear();
      const m = month != null ? month : now.getMonth();
      const targetDate = new Date(y, m, 1);
      targetDate.setMonth(targetDate.getMonth() - 1);
      const prevY = targetDate.getFullYear();
      const prevM = targetDate.getMonth();
      prevStart = `${prevY}-${String(prevM + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(prevY, prevM + 1, 0).getDate();
      prevEnd = `${prevY}-${String(prevM + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      break;
    }
    case 'customRange': {
      // For custom range, we can't know the previous period automatically,
      // so we return the same range or null – service will handle.
      prevStart = prevEnd = null;
      break;
    }
    default: {
      prevStart = prevEnd = now.toISOString().split('T')[0];
    }
  }

  if (!prevStart) {
    return { totalSales: 0, totalPayments: 0, totalExpenses: 0 };
  }

  const salesResult = databaseConnection.prepare(`
    SELECT COALESCE(SUM(total_amount), 0) as total_sales,
           COALESCE(SUM(amount_paid_at_sale), 0) as total_paid_at_sale
    FROM sales
    WHERE business_date >= ? AND business_date <= ?
  `).get(prevStart, prevEnd);

  const paymentsResult = databaseConnection.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total_payments
    FROM payments
    WHERE business_date >= ? AND business_date <= ?
  `).get(prevStart, prevEnd);

  const expensesResult = databaseConnection.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total_expenses
    FROM expenses
    WHERE business_date >= ? AND business_date <= ?
  `).get(prevStart, prevEnd);

  const totalPayments = (salesResult.total_paid_at_sale || 0) + (paymentsResult.total_payments || 0);

  return {
    totalSales: salesResult.total_sales || 0,
    totalPayments,
    totalExpenses: expensesResult.total_expenses || 0,
  };
};