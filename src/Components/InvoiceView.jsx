// src/components/InvoiceView.jsx
import {
  Receipt,
  Phone,
  MapPin,
} from 'lucide-react';

const company = {
  name: 'CrushPlant Pro',
  address: 'Main Industrial Road, Sector 7',
  city: 'Karachi, Sindh',
  phone: '+92 300 1234567',
  email: 'info@crushplant.com',
};

const formatCurrency = (amount) => {
  if (amount === undefined || amount === null) return 'Rs 0';
  return `Rs ${Number(amount).toLocaleString('en-IN')}`;
};

const formatDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getStatusBadge = (statusKey) => {
  const styles = {
    PAID: 'bg-primary/10 text-primary border-primary/20',
    PARTIALLY_PAID: 'bg-secondary/10 text-secondary border-secondary/20',
    UNPAID: 'bg-error/10 text-error border-error/20',
  };
  const label = (statusKey || 'UNPAID').replace('_', ' ');
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-tight border ${styles[statusKey] || styles.UNPAID}`}>
      {label}
    </span>
  );
};

/**
 * InvoiceView – pure presentational print‑optimised invoice
 *
 * Props:
 *   sale        – sale object (customer, dates, amounts)
 *   saleItems   – array of line items (product_name, quantity, price_per_product, line_total)
 *   payments    – array of payment objects (payment_date, amount, etc.)
 *   status      – resolved status object from SaleDetails (label, badgeClass)
 *   statusKey   – raw status string (PAID, PARTIALLY_PAID, UNPAID)
 */
export default function InvoiceView({ sale, saleItems, payments, status, statusKey }) {
  const totalAmt = sale?.total_amount || 0;
  const totalPaid = sale?.total_paid || sale?.amount_paid_at_sale || 0;
  const balanceDue = sale?.balance_due ?? (totalAmt - totalPaid);

  return (
    <div className="print-invoice">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-invoice, .print-invoice * { visibility: visible; }
          .print-invoice { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>

      <div className="max-w-3xl mx-auto p-10">
        {/* Company Header */}
        <div className="flex justify-between items-start mb-8 pb-6 border-b-2 border-primary">
          <div>
            <h2 className="text-2xl font-bold text-primary">{company.name}</h2>
            <div className="mt-2 space-y-1 text-sm text-on-surface-variant">
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> {company.address}, {company.city}
              </p>
              <p className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" /> {company.phone}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-lg">
              <Receipt className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold text-primary">TAX INVOICE</span>
            </div>
          </div>
        </div>

        {/* Invoice Meta + Customer */}
        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-2">
              Bill To
            </p>
            <h3 className="text-lg font-bold text-on-surface">{sale.customer_name}</h3>
            <div className="mt-1 space-y-0.5 text-sm text-on-surface-variant">
              {sale.customer_phone && <p>{sale.customer_phone}</p>}
              {sale.customer_site_name && <p>{sale.customer_site_name}</p>}
              {sale.customer_address && <p>{sale.customer_address}</p>}
            </div>
          </div>
          <div className="text-right">
            <div className="space-y-2">
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  Invoice Number
                </p>
                <p className="text-lg font-bold font-mono-amount text-primary">
                  {sale.invoice_number}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  Invoice Date
                </p>
                <p className="text-sm font-semibold text-on-surface">
                  {formatDate(sale.invoice_date || sale.sale_date)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  Status
                </p>
                <div className="mt-1">{getStatusBadge(statusKey)}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Items Table (normalised saleItems) */}
        <div className="mb-8">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-on-surface">
                <th className="py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Item</th>
                <th className="py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider text-center">Qty</th>
                <th className="py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider text-right">Rate</th>
                <th className="py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40">
              {saleItems && saleItems.length > 0 ? (
                saleItems.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3">
                      <p className="font-semibold text-on-surface">{item.product_name}</p>
                      <p className="text-xs text-on-surface-variant">Crush Plant Material</p>
                    </td>
                    <td className="py-3 text-center font-mono-amount text-on-surface">{item.quantity}</td>
                    <td className="py-3 text-right font-mono-amount text-on-surface">
                      {formatCurrency(item.price_per_product)}
                    </td>
                    <td className="py-3 text-right font-bold font-mono-amount text-on-surface">
                      {formatCurrency(item.line_total)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-sm text-on-surface-variant">
                    No items found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Totals & Payment Summary */}
        <div className="flex justify-end mb-8">
          <div className="w-72 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-on-surface-variant">Subtotal</span>
              <span className="font-mono-amount font-semibold text-on-surface">
                {formatCurrency(totalAmt - (sale?.trolley_rent || 0))}
              </span>
            </div>
            {sale?.trolley_rent > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-on-surface-variant">Trolley Rent</span>
                <span className="font-mono-amount font-semibold text-on-surface">
                  {formatCurrency(sale.trolley_rent)}
                </span>
              </div>
            )}
            <div className="h-px bg-outline-variant/50" />
            <div className="flex justify-between">
              <span className="font-bold text-on-surface">Grand Total</span>
              <span className="text-lg font-bold font-mono-amount text-primary">
                {formatCurrency(totalAmt)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-primary">Amount Paid</span>
              <span className="font-mono-amount font-semibold text-primary">
                {formatCurrency(totalPaid)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-error">Outstanding Balance</span>
              <span className="font-mono-amount font-bold text-error">
                {formatCurrency(balanceDue)}
              </span>
            </div>

            {/* Payment breakdown (if any additional payments beyond paid at sale) */}
            {payments && payments.length > 0 && (
              <div className="mt-3 pt-3 border-t border-outline-variant/50">
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Payment Details
                </p>
                {payments.map((p, i) => (
                  <div key={p.id} className="flex justify-between text-sm">
                    <span className="text-on-surface-variant">
                      Payment {i + 1} ({formatDate(p.payment_date)})
                    </span>
                    <span className="font-mono-amount font-semibold text-green-700">
                      +{formatCurrency(p.amount_allocated_to_sale || p.payment_amount || p.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-outline-variant/50 text-center text-xs text-on-surface-variant">
          <p className="font-medium">Thank you for your business.</p>
          <p className="mt-2 leading-relaxed max-w-xl mx-auto">
            This is a computer-generated invoice and does not require a physical signature. Every reasonable effort has been made to ensure the accuracy of the information contained herein. However, inadvertent errors or omissions may occur. If you identify any discrepancy, please contact the company promptly for verification and necessary corrections.
          </p>
          <p className="mt-2 text-[10px] text-on-surface-variant/60">
            Generated on {new Date().toLocaleDateString('en-PK')}
          </p>
        </div>
      </div>
    </div>
  );
}