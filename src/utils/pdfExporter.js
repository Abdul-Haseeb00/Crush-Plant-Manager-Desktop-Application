// src/utils/pdfExporter.js
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatPkr } from './formatters.js';
import { INVOICE_STATUS_LABEL } from './ledgerStatus.js';

// ═══════════════════════════════════════════════════════════════════
// exportTransactionHistoryPDF
// ═══════════════════════════════════════════════════════════════════
// Renders a clean accounting-style ledger PDF that matches exactly
// the TransactionHistory screen table:
// Date | Invoice Number | Trolley Rent | Invoice Amount | Amount Paid |
// Balance | Method | Status
//
// `history` is the array returned by buildUnifiedHistory() — the
// exact same data the UI renders. No recalculation, no branching.
// ═══════════════════════════════════════════════════════════════════

const BRAND_COLOR = [0, 107, 44];
const TEXT_DARK = [30, 30, 30];
const TEXT_MUTED = [90, 90, 90];

// ── Formatting helpers (presentation only) ──
// These mirror the formatting used in the UI table.
// They are intentionally duplicated here so the PDF exporter
// remains self‑contained and does not rely on any UI internals.

/**
 * Returns the same date format used in the TransactionHistory UI:
 *   "dd MMM yyyy" (e.g. "01 Jan 2025")
 */
function formatDateForPdf(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats an amount or returns the same placeholder the UI uses.
 */
function formatAmountOrDashForPdf(amount) {
  if (amount === null || amount === undefined) return '—';
  return formatPkr(amount);
}

/**
 * Formats payment method exactly as the UI does:
 *   snake_case → "Title Case"
 */
function formatPaymentMethodForPdf(method) {
  if (!method) return '—';
  return method.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Formats invoice status exactly as the UI does.
 */
function formatStatusForPdf(status) {
  if (!status) return '—';
  return INVOICE_STATUS_LABEL[status] || '—';
}

// ── Row builder — mirrors the UI table fields exactly ──
function buildLedgerRow(entry) {
  return [
    formatDateForPdf(entry.createdAt),                     // Date  (same field as UI)
    entry.invoiceNumber || '—',                            // Invoice Number
    formatAmountOrDashForPdf(entry.trolleyRent),           // Trolley Rent
    formatAmountOrDashForPdf(entry.invoiceAmount),         // Invoice Amount
    formatAmountOrDashForPdf(entry.amountPaid),            // Amount Paid
    formatAmountOrDashForPdf(entry.balance),               // Balance
    formatPaymentMethodForPdf(entry.method),               // Method
    formatStatusForPdf(entry.status),                      // Status
  ];
}

// ── Document sections (unchanged except column definitions) ──

function drawHeader(doc, customer) {
  doc.setFillColor(...BRAND_COLOR);
  doc.rect(0, 0, 210, 28, 'F');

  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('CrushPlant Pro', 14, 16);

  doc.setFontSize(9);
  doc.setTextColor(200, 255, 220);
  doc.text('Customer Ledger — Transaction History', 14, 23);

  doc.setFontSize(9);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(`Customer: ${customer.name || 'N/A'}`, 14, 36);
  doc.text(`Phone: ${customer.phone || 'N/A'}`, 14, 41);
  doc.text(
    `Report Date: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`,
    14,
    46
  );
}

function drawQuickStats(doc, stats) {
  doc.setFontSize(8);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(`Total Purchases: ${formatPkr(stats.totalPurchases)}`, 120, 36);
  doc.text(`Total Paid: ${formatPkr(stats.totalPaid)}`, 120, 41);
  doc.text(`Outstanding: ${formatPkr(stats.outstanding)}`, 120, 46);
  doc.text(`Recovery: ${stats.recovery}%`, 120, 51);
}

function drawLedgerTable(doc, history) {
  const rows = history.map(buildLedgerRow);

  autoTable(doc, {
    startY: 56,
    head: [
      ['Date', 'Invoice Number', 'Trolley Rent', 'Invoice Amount', 'Amount Paid', 'Balance', 'Method', 'Status'],
    ],
    body: rows,
    theme: 'striped',
    headStyles: {
      fillColor: BRAND_COLOR,
      textColor: 255,
      fontSize: 7.5,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 7,
      textColor: 50,
      cellPadding: 1.5,
      valign: 'top',
    },
    alternateRowStyles: { fillColor: [250, 250, 250] },
    columnStyles: {
      0: { cellWidth: 18 },   // Date
      1: { cellWidth: 28 },   // Invoice Number
      2: { halign: 'right', cellWidth: 22 },  // Trolley Rent
      3: { halign: 'right', cellWidth: 24 },  // Invoice Amount
      4: { halign: 'right', cellWidth: 24 },  // Amount Paid
      5: { halign: 'right', fontStyle: 'bold', cellWidth: 24 },  // Balance
      6: { cellWidth: 22 },   // Method
      7: { cellWidth: 20 },   // Status
    },
    margin: { left: 14, right: 14 },
    didDrawPage: (data) => {
      doc.setFontSize(7);
      doc.setTextColor(150, 150, 150);
      doc.text(`Page ${data.pageNumber}`, data.settings.margin.left, doc.internal.pageSize.height - 8);
      doc.text(
        'CrushPlant Pro — Confidential',
        doc.internal.pageSize.width - data.settings.margin.right,
        doc.internal.pageSize.height - 8,
        { align: 'right' }
      );
    },
  });

  return doc.lastAutoTable?.finalY ?? 270;
}

function drawSummary(doc, stats, finalY) {
  const summaryY = finalY + 10;

  doc.setDrawColor(...BRAND_COLOR);
  doc.setLineWidth(0.5);
  doc.line(14, summaryY - 2, 196, summaryY - 2);

  doc.setFontSize(10);
  doc.setTextColor(...TEXT_DARK);
  doc.text('Summary', 14, summaryY + 3);

  doc.setFontSize(8);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(`Total Transactions: ${stats.totalTransactions}`, 14, summaryY + 8);
  doc.text(`Total Invoices: ${stats.totalInvoices}`, 14, summaryY + 13);
  doc.text(`Final Outstanding Balance: ${formatPkr(stats.outstanding)}`, 14, summaryY + 18);
}

function buildSafeFilename(customerName) {
  const safeName =
    (customerName || 'customer')
      .replace(/[^a-z0-9\s-]/gi, '')
      .replace(/\s+/g, '-')
      .toLowerCase() || 'customer';

  return `transaction-history-${safeName}.pdf`;
}

async function deliverPdf(doc, filename) {
  if (window.api?.exportToPDF) {
    const pdfBase64 = doc.output('datauristring').split(',')[1];
    return window.api.exportToPDF({ filename, data: pdfBase64 });
  }

  // Browser-only fallback (no Electron IPC available)
  doc.save(filename);
  return { success: true };
}

// ── Public entry point ──

export const exportTransactionHistoryPDF = async ({ customer, history, stats }) => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  drawHeader(doc, customer);
  drawQuickStats(doc, stats);
  const finalY = drawLedgerTable(doc, history);
  drawSummary(doc, stats, finalY);

  return deliverPdf(doc, buildSafeFilename(customer.name));
};