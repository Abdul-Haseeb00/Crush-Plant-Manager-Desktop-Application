// src/pages/CustomerLedger.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Receipt,
  Banknote,
  Calendar,
  Phone,
  MapPin,
  Loader2,
  AlertCircle,
  User,
} from 'lucide-react';
import { buildUnifiedHistory } from '../utils/historyBuilder.js';
import TransactionLedgerTable from '../components/TransactionLedgerTable.jsx';

const CustomerLedger = () => {
  const { customerId } = useParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [unifiedHistory, setUnifiedHistory] = useState([]);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    loadLedger();
  }, [customerId]);

  const loadLedger = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const id = parseInt(customerId, 10);
      if (isNaN(id) || id <= 0) {
        throw new Error(`Invalid customer ID: "${customerId}". Expected a number.`);
      }

      if (!window.api?.customer?.getById) {
        throw new Error('Customer API not available. Check preload.js');
      }
      if (!window.api?.sale?.getByCustomer) {
        throw new Error('Sale API not available. Check preload.js');
      }
      if (!window.api?.payment?.getByCustomer) {
        throw new Error('Payment API not available. Check preload.js');
      }

      const [cust, sales, payments] = await Promise.all([
        window.api.customer.getById(id),
        window.api.sale.getByCustomer(id),
        window.api.payment.getByCustomer(id),
      ]);

      if (!cust) {
        throw new Error(`Customer with ID ${id} not found`);
      }

      // Summary data – uses only fields that still exist (total_amount, amount_paid_at_sale)
      const saleEntries = sales.map((s) => ({
        id: `SALE-${s.id}`,
        date: s.sale_date,
        type: 'sale',
        description: `Sale ${s.invoice_number}`,
        debit: s.total_amount || 0,
        credit: s.amount_paid_at_sale || 0,
        reference: null,
        notes: s.notes,
      }));

      const paymentEntries = payments.map((p) => ({
        id: `PAY-${p.id}`,
        date: p.payment_date,
        type: 'payment',
        description: `Payment — ${p.payment_method.replace('_', ' ')}`,
        debit: 0,
        credit: p.amount || 0,
        reference: p.reference_number,
        notes: p.notes,
      }));

      const totalPurchases = saleEntries.reduce((s, e) => s + e.debit, 0);
      const totalPaidAtSale = saleEntries.reduce((s, e) => s + e.credit, 0);
      const totalAdditionalPayments = paymentEntries.reduce((s, e) => s + e.credit, 0);
      const totalPaid = totalPaidAtSale + totalAdditionalPayments;

      // Build unified history (the engine already handles all status/balance logic)
      const history = buildUnifiedHistory(sales || [], payments || []);

      // Replace the creation timestamp (createdAt) with the actual business date (date)
      // so the ledger shows the user‑selected transaction date.
      const historyWithBusinessDate = history.map((row) => ({
        ...row,
        createdAt: row.date,   // `date` is the sale/payment date from the engine
      }));

      setCustomer(cust);
      setUnifiedHistory(historyWithBusinessDate);
      setSummary({
        totalPurchases,
        totalPaidAtSale,
        totalAdditionalPayments,
        totalPaid,
        outstandingBalance: totalPurchases - totalPaid,
        progressPercentage: totalPurchases > 0 ? (totalPaid / totalPurchases) * 100 : 0,
      });
    } catch (err) {
      console.error('Ledger load error:', err);
      setError(err.message || 'Failed to load ledger');
    } finally {
      setIsLoading(false);
    }
  };

  const formatRs = (n) => {
    if (n === undefined || n === null) return 'Rs 0';
    return `Rs ${Number(n).toLocaleString('en-IN')}`;
  };

  if (isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-sm text-on-surface-variant">Loading ledger...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 text-error">
        <AlertCircle className="w-10 h-10" />
        <p className="text-sm font-medium">{error}</p>
        <button
          onClick={() => navigate('/customers')}
          className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold"
        >
          Back to Customers
        </button>
      </div>
    );
  }

  if (!customer || !summary) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 text-on-surface-variant">
        <User className="w-10 h-10 opacity-40" />
        <p className="text-sm">No data available</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-5 animate-in">
      {/* Header */}
      <div className="flex items-center gap-4 shrink-0">
        <button
          onClick={() => navigate('/customers')}
          className="p-2 rounded-lg hover:bg-surface-container-low transition-colors text-on-surface-variant"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Customer Ledger</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">{customer.name}</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4 shrink-0">
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4">
          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Total Purchases</p>
          <p className="text-lg font-bold font-mono-amount text-on-surface">{formatRs(summary.totalPurchases)}</p>
        </div>
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4">
          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Paid at Sale</p>
          <p className="text-lg font-bold font-mono-amount text-primary">{formatRs(summary.totalPaidAtSale)}</p>
        </div>
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4">
          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Additional Payments</p>
          <p className="text-lg font-bold font-mono-amount text-primary">{formatRs(summary.totalAdditionalPayments)}</p>
        </div>
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4">
          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Outstanding</p>
          <p className={`text-lg font-bold font-mono-amount ${summary.outstandingBalance > 0 ? 'text-error' : 'text-primary'}`}>
            {formatRs(summary.outstandingBalance)}
          </p>
        </div>
      </div>

      {/* Progress */}
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4 shrink-0">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-semibold text-on-surface">Payment Progress</span>
          <span className="text-sm font-bold text-on-surface">{summary.progressPercentage.toFixed(1)}%</span>
        </div>
        <div className="h-2 bg-surface-container-high rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all"
            style={{ width: `${Math.min(100, summary.progressPercentage)}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-xs text-on-surface-variant">
          <span>Paid: {formatRs(summary.totalPaid)}</span>
          <span>Balance: {formatRs(summary.outstandingBalance)}</span>
        </div>
      </div>

      {/* Transaction History Table – now using the shared component with business date */}
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="px-5 py-3 border-b border-outline-variant">
          <h3 className="text-sm font-bold text-on-surface flex items-center gap-2">
            <Receipt className="w-4 h-4 text-primary" />
            Transaction History
          </h3>
        </div>
        <div className="flex-1 overflow-auto p-4">
          <TransactionLedgerTable history={unifiedHistory} />
        </div>
      </div>
    </div>
  );
};

export default CustomerLedger;