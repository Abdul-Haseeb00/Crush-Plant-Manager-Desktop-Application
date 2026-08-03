// src/pages/InvoiceView.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, AlertCircle, X } from 'lucide-react';
import InvoiceViewComponent from '../Components/InvoiceView';

export default function InvoiceViewPage() {
  const { invoiceNumber } = useParams();
  const navigate = useNavigate();

  const [sale, setSale] = useState(null);
  const [saleItems, setSaleItems] = useState([]);
  const [payments, setPayments] = useState([]);
  const [statusKey, setStatusKey] = useState('UNPAID');
  const [status, setStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!invoiceNumber) {
      setError('No invoice number provided.');
      setIsLoading(false);
      return;
    }

    loadInvoice(invoiceNumber);
  }, [invoiceNumber]);

  const loadInvoice = async (invNum) => {
    try {
      setIsLoading(true);
      setError(null);

      const saleData = await window.api.sale.getByInvoiceNumber(invNum);
      if (!saleData) throw new Error('Invoice not found');

      // Fetch items and payments in parallel
      const [items, pmts] = await Promise.all([
        window.api.sale.getItems?.(saleData.id).catch(() => []),
        window.api.payment.getBySale?.(saleData.id).catch(() => []),
      ]);

      setSale(saleData);
      setSaleItems(items || []);
      setPayments(pmts || []);

      // Calculate status
      const totalPaid = saleData.total_paid || saleData.amount_paid_at_sale || 0;
      const totalAmt = saleData.total_amount || 0;
      const key = totalPaid >= totalAmt ? 'PAID' : totalPaid > 0 ? 'PARTIALLY_PAID' : 'UNPAID';
      setStatusKey(key);
      setStatus({
        label: key.replace('_', ' '),
        badgeClass:
          key === 'PAID' ? 'bg-green-100 text-green-800' :
          key === 'PARTIALLY_PAID' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800',
      });
    } catch (err) {
      console.error('Invoice load error:', err);
      setError(err.message || 'Failed to load invoice');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-sm text-on-surface-variant">Loading invoice...</p>
      </div>
    );
  }

  if (error || !sale) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center max-w-md px-6">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-gray-900">Invoice Not Found</h2>
          <p className="text-sm text-gray-500 mt-2">{error || 'No invoice data available.'}</p>
          <button
            onClick={() => navigate('/sales')}
            className="mt-4 flex items-center gap-2 mx-auto px-4 py-2 bg-[#006b2c] text-white text-sm font-medium rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Sales
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-5 animate-in">
      {/* Page header with back/close buttons */}
      <div className="flex items-center justify-between shrink-0 px-6 pt-5">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/sales')}
            className="p-2 rounded-lg hover:bg-surface-container-low transition-colors text-on-surface-variant"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Invoice</h1>
            <p className="text-sm text-on-surface-variant mt-0.5">{sale.invoice_number}</p>
          </div>
        </div>
        <button
          onClick={() => navigate('/sales')}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-90 transition-all"
        >
          <X className="w-4 h-4" />
          Close
        </button>
      </div>

      {/* The presentational invoice (not print‑hidden here) */}
      <div className="flex-1 overflow-auto px-6 pb-6">
        <div className="max-w-3xl mx-auto">
          <InvoiceViewComponent
            sale={sale}
            saleItems={saleItems}
            payments={payments}
            status={status}
            statusKey={statusKey}
          />
        </div>
      </div>
    </div>
  );
}