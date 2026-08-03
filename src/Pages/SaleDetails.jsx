// src/pages/SaleDetails.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Receipt,
  User,
  Phone,
  MapPin,
  Truck,
  Wallet,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  Printer,
  Calendar,
  CreditCard,
  Banknote,
  Landmark,
  CircleDollarSign,
} from 'lucide-react';
import InvoiceView from '../Components/InvoiceView';

const STATUS_MAP = {
  PAID: {
    label: 'Paid',
    className: 'bg-green-50 text-green-700 border-green-200',
    icon: CheckCircle2,
    progressColor: 'bg-green-600',
    badgeClass: 'bg-green-100 text-green-800',
  },
  PARTIALLY_PAID: {
    label: 'Partially Paid',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
    progressColor: 'bg-amber-500',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  UNPAID: {
    label: 'Unpaid',
    className: 'bg-red-50 text-red-700 border-red-200',
    icon: AlertCircle,
    progressColor: 'bg-red-500',
    badgeClass: 'bg-red-100 text-red-800',
  },
};

const METHOD_ICONS = {
  cash: Banknote,
  bank_transfer: Landmark,
  cheque: CreditCard,
};

const METHOD_LABELS = {
  cash: 'Cash',
  bank_transfer: 'Bank Transfer',
  cheque: 'Cheque',
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
};

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

/**
 * Build a compact thermal receipt HTML string.
 * Designed for 72mm thermal printers – clean, monospaced, simple.
 */
function buildThermalHtml(sale, saleItems, payments) {
  const totalAmt = sale.total_amount || 0;
  const totalPaid = sale.total_paid || sale.amount_paid_at_sale || 0;
  const balanceDue = sale.balance_due ?? (totalAmt - totalPaid);

  return `
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body {
          font-family: 'Courier New', monospace;
          font-size: 10px;
          width: 72mm;
          margin: 0 auto;
          padding: 2mm;
          color: #000;
          background: #fff;
        }
        .center { text-align: center; }
        .right { text-align: right; }
        .bold { font-weight: bold; }
        .line { border-top: 1px dashed #000; margin: 4px 0; }
        table { width: 100%; border-collapse: collapse; }
        td, th { padding: 2px 4px; text-align: left; }
        .total-row td { font-weight: bold; }
        .footer { text-align: center; margin-top: 8px; font-size: 9px; }
        .company { font-size: 14px; font-weight: bold; }
        .invoice-meta { margin: 6px 0; }
      </style>
    </head>
    <body>
      <div class="center company">CrushPlant Pro</div>
      <div class="center">Haripur</div>
      <div class="center">+92 305 5689696</div>
      <div class="line"></div>

      <div class="invoice-meta">
        <div>Invoice: ${sale.invoice_number}</div>
        <div>Date: ${formatDate(sale.business_date || sale.sale_date)}</div>
        <div>Customer: ${sale.customer_name}</div>
        ${sale.customer_phone ? `<div>Phone: ${sale.customer_phone}</div>` : ''}
      </div>
      <div class="line"></div>

      <table>
        <thead>
          <tr>
            <th>Item</th><th class="right">Qty</th><th class="right">Price</th><th class="right">Total</th>
          </tr>
        </thead>
        <tbody>
          ${saleItems.map(item => `
            <tr>
              <td>${item.product_name}</td>
              <td class="right">${item.quantity}</td>
              <td class="right">${formatCurrency(item.price_per_product)}</td>
              <td class="right">${formatCurrency(item.line_total)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div class="line"></div>
      <table>
        <tr><td>Grand Total</td><td class="right bold">${formatCurrency(totalAmt)}</td></tr>
        <tr><td>Paid</td><td class="right">${formatCurrency(totalPaid)}</td></tr>
        <tr><td>Balance</td><td class="right">${formatCurrency(balanceDue)}</td></tr>
      </table>

      ${payments.length > 0 ? `
        <div class="line"></div>
        <div class="bold">Payment History:</div>
        ${payments.map(p => `
          <div>${formatDate(p.payment_date)} - ${METHOD_LABELS[p.payment_method] || p.payment_method}: ${formatCurrency(p.amount_allocated_to_sale || p.amount)}</div>
        `).join('')}
      ` : ''}

      <div class="footer">
        <div>Thank you for your business!</div>
        <div>Generated on ${new Date().toLocaleDateString('en-PK')}</div>
      </div>
    </body>
    </html>
  `;
}

export default function SaleDetails() {
  const { saleId } = useParams();
  const navigate = useNavigate();
  const [sale, setSale] = useState(null);
  const [payments, setPayments] = useState([]);
  const [saleItems, setSaleItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [printing, setPrinting] = useState(false);
  const [savingPdf, setSavingPdf] = useState(false);

  useEffect(() => {
    loadSale();
  }, [saleId]);

  const loadSale = async () => {
    if (!saleId || saleId === 'undefined' || saleId === 'null') {
      setError('Invalid sale ID. No sale selected.');
      setLoading(false);
      return;
    }

    const numericId = Number(saleId);
    if (isNaN(numericId) || numericId <= 0) {
      setError(`Invalid sale ID: "${saleId}"`);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [saleData, paymentData, itemsData] = await Promise.all([
        window.api.sale.getById(numericId),
        window.api.payment.getBySale(numericId).catch(() => []),
        window.api.sale.getItems?.(numericId).catch(() => [])
      ]);

      setSale(saleData);
      setPayments(paymentData || []);
      setSaleItems(itemsData || []);
    } catch (err) {
      console.error('Failed to load sale:', err);
      setError(err.message || 'Failed to load sale details');
    } finally {
      setLoading(false);
    }
  };

  // ── Thermal Print Handler (auto dev/prod) ──
  const handleThermalPrint = async () => {
    if (!sale) return;
    setPrinting(true);
    try {
      const html = buildThermalHtml(sale, saleItems, payments);
      if (window.api.thermalPrint) {
        await window.api.thermalPrint(html);
      } else {
        // Fallback: open in a new window and trigger browser print
        const printWindow = window.open('', '_blank', 'width=300,height=400');
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.print();
        printWindow.close();
      }
    } catch (err) {
      console.error('Thermal print failed:', err);
    } finally {
      setPrinting(false);
    }
  };

  // ── Save as PDF Handler ──
  const handleSavePdf = async () => {
    if (!sale) return;
    setSavingPdf(true);
    try {
      const html = buildThermalHtml(sale, saleItems, payments);
      if (window.api.thermalPrintPdf) {
        const result = await window.api.thermalPrintPdf(html);
        if (result.success) {
          alert(`PDF saved to:\n${result.path}`);
        } else {
          alert('Failed to generate PDF.');
        }
      } else {
        alert('PDF generation not available.');
      }
    } catch (err) {
      console.error('Save PDF failed:', err);
    } finally {
      setSavingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-8 h-8 border-[3px] border-[#006b2c]/20 border-t-[#006b2c] rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !sale) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center max-w-md px-6">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-gray-900">{error || 'Sale not found'}</h2>
          <p className="text-sm text-gray-500 mt-2">
            The sale ID in the URL may be missing or invalid.
          </p>
          <button
            onClick={() => navigate('/sales')}
            className="mt-4 flex items-center gap-2 mx-auto px-4 py-2 bg-[#006b2c] text-white text-sm font-medium rounded-lg hover:bg-[#005a25] active:scale-95 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Sales
          </button>
        </div>
      </div>
    );
  }

  const totalPaid = sale.total_paid || sale.amount_paid_at_sale || 0;
  const totalAmt = sale.total_amount || 0;
  const balanceDue = sale.balance_due || (totalAmt - totalPaid);
  const progress = totalAmt > 0 ? Math.min(100, Math.round((totalPaid / totalAmt) * 100)) : 0;

  const statusKey = sale.calculated_status ||
    (totalPaid >= totalAmt ? 'PAID' : totalPaid > 0 ? 'PARTIALLY_PAID' : 'UNPAID');

  const status = STATUS_MAP[statusKey] || STATUS_MAP.UNPAID;
  const StatusIcon = status.icon;

  const hasItems = saleItems && saleItems.length > 0;

  // Count of initial payment + subsequent payments
  const totalPaymentEntries = (sale.amount_paid_at_sale > 0 ? 1 : 0) + payments.length;

  return (
    <div className="h-full flex flex-col bg-[#f8faf9] overflow-auto">
      {/* Header */}
      <div className="px-6 pt-5 pb-4 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/sales')}
              className="p-2 text-gray-500 hover:text-[#006b2c] hover:bg-[#006b2c]/10 rounded-lg transition-all"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-semibold text-gray-900 tracking-tight">
                  Invoice #{sale.invoice_number}
                </h1>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${status.className}`}>
                  <StatusIcon className="w-3.5 h-3.5" />
                  {status.label}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-0.5">
                Issued on {formatDate(sale.business_date || sale.sale_date)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Print Invoice – thermal print (silent or preview) */}
            <button
              onClick={handleThermalPrint}
              disabled={printing}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 active:scale-95 transition-all"
            >
              {printing ? (
                <div className="w-4 h-4 border-2 border-gray-400 border-t-gray-700 rounded-full animate-spin" />
              ) : (
                <Printer className="w-4 h-4" />
              )}
              {printing ? 'Printing...' : 'Print Invoice'}
            </button>

            {/* Save as PDF – direct PDF generation */}
            <button
              onClick={handleSavePdf}
              disabled={savingPdf}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 active:scale-95 transition-all"
            >
              {savingPdf ? (
                <div className="w-4 h-4 border-2 border-gray-400 border-t-gray-700 rounded-full animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              {savingPdf ? 'Saving...' : 'Save as PDF'}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-6 pb-6 space-y-4">
        {/* Summary Cards */}
        <div className="grid grid-cols-4 gap-4">
          <SummaryCard
            icon={CircleDollarSign}
            label="Grand Total"
            value={formatCurrency(totalAmt)}
            color="text-gray-900"
            bg="bg-white"
          />
          <SummaryCard
            icon={CheckCircle2}
            label="Total Paid"
            value={formatCurrency(totalPaid)}
            color="text-green-700"
            bg="bg-green-50/50"
          />
          <SummaryCard
            icon={Clock}
            label="Remaining Balance"
            value={formatCurrency(balanceDue)}
            color={balanceDue > 0 ? 'text-red-600' : 'text-green-700'}
            bg={balanceDue > 0 ? 'bg-red-50/50' : 'bg-green-50/50'}
          />
          <SummaryCard
            icon={Calendar}
            label="Invoice Date"
            value={formatDate(sale.business_date || sale.sale_date)}
            color="text-gray-700"
            bg="bg-white"
          />
        </div>

        {/* Payment Progress */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">
              Payment Progress
            </h3>
            <span className={`text-xs font-bold px-2 py-1 rounded-full ${status.badgeClass}`}>
              {progress}%
            </span>
          </div>
          <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full ${status.progressColor} transition-all duration-500 rounded-full`}
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between mt-2 text-sm">
            <span className="text-gray-500">
              Paid: <span className="font-medium text-gray-900">{formatCurrency(totalPaid)}</span>
            </span>
            <span className="text-gray-500">
              Remaining: <span className="font-medium text-gray-900">{formatCurrency(balanceDue)}</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {/* Customer Card */}
          <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <User className="w-4 h-4 text-[#006b2c]" />
              <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Customer</h3>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-500 mb-0.5">Name</p>
                <p className="text-sm font-medium text-gray-900">{sale.customer_name}</p>
              </div>
              {sale.customer_phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-gray-400" />
                  <p className="text-sm text-gray-600">{sale.customer_phone}</p>
                </div>
              )}
              {sale.customer_site_name && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  <p className="text-sm text-gray-600">{sale.customer_site_name}</p>
                </div>
              )}
              {sale.customer_address && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  <p className="text-sm text-gray-600">{sale.customer_address}</p>
                </div>
              )}
            </div>
          </div>

          {/* Invoice Items */}
          <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <Truck className="w-4 h-4 text-[#006b2c]" />
              <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Invoice Items</h3>
            </div>

            {hasItems ? (
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="pb-2 text-xs font-semibold text-gray-500 uppercase">Product</th>
                    <th className="pb-2 text-xs font-semibold text-gray-500 uppercase text-right">Qty</th>
                    <th className="pb-2 text-xs font-semibold text-gray-500 uppercase text-right">Price / Unit</th>
                    <th className="pb-2 text-xs font-semibold text-gray-500 uppercase text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {saleItems.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 text-sm text-gray-900">{item.product_name}</td>
                      <td className="py-2 text-sm text-gray-600 text-right">{item.quantity}</td>
                      <td className="py-2 text-sm text-gray-600 text-right">
                        {formatCurrency(item.price_per_product)}
                      </td>
                      <td className="py-2 text-sm font-medium text-gray-900 text-right">
                        {formatCurrency(item.line_total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-gray-500">No item details available.</p>
            )}
          </div>
        </div>

        {/* Payment History */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Wallet className="w-4 h-4 text-[#006b2c]" />
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">
              Payment History ({totalPaymentEntries})
            </h3>
          </div>

          {totalPaymentEntries === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <Receipt className="w-8 h-8 mb-2" />
              <p className="text-sm">No payments recorded for this invoice.</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-gray-200">
              <table className="w-full text-left">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Method</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Amount</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Receipt #</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">

                  {/* Synthetic row for initial payment at sale */}
                  {sale.amount_paid_at_sale > 0 && (
                    <tr className="bg-green-50/30">
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                        {formatDate(sale.business_date || sale.sale_date)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 text-sm text-gray-700">
                          <CircleDollarSign className="w-3.5 h-3.5 text-[#006b2c]" />
                          Paid at Sale
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900 text-right">
                        {formatCurrency(sale.amount_paid_at_sale)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        —
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500 max-w-xs truncate">
                        Initial payment
                      </td>
                    </tr>
                  )}

                  {/* Real payment records */}
                  {payments.map((payment) => {
                    const MethodIcon = METHOD_ICONS[payment.payment_method] || CreditCard;
                    return (
                      <tr key={payment.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                          {formatDate(payment.payment_date)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 text-sm text-gray-700">
                            <MethodIcon className="w-3.5 h-3.5 text-gray-400" />
                            {METHOD_LABELS[payment.payment_method] || payment.payment_method}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900 text-right">
                          {formatCurrency(payment.amount_allocated_to_sale || payment.payment_amount || payment.amount)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {payment.reference_number || '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500 max-w-xs truncate">
                          {payment.notes || '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Notes */}
        {sale.notes && (
          <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="w-4 h-4 text-gray-400" />
              <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Notes</h3>
            </div>
            <p className="text-sm text-gray-600 leading-relaxed">{sale.notes}</p>
          </div>
        )}
      </div>

      {/* Print-Only Invoice Section (kept for standard browser printing) */}
      <div className="hidden print:block print:p-8">
        <InvoiceView
          sale={sale}
          saleItems={saleItems}
          payments={payments}
          status={status}
          statusKey={statusKey}
        />
      </div>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, color, bg }) {
  return (
    <div className={`${bg} border border-gray-200 rounded-xl p-5 shadow-sm`}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 text-gray-400" />
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{label}</span>
      </div>
      <p className={`text-lg font-bold tracking-tight ${color}`}>{value}</p>
    </div>
  );
}