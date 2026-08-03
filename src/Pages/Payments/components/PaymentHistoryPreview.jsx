import { Receipt, Banknote, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatPkr } from '../../../utils/formatters';

export const PaymentHistoryPreview = ({ history, customerId, customer }) => {
  const navigate = useNavigate();
  const recentHistory = history.slice(0, 5);

  return (
    <div className="bg-surface-container-lowest rounded-xl border border-outline-variant flex-1 flex flex-col min-h-0">
      <div className="px-5 py-3 border-b border-outline-variant flex items-center justify-between">
        <h3 className="text-sm font-bold text-on-surface flex items-center gap-2">
          <Receipt className="w-4 h-4 text-primary" />
          Recent Transactions
        </h3>
        <span className="text-[10px] text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded-full">
          Last {Math.min(recentHistory.length, 5)} of {history.length}
        </span>
      </div>

      <div className="flex-1 overflow-hidden p-4">
        <div className="space-y-3">
          {recentHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-on-surface-variant">
              <Receipt className="w-8 h-8 mb-2 opacity-40" />
              <p className="text-xs">No transactions recorded yet</p>
            </div>
          ) : (
            recentHistory.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between p-3 bg-surface-container-low rounded-lg"
              >
                {entry.ledgerEntryType === 'SALE' ? (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-secondary/10 flex items-center justify-center">
                        <Receipt className="w-4 h-4 text-secondary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-on-surface">
                          Sale — {entry.invoiceNumber ?? '—'}
                        </p>
                        <p className="text-[10px] text-on-surface-variant">
                          {entry.date
                            ? new Date(entry.date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : '—'}
                          {entry.description ? ` • ${entry.description}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold font-mono-amount text-on-surface">
                        {formatPkr(entry.invoiceAmount)}
                      </p>
                      <p className="text-[10px] text-on-surface-variant">
                        Bal: {formatPkr(entry.accountBalanceAfter)}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Banknote className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-on-surface">
                          {formatPkr(entry.amountPaid)}
                        </p>
                        <p className="text-[10px] text-on-surface-variant">
                          {entry.date
                            ? new Date(entry.date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : '—'}
                          {' • '}
                          {entry.method
                            ? entry.method
                                .replace(/_/g, ' ')
                                .replace(/\b\w/g, (l) => l.toUpperCase())
                            : '—'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-on-surface-variant">
                        Bal: {formatPkr(entry.accountBalanceAfter)}
                      </p>
                      {entry.reference && entry.reference !== '-' && (
                        <span className="text-[10px] font-mono-amount text-on-surface-variant bg-surface-container-high px-2 py-1 rounded">
                          {entry.reference}
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {history.length > 0 && (
        <div className="px-5 py-3 border-t border-outline-variant">
          <button
            onClick={() =>
              navigate(`/payments/history/${customerId}`, {
                state: { customer },
              })
            }
            className="flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
          >
            View Complete Transaction History
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};