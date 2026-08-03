// electron/utils/ExcelExporter.js
import ExcelJS from 'exceljs';

const COMPANY_NAME = 'Crush Plant Pro';
const COMPANY_TAGLINE = 'Professional Crush Plant Management System';

// ── Formatting helpers ──
const formatPkr = (amount) => {
  if (amount === undefined || amount === null || isNaN(amount)) return 'PKR 0';
  return `PKR ${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getPeriodLabel = (period) => {
  const labels = {
    daily: 'Daily Report',
    weekly: 'Weekly Report',
    monthly: 'Monthly Report',
    yearly: 'Yearly Report',
  };
  return labels[period] || 'Report';
};

// ═══════════════════════════════════════════════════════════════════
// STYLE HELPERS – Times New Roman, consistent borders
// ═══════════════════════════════════════════════════════════════════

const setBorder = (cell) => {
  cell.border = {
    top: { style: 'thin', color: { argb: 'FFCCCCCC' } },
    bottom: { style: 'thin', color: { argb: 'FFCCCCCC' } },
    left: { style: 'thin', color: { argb: 'FFCCCCCC' } },
    right: { style: 'thin', color: { argb: 'FFCCCCCC' } },
  };
};

const applyHeaderStyle = (cell) => {
  cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 16, name: 'Times New Roman' };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF006B2C' } };
  cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  setBorder(cell);
};

const applyDataCellStyle = (cell, isAlternate) => {
  cell.font = { size: 14, name: 'Times New Roman', color: { argb: 'FF333333' } };
  cell.alignment = { vertical: 'middle' };
  if (isAlternate) {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAF9' } };
  }
  setBorder(cell);
};

const applyCurrencyStyle = (cell, isAlternate) => {
  applyDataCellStyle(cell, isAlternate);
  cell.numFmt = '"PKR" #,##0.00';
  cell.alignment = { horizontal: 'right', vertical: 'middle' };
};

const applyTotalRowStyle = (cell) => {
  cell.font = { bold: true, size: 14, name: 'Times New Roman', color: { argb: 'FF006B2C' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F5EC' } };
  setBorder(cell);
};

// ── Auto‑size columns based on longest value (minimum width 18) ──
const autoSizeColumns = (worksheet) => {
  worksheet.columns.forEach((column, colIndex) => {
    let maxLength = 0;
    const colNumber = colIndex + 1;
    worksheet.eachRow({ includeEmpty: false }, (row) => {
      const cell = row.getCell(colNumber);
      if (cell.value) {
        const cellLength = String(cell.value).length;
        if (cellLength > maxLength) maxLength = cellLength;
      }
    });
    column.width = Math.max(18, maxLength + 3);
  });
};

// ═══════════════════════════════════════════════════════════════════
// SUMMARY SHEET – spacious, clean layout
// ═══════════════════════════════════════════════════════════════════
const buildSummarySheet = (workbook, summary, period) => {
  const sheet = workbook.addWorksheet('Summary');

  // ── Title Section ──
  sheet.mergeCells('A1:D1');
  const titleRow = sheet.getRow(1);
  titleRow.height = 45;
  const titleCell = titleRow.getCell(1);
  titleCell.value = COMPANY_NAME;
  titleCell.font = { bold: true, size: 26, name: 'Times New Roman', color: { argb: 'FF006B2C' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(titleCell);

  sheet.mergeCells('A2:D2');
  const taglineCell = sheet.getRow(2).getCell(1);
  taglineCell.value = COMPANY_TAGLINE;
  taglineCell.font = { italic: true, size: 12, name: 'Times New Roman', color: { argb: 'FF888888' } };
  taglineCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(taglineCell);

  sheet.mergeCells('A3:D3');
  const periodCell = sheet.getRow(3).getCell(1);
  periodCell.value = getPeriodLabel(period);
  periodCell.font = { bold: true, size: 18, name: 'Times New Roman', color: { argb: 'FF333333' } };
  periodCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(periodCell);
  sheet.getRow(3).height = 32;

  sheet.mergeCells('A4:D4');
  const dateCell = sheet.getRow(4).getCell(1);
  dateCell.value = `Generated on: ${formatDate(new Date().toISOString())}`;
  dateCell.font = { size: 11, name: 'Times New Roman', color: { argb: 'FF888888' } };
  dateCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(dateCell);

  // Spacer
  const spacer1 = sheet.addRow([]);
  spacer1.height = 12;

  // ── Key Metrics (2-column table) ──
  const metricsHeaderRow = sheet.addRow(['Key Metrics', '']);
  sheet.mergeCells(metricsHeaderRow.number, 1, metricsHeaderRow.number, 2);
  const metricsHeaderCell = metricsHeaderRow.getCell(1);
  metricsHeaderCell.value = 'Key Metrics';
  metricsHeaderCell.font = { bold: true, size: 16, name: 'Times New Roman', color: { argb: 'FF006B2C' } };
  metricsHeaderCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(metricsHeaderCell);
  metricsHeaderRow.getCell(2).value = '';
  setBorder(metricsHeaderRow.getCell(2));
  metricsHeaderRow.height = 28;

  const kpiData = [
    ['Total Sales',           formatPkr(summary.totalSales),            'primary'],
    ['Total Payments',        formatPkr(summary.totalPayments),         'primary'],
    ['Outstanding Balance',   formatPkr(summary.outstandingBalance),    'error'],
    ['Total Expenses',        formatPkr(summary.totalExpenses),         'error'],
    ['Invoices',              String(summary.invoiceCount),             'primary'],
    ['Active Customers',      String(summary.activeCustomers),          'primary'],
    ['Payment Transactions',  String(summary.paymentCount),             'primary'],
    ['Expense Entries',       String(summary.expenseCount),             'error'],
    ['Total Trolleys',        `${Number(summary.totalTrolleys).toLocaleString('en-IN')} T`, 'primary'],
    ['Average Sale Value',    formatPkr(summary.averageSaleValue),      'primary'],
  ];

  kpiData.forEach(([label, value, tone], idx) => {
    const row = sheet.addRow([label, value]);
    row.height = 24;
    const labelCell = row.getCell(1);
    const valueCell = row.getCell(2);

    labelCell.font = { bold: true, size: 14, name: 'Times New Roman', color: { argb: 'FF333333' } };
    labelCell.alignment = { horizontal: 'left', vertical: 'middle' };
    setBorder(labelCell);

    const color = tone === 'error' ? 'FFD32F2F' : 'FF006B2C';
    valueCell.font = { bold: true, size: 14, name: 'Times New Roman', color: { argb: color } };
    valueCell.alignment = { horizontal: 'right', vertical: 'middle' };
    setBorder(valueCell);

    // Alternate row shading
    if (idx % 2 === 1) {
      labelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F7FA' } };
      valueCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F7FA' } };
    }
  });

  // Spacer
  sheet.addRow([]).height = 10;

  // ── Footer ──
  const footerRow = sheet.addRow([]);
  sheet.mergeCells(footerRow.number, 1, footerRow.number, 4);
  const footerCell = footerRow.getCell(1);
  footerCell.value = `Generated by ${COMPANY_NAME} — Crush Plant Management System`;
  footerCell.font = { italic: true, size: 9, name: 'Times New Roman', color: { argb: 'FF999999' } };
  footerCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(footerCell);

  // Set column widths explicitly for clean layout
  sheet.columns = [
    { width: 30 },
    { width: 24 },
    { width: 24 },
    { width: 24 },
  ];
};

// ─────────────────────────────────────────────────────────────────
const buildSalesSheet = (workbook, sales) => {
  const sheet = workbook.addWorksheet('Sales');

  sheet.mergeCells('A1:J1');
  sheet.getRow(1).height = 30;
  const titleCell = sheet.getRow(1).getCell(1);
  titleCell.value = 'Sales Transactions';
  titleCell.font = { bold: true, size: 16, name: 'Times New Roman', color: { argb: 'FF006B2C' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(titleCell);

  sheet.addRow([]).height = 5;

  const headers = [
    'Invoice #', 'Date', 'Customer', 'Product', 'Trolleys',
    'Price/Trolley', 'Total Amount', 'Paid', 'Balance Due', 'Status',
  ];
  const headerRow = sheet.addRow(headers);
  headerRow.eachCell((cell) => applyHeaderStyle(cell));

  let totalAmount = 0;
  let totalPaid = 0;
  let totalBalance = 0;

  sales.forEach((sale, index) => {
    const paid = sale.total_paid || sale.amount_paid_at_sale || 0;
    const balance = sale.balance_due || 0;

    const row = sheet.addRow([
      sale.invoice_number || `S-${sale.id}`,
      formatDate(sale.invoice_date || sale.sale_date),
      sale.customer_name,
      sale.product_type,
      sale.trolley_quantity,
      sale.price_per_trolley,
      sale.total_amount,
      paid,
      balance,
      sale.calculated_status || sale.invoice_status || 'UNPAID',
    ]);

    const isAlternate = index % 2 === 1;
    row.eachCell((cell, colNumber) => {
      if (colNumber >= 6 && colNumber <= 9) {
        applyCurrencyStyle(cell, isAlternate);
      } else {
        applyDataCellStyle(cell, isAlternate);
      }
    });

    totalAmount += Number(sale.total_amount) || 0;
    totalPaid += Number(paid);
    totalBalance += Number(balance);
  });

  const totalsRow = sheet.addRow([
    '', '', '', '', '', '',
    totalAmount, totalPaid, totalBalance, '',
  ]);
  totalsRow.eachCell((cell, colNumber) => {
    if (colNumber >= 7 && colNumber <= 9) {
      applyTotalRowStyle(cell);
      cell.numFmt = '"PKR" #,##0.00';
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
  });

  autoSizeColumns(sheet);
  sheet.views = [{ state: 'frozen', ySplit: 3 }];
};

// ─────────────────────────────────────────────────────────────────
const buildPaymentsSheet = (workbook, payments) => {
  const sheet = workbook.addWorksheet('Payments');

  sheet.mergeCells('A1:H1');
  sheet.getRow(1).height = 30;
  const titleCell = sheet.getRow(1).getCell(1);
  titleCell.value = 'Payment Transactions';
  titleCell.font = { bold: true, size: 16, name: 'Times New Roman', color: { argb: 'FF006B2C' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(titleCell);

  sheet.addRow([]).height = 5;

  const headers = ['Payment ID', 'Date', 'Customer', 'Method', 'Reference', 'Amount', 'Invoice #', 'Product'];
  const headerRow = sheet.addRow(headers);
  headerRow.eachCell((cell) => applyHeaderStyle(cell));

  let totalAmount = 0;

  payments.forEach((payment, index) => {
    const row = sheet.addRow([
      `P-${payment.id}`,
      formatDate(payment.payment_date),
      payment.customer_name,
      (payment.payment_method || '').replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
      payment.reference_number || '-',
      payment.amount,
      payment.sale_invoice_number || 'General',
      payment.sale_product_type || '-',
    ]);

    const isAlternate = index % 2 === 1;
    row.eachCell((cell, colNumber) => {
      if (colNumber === 6) {
        applyCurrencyStyle(cell, isAlternate);
      } else {
        applyDataCellStyle(cell, isAlternate);
      }
    });

    totalAmount += Number(payment.amount) || 0;
  });

  const totalsRow = sheet.addRow(['', '', '', '', 'Total:', totalAmount, '', '']);
  totalsRow.eachCell((cell, colNumber) => {
    if (colNumber === 6) {
      applyTotalRowStyle(cell);
      cell.numFmt = '"PKR" #,##0.00';
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
  });

  autoSizeColumns(sheet);
  sheet.views = [{ state: 'frozen', ySplit: 3 }];
};

// ─────────────────────────────────────────────────────────────────
const buildExpensesSheet = (workbook, expenses) => {
  const sheet = workbook.addWorksheet('Expenses');

  sheet.mergeCells('A1:G1');
  sheet.getRow(1).height = 30;
  const titleCell = sheet.getRow(1).getCell(1);
  titleCell.value = 'Expense Report';
  titleCell.font = { bold: true, size: 16, name: 'Times New Roman', color: { argb: 'FF006B2C' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(titleCell);

  sheet.addRow([]).height = 5;

  const headers = ['ID', 'Date', 'Category', 'Description', 'Method', 'Amount', 'Notes'];
  const headerRow = sheet.addRow(headers);
  headerRow.eachCell((cell) => applyHeaderStyle(cell));

  let totalAmount = 0;

  expenses.forEach((expense, index) => {
    const row = sheet.addRow([
      `E-${expense.id}`,
      formatDate(expense.expense_date),
      (expense.category || '').replace(/\b\w/g, (l) => l.toUpperCase()),
      expense.description,
      (expense.payment_method || '').replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
      expense.amount,
      expense.notes || '-',
    ]);

    const isAlternate = index % 2 === 1;
    row.eachCell((cell, colNumber) => {
      if (colNumber === 6) {
        applyCurrencyStyle(cell, isAlternate);
      } else {
        applyDataCellStyle(cell, isAlternate);
      }
    });

    totalAmount += Number(expense.amount) || 0;
  });

  const totalsRow = sheet.addRow(['', '', '', '', 'Total:', totalAmount, '']);
  totalsRow.eachCell((cell, colNumber) => {
    if (colNumber === 6) {
      applyTotalRowStyle(cell);
      cell.numFmt = '"PKR" #,##0.00';
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
  });

  autoSizeColumns(sheet);
  sheet.views = [{ state: 'frozen', ySplit: 3 }];
};

// ─────────────────────────────────────────────────────────────────
const buildOutstandingSheet = (workbook, outstanding) => {
  const sheet = workbook.addWorksheet('Customer Outstanding');

  sheet.mergeCells('A1:F1');
  sheet.getRow(1).height = 30;
  const titleCell = sheet.getRow(1).getCell(1);
  titleCell.value = 'Customer Outstanding Balances';
  titleCell.font = { bold: true, size: 16, name: 'Times New Roman', color: { argb: 'FF006B2C' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(titleCell);

  sheet.addRow([]).height = 5;

  const headers = ['Customer', 'Phone', 'Site', 'Total Invoices', 'Unpaid Invoices', 'Outstanding Balance'];
  const headerRow = sheet.addRow(headers);
  headerRow.eachCell((cell) => applyHeaderStyle(cell));

  let totalOutstanding = 0;

  outstanding.forEach((customer, index) => {
    const row = sheet.addRow([
      customer.customer_name,
      customer.customer_phone || '-',
      customer.site_name || '-',
      customer.total_invoices || 0,
      customer.unpaid_invoices || 0,
      customer.outstanding_balance || 0,
    ]);

    const isAlternate = index % 2 === 1;
    row.eachCell((cell, colNumber) => {
      if (colNumber === 6) {
        applyCurrencyStyle(cell, isAlternate);
        if (customer.outstanding_balance > 50000) {
          cell.font = { ...cell.font, color: { argb: 'FFD32F2F' }, bold: true };
        }
      } else {
        applyDataCellStyle(cell, isAlternate);
      }
    });

    totalOutstanding += Number(customer.outstanding_balance) || 0;
  });

  const totalsRow = sheet.addRow(['', '', '', '', 'Total Outstanding:', totalOutstanding]);
  totalsRow.eachCell((cell, colNumber) => {
    if (colNumber === 6) {
      applyTotalRowStyle(cell);
      cell.numFmt = '"PKR" #,##0.00';
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
  });

  autoSizeColumns(sheet);
  sheet.views = [{ state: 'frozen', ySplit: 3 }];
};

// ─────────────────────────────────────────────────────────────────
// NEW: Profit & Loss Sheet
// ─────────────────────────────────────────────────────────────────
const buildProfitLossSheet = (workbook, summary, period) => {
  const sheet = workbook.addWorksheet('Profit & Loss');

  const totalRevenue = summary.totalSales || 0;
  const totalExpenses = summary.totalExpenses || 0;
  const profitLoss = totalRevenue - totalExpenses;
  const isProfit = profitLoss >= 0;

  // Title
  sheet.mergeCells('A1:C1');
  sheet.getRow(1).height = 40;
  const titleCell = sheet.getRow(1).getCell(1);
  titleCell.value = 'Profit & Loss Statement';
  titleCell.font = { bold: true, size: 20, name: 'Times New Roman', color: { argb: 'FF006B2C' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(titleCell);

  sheet.mergeCells('A2:C2');
  const periodCell = sheet.getRow(2).getCell(1);
  periodCell.value = getPeriodLabel(period);
  periodCell.font = { size: 12, name: 'Times New Roman', color: { argb: 'FF333333' } };
  periodCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(periodCell);

  sheet.addRow([]).height = 5;

  // Header
  const headerRow = sheet.addRow(['Particulars', 'Amount (PKR)', 'Notes']);
  headerRow.eachCell((cell) => applyHeaderStyle(cell));

  // Revenue
  const revenueRow = sheet.addRow(['Revenue (Total Sales)', formatPkr(totalRevenue), 'Sales for the period']);
  revenueRow.getCell(1).font = { bold: true, size: 14, name: 'Times New Roman' };
  revenueRow.getCell(2).font = { size: 14, name: 'Times New Roman', color: { argb: 'FF006B2C' } };
  revenueRow.getCell(3).font = { size: 14, name: 'Times New Roman', color: { argb: 'FF888888' } };
  revenueRow.getCell(2).alignment = { horizontal: 'right' };
  setBorder(revenueRow.getCell(1));
  setBorder(revenueRow.getCell(2));
  setBorder(revenueRow.getCell(3));

  // Expenses
  const expensesRow = sheet.addRow(['Expenses', formatPkr(totalExpenses), 'Operational costs']);
  expensesRow.getCell(1).font = { bold: true, size: 14, name: 'Times New Roman' };
  expensesRow.getCell(2).font = { size: 14, name: 'Times New Roman', color: { argb: 'FFD32F2F' } };
  expensesRow.getCell(3).font = { size: 14, name: 'Times New Roman', color: { argb: 'FF888888' } };
  expensesRow.getCell(2).alignment = { horizontal: 'right' };
  setBorder(expensesRow.getCell(1));
  setBorder(expensesRow.getCell(2));
  setBorder(expensesRow.getCell(3));

  // Net Profit / Loss
  const resultRow = sheet.addRow([
    isProfit ? 'Net Profit' : 'Net Loss',
    formatPkr(Math.abs(profitLoss)),
    isProfit ? 'Profit after all expenses' : 'Loss after all expenses',
  ]);
  resultRow.getCell(1).font = { bold: true, size: 16, name: 'Times New Roman', color: { argb: isProfit ? 'FF006B2C' : 'FFD32F2F' } };
  resultRow.getCell(2).font = { bold: true, size: 16, name: 'Times New Roman', color: { argb: isProfit ? 'FF006B2C' : 'FFD32F2F' } };
  resultRow.getCell(3).font = { size: 14, name: 'Times New Roman', color: { argb: 'FF888888' } };
  resultRow.getCell(2).alignment = { horizontal: 'right' };
  setBorder(resultRow.getCell(1));
  setBorder(resultRow.getCell(2));
  setBorder(resultRow.getCell(3));

  // Summary bar
  sheet.addRow([]).height = 5;
  const summaryRow = sheet.addRow(['', '', '']);
  sheet.mergeCells(summaryRow.number, 1, summaryRow.number, 3);
  const summaryCell = summaryRow.getCell(1);
  summaryCell.value = isProfit
    ? `The business generated a net profit of ${formatPkr(profitLoss)} during this period.`
    : `The business incurred a net loss of ${formatPkr(Math.abs(profitLoss))} during this period.`;
  summaryCell.font = { italic: true, size: 12, name: 'Times New Roman', color: { argb: isProfit ? 'FF006B2C' : 'FFD32F2F' } };
  summaryCell.alignment = { horizontal: 'center', vertical: 'middle' };
  setBorder(summaryCell);

  autoSizeColumns(sheet);
};

// ═══════════════════════════════════════════════════════════════════
// MAIN EXPORT FUNCTION
// ═══════════════════════════════════════════════════════════════════
export const exportReport = async (reportData, filePath) => {
  const { summary, sales, payments, expenses, outstanding, period } = reportData;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = COMPANY_NAME;
  workbook.created = new Date();
  workbook.modified = new Date();

  buildSummarySheet(workbook, summary, period);
  buildSalesSheet(workbook, sales);
  buildPaymentsSheet(workbook, payments);
  buildExpensesSheet(workbook, expenses);
  buildOutstandingSheet(workbook, outstanding);
  buildProfitLossSheet(workbook, summary, period);

  await workbook.xlsx.writeFile(filePath);
  return { success: true, filePath };
};

export default { exportReport };