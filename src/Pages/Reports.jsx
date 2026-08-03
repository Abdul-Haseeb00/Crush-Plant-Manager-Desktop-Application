// src/pages/Reports.jsx
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Download,
  FileText,
  Receipt,
  Users,
  Wallet,
  Banknote,
  AlertCircle,
  CheckCircle2,
  Clock,
  Search,
  ArrowUpDown,
  Loader2,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import { useDialog } from '../hooks/useDialog';
import { SuccessDialog } from '../components/SuccessDialog';

const STATUS_CONFIG = {
  PAID: { label: 'Paid', className: 'bg-green-50 text-green-700 border-green-200', icon: CheckCircle2 },
  'PARTIALLY PAID': { label: 'Partial', className: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock },
  UNPAID: { label: 'Unpaid', className: 'bg-red-50 text-red-700 border-red-200', icon: AlertCircle },
};

const formatPkr = (amount) => {
  if (amount === undefined || amount === null || isNaN(amount)) return 'PKR 0';
  return `PKR ${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getPeriodLabel = (period) => {
  const labels = {
    daily: 'Today',
    weekly: 'This Week',
    monthly: 'This Month',
    yearly: 'This Year',
    customMonth: 'Custom Month',
    customRange: 'Custom Range',
  };
  return labels[period] || 'Period';
};

const Reports = () => {
  const [period, setPeriod] = useState('daily');
  const [customYear, setCustomYear] = useState(new Date().getFullYear());
  const [customMonth, setCustomMonth] = useState(new Date().getMonth()); // 0-based
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Report data
  const [summary, setSummary] = useState(null);
  const [sales, setSales] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [outstanding, setOutstanding] = useState([]);

  // Table state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortConfig, setSortConfig] = useState({ key: 'sale_date', direction: 'desc' });
  const [exporting, setExporting] = useState(false);

  // Dialog for export success
  const successDialog = useDialog();

  const periods = [
    { id: 'daily', label: 'Daily' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'monthly', label: 'Monthly' },
    { id: 'yearly', label: 'Yearly' },
    { id: 'customMonth', label: 'Custom Month' },
    { id: 'customRange', label: 'Custom Range' },
  ];

  const buildOptions = useCallback(() => {
    const opts = { period };
    if (period === 'customMonth') {
      opts.year = customYear;
      opts.month = customMonth;  // 0-based (January = 0)
    } else if (period === 'customRange') {
      opts.startDate = customStartDate || new Date().toISOString().split('T')[0];
      opts.endDate = customEndDate || new Date().toISOString().split('T')[0];
    }
    return opts;
  }, [period, customYear, customMonth, customStartDate, customEndDate]);

  const loadReportData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const opts = buildOptions();
      const [summaryData, salesData, paymentsData, expensesData, outstandingData] = await Promise.all([
        window.api.report.getDashboardSummary(opts),
        window.api.report.getSalesReport(opts),
        window.api.report.getPaymentsReport(opts),
        window.api.report.getExpensesReport(opts),
        window.api.report.getOutstandingReport(),
      ]);
      setSummary(summaryData);
      setSales(salesData || []);
      setPayments(paymentsData || []);
      setExpenses(expensesData || []);
      setOutstanding(outstandingData || []);
    } catch (err) {
      console.error('Failed to load report data:', err);
      setError(err.message || 'Failed to load report data');
    } finally {
      setLoading(false);
    }
  }, [buildOptions]);

  useEffect(() => {
    loadReportData();
  }, [loadReportData]);

  const handleSort = (key) => {
    setSortConfig((current) => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
  };

  const hasActiveFilters = searchQuery || statusFilter !== 'ALL';

  // Filtered and sorted sales
  const filteredSales = useMemo(() => {
    let result = [...sales];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (s) =>
          s.customer_name?.toLowerCase().includes(q) ||
          s.invoice_number?.toLowerCase().includes(q) ||
          s.product_type?.toLowerCase().includes(q)
      );
    }

    if (statusFilter !== 'ALL') {
      result = result.filter((s) => {
        const status = s.calculated_status || s.invoice_status || 'UNPAID';
        return status === statusFilter;
      });
    }

    result.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];

      if (sortConfig.key === 'sale_date' || sortConfig.key === 'invoice_date') {
        aVal = new Date(aVal || a.sale_date).getTime();
        bVal = new Date(bVal || b.sale_date).getTime();
      } else if (
        sortConfig.key === 'total_amount' ||
        sortConfig.key === 'balance_due' ||
        sortConfig.key === 'trolley_quantity'
      ) {
        aVal = Number(aVal) || 0;
        bVal = Number(bVal) || 0;
      } else if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }

      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [sales, searchQuery, statusFilter, sortConfig]);

  // Status counts
  const statusCounts = useMemo(() => {
    const counts = { ALL: sales.length, PAID: 0, 'PARTIALLY PAID': 0, UNPAID: 0 };
    sales.forEach((s) => {
      const status = s.calculated_status || s.invoice_status || 'UNPAID';
      if (counts[status] !== undefined) counts[status]++;
    });
    return counts;
  }, [sales]);

  // KPI metrics
  const metrics = useMemo(() => {
    if (!summary) return [];

    const getTrendIcon = (change) => {
      if (change === null || change === undefined) return null;
      if (change > 0) return <TrendingUp className="w-3 h-3" />;
      if (change < 0) return <TrendingDown className="w-3 h-3" />;
      return null;
    };

    const formatChange = (change) => {
      if (change === null || change === undefined) return null;
      const sign = change > 0 ? '+' : '';
      return `${sign}${change.toFixed(1)}%`;
    };

    return [
      {
        label: 'Total Sales',
        value: formatPkr(summary.totalSales),
        change: formatChange(summary.trends?.salesChange),
        trendIcon: getTrendIcon(summary.trends?.salesChange),
        icon: Receipt,
        iconBg: 'bg-primary/10',
        iconColor: 'text-primary',
        accent: 'border-primary',
      },
      {
        label: 'Total Payments',
        value: formatPkr(summary.totalPayments),
        change: formatChange(summary.trends?.paymentsChange),
        trendIcon: getTrendIcon(summary.trends?.paymentsChange),
        icon: Banknote,
        iconBg: 'bg-green-50',
        iconColor: 'text-green-600',
        accent: 'border-green-500',
      },
      {
        label: 'Outstanding',
        value: formatPkr(summary.outstandingBalance),
        sub: `${summary.activeCustomers} active customers`,
        icon: Wallet,
        iconBg: 'bg-red-50',
        iconColor: 'text-red-600',
        accent: 'border-red-500',
      },
      {
        label: 'Total Expenses',
        value: formatPkr(summary.totalExpenses),
        change: formatChange(summary.trends?.expensesChange),
        trendIcon: getTrendIcon(summary.trends?.expensesChange),
        icon: Receipt,
        iconBg: 'bg-amber-50',
        iconColor: 'text-amber-600',
        accent: 'border-amber-500',
      },
      {
        label: 'Invoices',
        value: String(summary.invoiceCount),
        sub: `${Number(summary.totalTrolleys).toLocaleString('en-IN')} trolleys`,
        icon: FileText,
        iconBg: 'bg-primary/10',
        iconColor: 'text-primary',
        accent: 'border-primary',
      },
      {
        label: 'Customers',
        value: String(summary.activeCustomers),
        sub: 'With sales in period',
        icon: Users,
        iconBg: 'bg-secondary/10',
        iconColor: 'text-secondary',
        accent: 'border-secondary',
      },
    ];
  }, [summary]);

  const handleExport = async () => {
    try {
      setExporting(true);
      const filePath = await window.api.exportToExcel({
        summary,
        sales,
        payments,
        expenses,
        outstanding,
        period,
      });
      successDialog.open();
    } catch (err) {
      console.error('Export failed:', err);
      setError('Failed to export report: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  const getStatusBadge = (status) => {
    const config = STATUS_CONFIG[status] || STATUS_CONFIG.UNPAID;
    const StatusIcon = config.icon;
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${config.className}`}
      >
        <StatusIcon className="w-3 h-3" />
        {config.label}
      </span>
    );
  };

  const SortIcon = ({ columnKey }) => {
    if (sortConfig.key !== columnKey) {
      return <ArrowUpDown className="w-3 h-3 text-on-surface-variant/30" />;
    }
    return sortConfig.direction === 'asc' ? (
      <ChevronUp className="w-3 h-3 text-primary" />
    ) : (
      <ChevronDown className="w-3 h-3 text-primary" />
    );
  };

  if (loading && !summary) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-sm text-on-surface-variant">Loading reports…</p>
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3">
        <AlertCircle className="w-10 h-10 text-error" />
        <p className="text-sm text-error font-medium">{error}</p>
        <button
          onClick={loadReportData}
          className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-medium hover:opacity-90 active:scale-95 transition-all"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-6 animate-in overflow-hidden">
      {/* ── Header ── */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Reports</h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Financial and operational analytics — {getPeriodLabel(period)}
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={exporting || loading}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded-lg text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {exporting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          {exporting ? 'Exporting…' : 'Export Excel'}
        </button>
      </div>

      {/* ── Period Selector ── */}
      <div className="shrink-0 flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center bg-surface-container-low rounded-lg p-1 border border-outline-variant">
          {periods.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={[
                'px-5 py-2 text-sm font-semibold rounded-md transition-all',
                period === p.id
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface',
              ].join(' ')}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Custom Month inputs */}
        {period === 'customMonth' && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={2000}
              max={2100}
              value={customYear}
              onChange={(e) => setCustomYear(Number(e.target.value))}
              className="w-20 px-2 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
              placeholder="Year"
            />
            <select
              value={customMonth}
              onChange={(e) => setCustomMonth(Number(e.target.value))}
              className="px-2 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i}>
                  {new Date(2000, i, 1).toLocaleString('en-US', { month: 'long' })}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Custom Range inputs */}
        {period === 'customRange' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="px-2 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
            />
            <span className="text-xs text-on-surface-variant">to</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="px-2 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
            />
          </div>
        )}
      </div>

      {/* ── KPI Metrics ── */}
      <div className="grid grid-cols-3 gap-4 shrink-0">
        {metrics.map((metric, index) => (
          <div
            key={index}
            className={`bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant border-l-4 ${metric.accent} shadow-sm hover:shadow-md transition-all duration-200`}
          >
            <div className="flex items-start justify-between mb-5">
              <div
                className={`w-10 h-10 rounded-xl ${metric.iconBg} flex items-center justify-center`}
              >
                <metric.icon className={`w-5 h-5 ${metric.iconColor}`} />
              </div>
              {metric.trendIcon && metric.change && (
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant text-xs font-semibold">
                  {metric.trendIcon}
                  <span className={metric.change.startsWith('+') ? 'text-primary' : 'text-error'}>
                    {metric.change}
                  </span>
                </div>
              )}
            </div>
            <p className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
              {metric.label}
            </p>
            <p className="text-2xl font-bold font-mono-amount text-on-surface tracking-tight leading-none mt-2">
              {metric.value}
            </p>
            {metric.sub && (
              <p className="text-xs text-on-surface-variant mt-2">{metric.sub}</p>
            )}
          </div>
        ))}
      </div>

      {/* ── Sales Transaction Table ── */}
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden flex-1 flex flex-col min-h-0">
        {/* Table Toolbar */}
        <div className="px-5 py-3.5 border-b border-outline-variant flex items-center justify-between bg-white/50 shrink-0">
          <h3 className="text-sm font-bold text-on-surface flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            Sales Ledger
            <span className="text-xs font-normal text-on-surface-variant">
              ({filteredSales.length} of {sales.length} invoices)
            </span>
          </h3>
          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-on-surface-variant" />
              <input
                type="text"
                placeholder="Search invoices…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-8 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary w-52 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-0.5 bg-surface-container-low rounded-lg p-0.5 border border-outline-variant">
              {[
                { key: 'ALL', label: 'All' },
                { key: 'PAID', label: 'Paid' },
                { key: 'PARTIALLY PAID', label: 'Partial' },
                { key: 'UNPAID', label: 'Unpaid' },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setStatusFilter(key)}
                  className={`px-3 py-1.5 rounded-md text-[11px] font-semibold transition-all whitespace-nowrap ${
                    statusFilter === key
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {label}
                  <span
                    className={`ml-1 text-[10px] ${
                      statusFilter === key ? 'text-on-primary/70' : 'text-on-surface-variant/50'
                    }`}
                  >
                    {statusCounts[key] || 0}
                  </span>
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-xs text-on-surface-variant hover:text-primary transition-colors font-medium"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
            </div>
          ) : filteredSales.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-on-surface-variant">
              <Receipt className="w-10 h-10 mb-3 opacity-40" />
              <p className="text-sm font-medium">
                {hasActiveFilters ? 'No matching invoices found' : 'No sales in this period'}
              </p>
              <p className="text-xs mt-1">
                {hasActiveFilters ? 'Try adjusting your search or filters' : 'Record a sale to see data here'}
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low sticky top-0 z-10">
                <tr>
                  {[
                    { key: 'invoice_number', label: 'Invoice', align: 'left', w: 'w-[120px]' },
                    { key: 'sale_date', label: 'Date', align: 'left', w: 'w-[100px]' },
                    { key: 'customer_name', label: 'Customer', align: 'left', w: 'w-[180px]' },
                    { key: 'product_type', label: 'Product', align: 'left', w: 'w-[160px]' },
                    { key: 'trolley_quantity', label: 'Trolleys', align: 'right', w: 'w-[80px]' },
                    { key: 'total_amount', label: 'Amount', align: 'right', w: 'w-[120px]' },
                    { key: 'total_paid', label: 'Paid', align: 'right', w: 'w-[120px]' },
                    { key: 'balance_due', label: 'Balance', align: 'right', w: 'w-[120px]' },
                    { key: 'calculated_status', label: 'Status', align: 'center', w: 'w-[100px]' },
                  ].map(({ key, label, align, w }) => (
                    <th
                      key={key}
                      onClick={() => handleSort(key)}
                      className={`px-4 py-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider cursor-pointer hover:text-on-surface select-none transition-colors ${w} ${
                        align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'
                      }`}
                    >
                      <div
                        className={`flex items-center gap-1 ${
                          align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : ''
                        }`}
                      >
                        {label}
                        <SortIcon columnKey={key} />
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {filteredSales.map((sale) => {
                  const status = sale.calculated_status || sale.invoice_status || 'UNPAID';
                  return (
                    <tr
                      key={sale.id}
                      className="hover:bg-primary/[0.03] transition-colors group"
                    >
                      <td className="px-4 py-3.5">
                        <span className="text-xs font-mono-amount text-primary font-semibold">
                          #{sale.invoice_number || `S-${sale.id}`}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-on-surface-variant whitespace-nowrap">
                        {formatDate(sale.sale_date)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-sm font-semibold text-on-surface">
                          {sale.customer_name}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-on-surface-variant capitalize break-words max-w-[160px] leading-relaxed">
                        {sale.product_type}
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm font-mono-amount text-on-surface">
                        {sale.trolley_quantity}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="text-sm font-bold font-mono-amount text-on-surface">
                          {formatPkr(sale.total_amount)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="text-sm font-mono-amount text-green-600">
                          {formatPkr(sale.total_paid || sale.amount_paid_at_sale || 0)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span
                          className={`text-sm font-bold font-mono-amount ${
                            (sale.balance_due || 0) > 0 ? 'text-error' : 'text-green-600'
                          }`}
                        >
                          {formatPkr(sale.balance_due || 0)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center">{getStatusBadge(status)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Table Footer */}
        <div className="px-5 py-3.5 bg-surface-container-low border-t border-outline-variant flex items-center justify-between shrink-0">
          <span className="text-xs text-on-surface-variant">
            Showing <span className="font-semibold text-on-surface">{filteredSales.length}</span> of{' '}
            <span className="font-semibold text-on-surface">{sales.length}</span> invoices
            {hasActiveFilters && ' (filtered)'}
          </span>
          <div className="flex items-center gap-8 text-sm text-on-surface-variant">
            <span className="flex items-center gap-2">
              <span className="text-on-surface-variant text-xs uppercase tracking-wider font-semibold">Total Sales</span>
              <span className="font-bold font-mono-amount text-on-surface text-base">
                {formatPkr(sales.reduce((sum, s) => sum + (Number(s.total_amount) || 0), 0))}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span className="text-on-surface-variant text-xs uppercase tracking-wider font-semibold">Total Paid</span>
              <span className="font-bold font-mono-amount text-green-600 text-base">
                {formatPkr(sales.reduce((sum, s) => sum + (Number(s.total_paid || s.amount_paid_at_sale) || 0), 0))}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span className="text-on-surface-variant text-xs uppercase tracking-wider font-semibold">Outstanding</span>
              <span className="font-bold font-mono-amount text-error text-base">
                {formatPkr(sales.reduce((sum, s) => sum + (Number(s.balance_due) || 0), 0))}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Success Dialog – shown after a successful Excel export */}
      <SuccessDialog
        isOpen={successDialog.isOpen}
        onClose={successDialog.close}
        title="Excel Export Successful"
        message="Your Excel report has been exported successfully."
        autoClose={true}
        autoCloseDuration={3000}
      />
    </div>
  );
};

export default Reports;