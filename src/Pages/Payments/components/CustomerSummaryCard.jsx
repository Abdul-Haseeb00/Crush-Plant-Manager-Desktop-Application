import { formatPkr } from '../../../utils/formatters';

export const CustomerSummaryCard = ({ customer, customerBalance }) => {
  const totalSales = customerBalance?.totalSalesAmount ?? customer?.totalPurchases ?? 0;
  const totalPaid = customerBalance?.totalPaid ?? customer?.totalPaid ?? 0;
  const outstanding = customerBalance?.outstandingBalance ?? customer?.balance ?? 0;
  const recovery = totalSales > 0 ? ((totalPaid / totalSales) * 100).toFixed(1) : '0.0';

  return (
    <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
          {customer?.name
            ?.split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2)}
        </div>
        <div>
          <h3 className="font-bold text-on-surface">{customer?.name}</h3>
          <p className="text-xs text-on-surface-variant">{customer?.phone}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="text-center p-3 bg-surface-container-low rounded-lg">
          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Purchases</p>
          <p className="text-sm font-bold font-mono-amount text-on-surface">{formatPkr(totalSales)}</p>
        </div>
        <div className="text-center p-3 bg-surface-container-low rounded-lg">
          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Paid</p>
          <p className="text-sm font-bold font-mono-amount text-primary">{formatPkr(totalPaid)}</p>
        </div>
        <div className="text-center p-3 bg-surface-container-low rounded-lg">
          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Balance</p>
          <p className="text-sm font-bold font-mono-amount text-error">{formatPkr(outstanding)}</p>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-xs">
          <span className="text-on-surface-variant">Recovery</span>
          <span className="font-semibold text-on-surface">{recovery}%</span>
        </div>
        <div className="h-2 bg-surface-container-high rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all"
            style={{
              width: `${totalSales > 0 ? Math.min(100, (totalPaid / totalSales) * 100) : 0}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
};