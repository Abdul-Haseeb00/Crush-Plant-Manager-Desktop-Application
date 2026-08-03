// src/components/TransactionLedgerTable.jsx
import { formatPkr } from '../utils/formatters.js';
import { INVOICE_STATUS_LABEL } from '../utils/ledgerStatus.js';

// ── Small formatting helpers (presentation only) ──
function formatPaymentMethodLabel(method) {
  if (!method) return '-';
  return method.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatDate(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(dateString) {
  if (!dateString) return '';
  return new Date(dateString).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatAmountOrDash(amount) {
  return amount === null || amount === undefined ? '-' : formatPkr(amount);
}

function formatStatusOrDash(status) {
  return status ? INVOICE_STATUS_LABEL[status] : '-';
}

// ── One plain ledger row ──
function LedgerRow({ row }) {
  return (
    <tr className="border-b border-outline-variant/60">
      <td className="px-4 py-2.5 align-top whitespace-nowrap">
        <div className="flex flex-col">
          <span className="text-on-surface">{formatDate(row.createdAt)}</span>
          <span className="text-xs text-on-surface-variant">{formatTime(row.createdAt)}</span>
        </div>
      </td>
      <td className="px-4 py-2.5 align-top font-mono-amount text-on-surface">{row.invoiceNumber || '-'}</td>
      <td className="px-4 py-2.5 align-top text-on-surface max-w-[260px]">{row.description || '-'}</td>
      <td className="px-4 py-2.5 align-top text-right font-mono-amount text-on-surface">
        {formatAmountOrDash(row.trolleyRent)}
      </td>
      <td className="px-4 py-2.5 align-top text-right font-mono-amount text-on-surface">
        {formatAmountOrDash(row.invoiceAmount)}
      </td>
      <td className="px-4 py-2.5 align-top text-right font-mono-amount text-on-surface">
        {formatAmountOrDash(row.amountPaid)}
      </td>
      <td className="px-4 py-2.5 align-top text-right font-mono-amount">
        <span className={row.balance > 0 ? 'text-error' : 'text-on-surface'}>
          {formatAmountOrDash(row.balance)}
        </span>
      </td>
      <td className="px-4 py-2.5 align-top text-on-surface-variant">{formatPaymentMethodLabel(row.method)}</td>
      <td className="px-4 py-2.5 align-top text-on-surface">{formatStatusOrDash(row.status)}</td>
    </tr>
  );
}

// ── The table component ──
export default function TransactionLedgerTable({ history }) {
  return (
    <table className="w-full text-sm">
      <thead className="sticky top-0 bg-surface-container-lowest z-10">
        <tr className="border-b border-outline-variant">
          <th className="text-left px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-28">
            Date
          </th>
          <th className="text-left px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-32">
            Invoice Number
          </th>
          <th className="text-left px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
            Description
          </th>
          <th className="text-right px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-24">
            Trolley Rent
          </th>
          <th className="text-right px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-28">
            Invoice Amount
          </th>
          <th className="text-right px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-28">
            Amount Paid
          </th>
          <th className="text-right px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-28">
            Balance
          </th>
          <th className="text-left px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-28">
            Method
          </th>
          <th className="text-left px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-28">
            Status
          </th>
        </tr>
      </thead>
      <tbody>
        {history.map((row) => (
          <LedgerRow key={row.id} row={row} />
        ))}
      </tbody>
    </table>
  );
}