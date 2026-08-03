import { Receipt } from 'lucide-react';
import { formatPkr } from '../../../utils/formatters';

export const UnpaidInvoicesCard = ({ sales }) => (
  <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5">
    <h3 className="text-sm font-bold text-on-surface flex items-center gap-2 mb-4">
      <Receipt className="w-4 h-4 text-secondary" />
      Unpaid Invoices ({sales.length})
    </h3>
    {sales.length === 0 ? (
      <div className="flex flex-col items-center justify-center py-6 text-on-surface-variant">
        <Receipt className="w-8 h-8 mb-2 opacity-40" />
        <p className="text-xs">No unpaid invoices. Customer balance is clear.</p>
      </div>
    ) : (
      <div className="space-y-2">
        {sales.map((sale) => {
          const totalPaid = sale.total_paid ?? sale.amount_paid_at_sale ?? 0;
          const balanceDue = sale.balance_due ?? (sale.total_amount - totalPaid);
          return (
            <div
              key={sale.id}
              className="flex items-center justify-between p-3 bg-surface-container-low rounded-lg"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-secondary/10 flex items-center justify-center">
                  <Receipt className="w-4 h-4 text-secondary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-on-surface">#{sale.invoice_number}</p>
                  <p className="text-[10px] text-on-surface-variant">
                    {new Date(sale.sale_date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}{' '}
                    • {sale.product_type} • {sale.trolley_quantity} trolleys
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-mono-amount text-on-surface">
                  {formatPkr(sale.total_amount)}
                </p>
                <p className="text-[10px] text-primary">Paid: {formatPkr(totalPaid)}</p>
                <p className="text-[10px] text-error font-semibold">Due: {formatPkr(balanceDue)}</p>
              </div>
            </div>
          );
        })}
      </div>
    )}
  </div>
);