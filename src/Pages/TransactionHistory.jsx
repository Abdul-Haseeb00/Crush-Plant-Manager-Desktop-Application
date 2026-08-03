// src/pages/TransactionHistory.jsx
import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Receipt, Download, Loader2, CheckCircle2, AlertCircle, TrendingUp, FileText, ArrowUpDown, ChevronUp, ChevronDown } from 'lucide-react';
import { formatPkr } from '../utils/formatters.js';
import { buildUnifiedHistory } from '../utils/historyBuilder.js';
import { exportTransactionHistoryPDF } from '../utils/pdfExporter.js';
import { INVOICE_STATUS_LABEL } from '../utils/ledgerStatus.js';
import { useDialog } from '../hooks/useDialog.js';
import { SuccessDialog } from '../components/SuccessDialog.jsx';

// Small formatting helpers — presentation only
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

function formatAmountOrDash(amount) {
  return amount === null || amount === undefined ? '-' : formatPkr(amount);
}

function formatStatusOrDash(status) {
  return status ? INVOICE_STATUS_LABEL[status] : '-';
}

// Data loading helpers
async function resolveCustomerProfile(customerId, passedCustomer) {
  if (passedCustomer) return passedCustomer;

  const allCustomers = await window.api.customer.getAll();
  const found = allCustomers.find((c) => c.id === customerId);
  if (!found) {
    return { id: customerId, name: 'Unknown Customer', phone: '' };
  }

  const balanceData = await window.api.payment.getCustomerBalance(found.id);
  const payments = await window.api.payment.getByCustomer(found.id);
  const outstanding = balanceData?.outstandingBalance ?? balanceData?.balanceDue ?? 0;

  return {
    id: found.id,
    name: found.name,
    phone: found.phone,
    siteName: found.site_name,
    address: found.address,
    totalPurchases: balanceData?.totalSalesAmount ?? balanceData?.totalSales ?? 0,
    totalPaid: balanceData?.totalPaid ?? 0,
    balance: outstanding,
    lastPayment: payments.length > 0 ? formatDate(payments[0].payment_date) : 'No payments yet',
    status: outstanding > 40000 ? 'warning' : 'active',
  };
}

function buildStats(sales, payments, history, balanceData) {
  const totalSales = balanceData?.totalSalesAmount ?? balanceData?.totalSales ?? 0;
  const totalPaid = balanceData?.totalPaid ?? 0;
  const outstanding = balanceData?.outstandingBalance ?? balanceData?.balanceDue ?? 0;
  const recovery = totalSales > 0 ? ((totalPaid / totalSales) * 100).toFixed(1) : '0.0';

  return {
    totalPurchases: totalSales,
    totalPaid,
    outstanding,
    recovery,
    totalTransactions: history.length,
    totalInvoices: sales.length,
    totalPayments: payments.length,
  };
}

function StatCard({ label, value, icon: Icon, color, bgColor = 'bg-surface-container-lowest' }) {
  return (
    <div className={`${bgColor} rounded-xl border border-outline-variant p-4`}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`w-4 h-4 ${color}`} />
        <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">{label}</p>
      </div>
      <p className={`text-lg font-bold font-mono-amount ${color}`}>{value}</p>
    </div>
  );
}

function LedgerRow({ row }) {
  return (
    <tr className="border-b border-outline-variant/60">
      <td className="px-4 py-2.5 align-top whitespace-nowrap">
        <span className="text-on-surface">{formatDate(row.date)}</span>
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

const TransactionHistory = () => {
  const { customerId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const passedCustomer = location.state?.customer;

  const [isLoading, setIsLoading] = useState(true);
  const [customer, setCustomer] = useState(null);
  const [history, setHistory] = useState([]);
  const [balance, setBalance] = useState(null);
  const [stats, setStats] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const successDialog = useDialog();

  // Date sort state: 'asc', 'desc', or null (default order from buildUnifiedHistory)
  const [dateSort, setDateSort] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        const parsedCustomerId = parseInt(customerId);
        const customerProfile = await resolveCustomerProfile(parsedCustomerId, passedCustomer);
        setCustomer(customerProfile);
        const [sales, payments, balanceData] = await Promise.all([
          window.api.sale.getByCustomer(parsedCustomerId),
          window.api.payment.getByCustomer(parsedCustomerId),
          window.api.payment.getCustomerBalance(parsedCustomerId),
        ]);
        const unifiedHistory = buildUnifiedHistory(sales || [], payments || []);
        setHistory(unifiedHistory);
        setBalance({
          totalSalesAmount: balanceData?.totalSalesAmount ?? balanceData?.totalSales ?? 0,
          totalPaid: balanceData?.totalPaid ?? 0,
          outstandingBalance: balanceData?.outstandingBalance ?? balanceData?.balanceDue ?? 0,
        });
        setStats(buildStats(sales || [], payments || [], unifiedHistory, balanceData));
      } catch (err) {
        console.error('Error loading transaction history:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [customerId, passedCustomer]);

  // Sorted history based on dateSort
  const sortedHistory = useMemo(() => {
    if (!dateSort) return history;
    return [...history].sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateSort === 'asc' ? dateA - dateB : dateB - dateA;
    });
  }, [history, dateSort]);

  const handleDateSortToggle = () => {
    setDateSort(prev => {
      if (!prev) return 'asc';
      if (prev === 'asc') return 'desc';
      return null; // back to default order
    });
  };

  const handleDownload = async () => {
    if (!customer || !history.length || !stats) return;
    setIsExporting(true);
    try {
      const result = await exportTransactionHistoryPDF({ customer, history: sortedHistory, stats });
      if (result?.cancelled) {
        console.log('User cancelled save dialog');
      } else if (result?.success) {
        console.log('PDF saved to:', result.path);
        successDialog.open();
      }
    } catch (err) {
      console.error('PDF export error:', err);
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const totalSales = balance?.totalSalesAmount ?? 0;
  const totalPaid = balance?.totalPaid ?? 0;
  const outstanding = balance?.outstandingBalance ?? 0;
  const recovery = totalSales > 0 ? ((totalPaid / totalSales) * 100).toFixed(1) : '0.0';

  return (
    <div className="h-full flex flex-col gap-5 animate-in">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg hover:bg-surface-container-low transition-colors text-on-surface-variant"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Transaction History</h1>
            <p className="text-sm text-on-surface-variant mt-0.5">{customer?.name}</p>
          </div>
        </div>
        <button
          onClick={handleDownload}
          disabled={isExporting || sortedHistory.length === 0}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {isExporting ? 'Generating...' : 'Download PDF'}
        </button>
      </div>

      {/* Customer Info Card */}
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-xl shrink-0">
            {customer?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
          </div>
          <div className="flex-1 grid grid-cols-5 gap-4">
            <div>
              <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Customer</p>
              <p className="text-sm font-bold text-on-surface mt-1">{customer?.name}</p>
              {customer?.siteName && <p className="text-xs text-on-surface-variant mt-0.5">{customer.siteName}</p>}
            </div>
            <div>
              <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Phone</p>
              <p className="text-sm font-bold text-on-surface mt-1">{customer?.phone || 'N/A'}</p>
            </div>
            <div>
              <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Total Invoices</p>
              <p className="text-sm font-bold text-on-surface mt-1">{stats?.totalInvoices || 0}</p>
            </div>
            <div>
              <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Total Payments</p>
              <p className="text-sm font-bold text-on-surface mt-1">{stats?.totalPayments || 0}</p>
            </div>
            <div>
              <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Last Payment</p>
              <p className="text-sm font-bold text-on-surface mt-1">{customer?.lastPayment || '—'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-5 gap-4">
        <StatCard label="Total Purchases" value={formatPkr(totalSales)} icon={Receipt} color="text-on-surface" bgColor="bg-surface-container-lowest" />
        <StatCard label="Total Paid" value={formatPkr(totalPaid)} icon={CheckCircle2} color="text-primary" bgColor="bg-primary/5" />
        <StatCard
          label="Outstanding"
          value={formatPkr(outstanding)}
          icon={AlertCircle}
          color={outstanding > 0 ? 'text-error' : 'text-green-600'}
          bgColor={outstanding > 0 ? 'bg-error/5' : 'bg-green-50'}
        />
        <StatCard label="Recovery %" value={`${recovery}%`} icon={TrendingUp} color="text-primary" bgColor="bg-primary/5" />
        <StatCard label="Transactions" value={sortedHistory.length} icon={FileText} color="text-on-surface" bgColor="bg-surface-container-lowest" />
      </div>

      {/* Ledger Table */}
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant flex-1 flex flex-col min-h-0">
        <div className="px-5 py-3 border-b border-outline-variant">
          <h3 className="text-sm font-bold text-on-surface">Customer Ledger</h3>
        </div>
        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface-container-lowest z-10">
              <tr className="border-b border-outline-variant">
                <th
                  className="text-left px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-28 cursor-pointer hover:text-on-surface select-none transition-colors"
                  onClick={handleDateSortToggle}
                >
                  <div className="flex items-center gap-1">
                    Date
                    {dateSort === 'asc' ? <ChevronUp className="w-3 h-3 text-primary" /> :
                     dateSort === 'desc' ? <ChevronDown className="w-3 h-3 text-primary" /> :
                     <ArrowUpDown className="w-3 h-3 text-on-surface-variant/30" />}
                  </div>
                </th>
                <th className="text-left px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-32">Invoice Number</th>
                <th className="text-left px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Description</th>
                <th className="text-right px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-24">Trolley Rent</th>
                <th className="text-right px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-28">Invoice Amount</th>
                <th className="text-right px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-28">Amount Paid</th>
                <th className="text-right px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-28">Balance</th>
                <th className="text-left px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-28">Method</th>
                <th className="text-left px-4 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider w-28">Status</th>
              </tr>
            </thead>
            <tbody>
              {sortedHistory.map((row) => (
                <LedgerRow key={row.id} row={row} />
              ))}
            </tbody>
          </table>
        </div>

        {/* Table Footer Summary */}
        {sortedHistory.length > 0 && (
          <div className="px-5 py-3 border-t border-outline-variant bg-surface-container-low/30">
            <div className="flex items-center justify-between text-xs">
              <span className="text-on-surface-variant">
                Showing <span className="font-bold text-on-surface">{sortedHistory.length}</span> ledger entries
                {' • '}
                <span className="font-bold text-on-surface">{stats?.totalInvoices || 0}</span> invoices
                {' • '}
                <span className="font-bold text-on-surface">{stats?.totalPayments || 0}</span> payments
              </span>
              <div className="flex items-center gap-4">
                <span className="text-on-surface-variant">
                  Total: <span className="font-mono-amount font-bold text-on-surface">{formatPkr(totalSales)}</span>
                </span>
                <span className="text-on-surface-variant">
                  Paid: <span className="font-mono-amount font-bold text-primary">{formatPkr(totalPaid)}</span>
                </span>
                <span className="text-on-surface-variant">
                  Due:{' '}
                  <span className={`font-mono-amount font-bold ${outstanding > 0 ? 'text-error' : 'text-green-600'}`}>
                    {formatPkr(outstanding)}
                  </span>
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Success Dialog */}
      <SuccessDialog
        isOpen={successDialog.isOpen}
        onClose={successDialog.close}
        title="PDF Exported Successfully"
        message="Your transaction history PDF has been exported successfully."
        autoClose={true}
        autoCloseDuration={3000}
      />
    </div>
  );
};

export default TransactionHistory;