import { useState, useEffect, useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp, TrendingDown, Wallet, Users, Receipt, CreditCard,
  CircleDollarSign, ChevronRight, Calendar, ArrowUpRight, Loader2,
  Plus, Package, FileText, BarChart3, Activity, Clock, Zap,
  ShoppingCart, UserPlus, ArrowRight, Inbox, TrendingUpDown,
} from 'lucide-react';

// ── IMPORT RECHARTS ───────────────────────────────────────
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';

/*
  Dashboard — With Recharts Sales Overview
  Layout: KPIs → Chart+Outstanding → Activity+Snapshot
*/

// ── Utilities ─────────────────────────────────────────────

const formatRs = (n) => {
  if (n === undefined || n === null || isNaN(n)) return 'PKR 0';
  return `PKR ${Number(n).toLocaleString('en-PK')}`;
};

const formatTimeAgo = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString('en-PK', { day: 'numeric', month: 'short' });
};

// ── Custom Recharts Tooltip ───────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-lg px-4 py-3">
      <p className="text-xs font-semibold text-on-surface-variant mb-2">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 mb-1">
          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-xs text-on-surface-variant/70">{entry.name}:</span>
          <span className="text-xs font-bold font-inter text-on-surface">
            {entry.name === 'Trolleys' ? entry.value : formatRs(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
};

// ── Skeleton Components ───────────────────────────────────
const SkeletonPulse = memo(({ className }) => (
  <div className={`animate-pulse bg-surface-container-high rounded ${className}`} />
));

const KpiSkeleton = () => (
  <div className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/40">
    <SkeletonPulse className="w-12 h-12 rounded-full mb-4" />
    <SkeletonPulse className="w-20 h-3 mb-3" />
    <SkeletonPulse className="w-32 h-8 mb-2" />
    <SkeletonPulse className="w-24 h-3" />
  </div>
);

const ChartSkeleton = () => (
  <div className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/40 h-[320px]">
    <SkeletonPulse className="w-32 h-4 mb-6" />
    <SkeletonPulse className="w-full h-[220px] rounded-xl" />
  </div>
);

const CardSkeleton = ({ height = 'h-64' }) => (
  <div className={`bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/40 ${height}`}>
    <SkeletonPulse className="w-32 h-4 mb-4" />
    <SkeletonPulse className="w-full h-48 rounded-xl" />
  </div>
);

// ── Unified Card Component ────────────────────────────────
const Card = memo(({ children, className = '', onClick }) => (
  <div
    onClick={onClick}
    className={`bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-sm hover:shadow-md hover:-translate-y-[2px] transition-all duration-200 ${className}`}
  >
    {children}
  </div>
));

const CardHeader = memo(({ icon: Icon, title, action, className = '' }) => (
  <div className={`px-6 py-4 border-b border-outline-variant/25 flex items-center justify-between ${className}`}>
    <div className="flex items-center gap-2.5">
      {Icon && <Icon className="w-5 h-5 text-primary" strokeWidth={2} />}
      <h3 className="text-[15px] font-bold text-on-surface tracking-tight">{title}</h3>
    </div>
    {action}
  </div>
));

// ── KPI Card ──────────────────────────────────────────────
const KpiCard = memo(({ label, value, change, icon: Icon, iconBg, iconColor, onClick }) => (
  <Card onClick={onClick} className="p-6 cursor-pointer">
    <div className="flex items-start justify-between mb-4">
      <div className={`w-11 h-11 rounded-full ${iconBg} flex items-center justify-center`}>
        <Icon className={`w-5 h-5 ${iconColor}`} strokeWidth={2} />
      </div>
      {change && (
        <span className="text-[11px] font-semibold text-on-surface-variant/60 bg-surface-container-high px-2.5 py-1 rounded-full">
          {change}
        </span>
      )}
    </div>
    <p className="text-[12px] font-semibold text-on-surface-variant/60 uppercase tracking-wider mb-2">
      {label}
    </p>
    <p className="text-[26px] font-bold text-on-surface font-inter tabular-nums tracking-tight leading-none">
      {value}
    </p>
  </Card>
));

// ── Activity Item ─────────────────────────────────────────
const ActivityItem = memo(({ item, onClick }) => (
  <div
    onClick={onClick}
    className="flex items-center gap-3.5 p-3 rounded-xl hover:bg-surface-container-low transition-all duration-150 cursor-pointer group"
  >
    <div className={`w-9 h-9 rounded-full ${item.iconBg} flex items-center justify-center shrink-0`}>
      <item.icon className={`w-4 h-4 ${item.iconColor}`} strokeWidth={2} />
    </div>
    <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-on-surface truncate group-hover:text-primary transition-colors">
          {item.title}
        </p>
        <span className="text-[11px] font-medium text-on-surface-variant/40 font-inter shrink-0">
          {item.timeAgo}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 mt-0.5">
        <p className="text-xs text-on-surface-variant/55 truncate">{item.description}</p>
        {item.amount && (
          <span className="text-xs font-bold font-inter tabular-nums text-on-surface shrink-0">
            {item.amount}
          </span>
        )}
      </div>
    </div>
  </div>
));

// ── Empty State ─────────────────────────────────────────
const EmptyState = memo(({ icon: Icon, title, description, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center py-12 text-center">
    <div className="w-14 h-14 rounded-2xl bg-surface-container-high flex items-center justify-center mb-4">
      <Icon className="w-7 h-7 text-on-surface-variant/30" strokeWidth={1.5} />
    </div>
    <p className="text-sm font-semibold text-on-surface mb-1">{title}</p>
    <p className="text-xs text-on-surface-variant/55 max-w-[220px] mb-5 leading-relaxed">{description}</p>
    {actionLabel && onAction && (
      <button
        onClick={onAction}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary/90 active:scale-95 transition-all"
      >
        <Plus className="w-3.5 h-3.5" />
        {actionLabel}
      </button>
    )}
  </div>
));

// ── Main Dashboard ──────────────────────────────────────────

const Dashboard = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState('');
  const [greeting, setGreeting] = useState('');

  const [salesToday, setSalesToday] = useState(0);
  const [expensesToday, setExpensesToday] = useState(0);
  const [totalOutstanding, setTotalOutstanding] = useState(0);
  const [paymentsToday, setPaymentsToday] = useState(0);
  const [customerCount, setCustomerCount] = useState(0);
  const [newCustomersToday, setNewCustomersToday] = useState(0);
  const [topOutstanding, setTopOutstanding] = useState([]);
  const [trolleysToday, setTrolleysToday] = useState(0);
  const [invoicesToday, setInvoicesToday] = useState(0);
  const [recentActivity, setRecentActivity] = useState([]);

  // CHART DATA STATE
  const [chartData, setChartData] = useState([]);

  // Time & greeting
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true }));
      const hour = now.getHours();
      if (hour < 12) setGreeting('Good Morning');
      else if (hour < 17) setGreeting('Good Afternoon');
      else setGreeting('Good Evening');
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = useCallback(async () => {
    try {
      setIsLoading(true);
      const todayISO = new Date().toISOString().split('T')[0];

      const [sales, expenses, payments, customers] = await Promise.all([
        window.api.sale.getAll(),
        window.api.expense.getAll(),
        window.api.payment.getAll(),
        window.api.customer.getAll(),
      ]);

      // ── CHART DATA: Last 7 days sales ─────────────────────
      const last7Days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        last7Days.push(d.toISOString().split('T')[0]);
      }

      const chartDataPrepared = last7Days.map((date) => {
        const daySales = sales.filter((s) => s.sale_date === date);
        const dayRevenue = daySales.reduce((sum, s) => sum + s.total_amount, 0);
        const dayTrolleys = daySales.reduce((sum, s) => sum + (s.trolley_quantity || 0), 0);
        const dayLabel = new Date(date).toLocaleDateString('en-PK', { weekday: 'short', day: 'numeric' });
        return {
          date: dayLabel,
          fullDate: date,
          Revenue: dayRevenue,
          Trolleys: dayTrolleys,
        };
      });
      setChartData(chartDataPrepared);

      // Sales Today
      const todaySales = sales.filter((s) => s.sale_date === todayISO);
      const todaySalesTotal = todaySales.reduce((sum, s) => sum + s.total_amount, 0);
      const todayTrolleys = todaySales.reduce((sum, s) => sum + (s.trolley_quantity || 0), 0);

      // Expenses Today
      const todayExpenses = expenses.filter((e) => e.expense_date === todayISO);
      const todayExpensesTotal = todayExpenses.reduce((sum, e) => sum + e.amount, 0);

      // Payments In
      const todayPaidAtSale = todaySales.reduce((sum, s) => sum + (s.amount_paid_at_sale || 0), 0);
      const todayAdditionalPayments = payments
        .filter((p) => p.payment_date === todayISO)
        .reduce((sum, p) => sum + p.amount, 0);
      const todayPaymentsTotal = todayPaidAtSale + todayAdditionalPayments;

      // New Customers Today
      const todayNewCustomers = customers.filter((c) => {
        if (!c.created_at) return false;
        return c.created_at.split('T')[0] === todayISO;
      }).length;

      // Outstanding
      let outstandingTotal = 0;
      const outstandingCustomers = [];
      for (const customer of customers) {
        try {
          const balance = await window.api.payment.getCustomerBalance(customer.id);
          if (balance.outstandingBalance > 0) {
            outstandingTotal += balance.outstandingBalance;
            outstandingCustomers.push({ name: customer.name, balance: balance.outstandingBalance });
          }
        } catch (err) {
          console.error(`Balance error for customer ${customer.id}:`, err);
        }
      }
      outstandingCustomers.sort((a, b) => b.balance - a.balance);
      const top4 = outstandingCustomers.slice(0, 4);
      const maxBar = top4.length > 0 ? top4[0].balance : 1;
      const formattedTopOutstanding = top4.map((c) => ({
        name: c.name,
        balance: c.balance,
        bar: Math.min(100, (c.balance / maxBar) * 100),
      }));

      // Recent Activity (8-10 items)
      const activity = [];
      sales.slice(0, 4).forEach((s) => {
        activity.push({
          type: 'sale',
          title: s.customer_name || 'Unknown',
          description: `Invoice ${s.invoice_number || `#${s.id}`} — ${s.product_type || 'Product'}`,
          time: s.created_at || s.sale_date,
          timeAgo: formatTimeAgo(s.created_at || s.sale_date),
          amount: formatRs(s.total_amount),
          icon: FileText,
          iconBg: 'bg-primary/10',
          iconColor: 'text-primary',
        });
      });
      payments.slice(0, 3).forEach((p) => {
        activity.push({
          type: 'payment',
          title: p.customer_name || 'Payment Received',
          description: `${p.payment_method} payment recorded`,
          time: p.created_at || p.payment_date,
          timeAgo: formatTimeAgo(p.created_at || p.payment_date),
          amount: formatRs(p.amount),
          icon: CreditCard,
          iconBg: 'bg-success/10',
          iconColor: 'text-success',
        });
      });
      expenses.slice(0, 2).forEach((e) => {
        activity.push({
          type: 'expense',
          title: e.description || 'Expense',
          description: `${e.category} — ${e.payment_method}`,
          time: e.created_at || e.expense_date,
          timeAgo: formatTimeAgo(e.created_at || e.expense_date),
          amount: formatRs(e.amount),
          icon: Receipt,
          iconBg: 'bg-error/10',
          iconColor: 'text-error',
        });
      });
      customers.slice(0, 2).forEach((c) => {
        if (c.created_at && c.created_at.split('T')[0] === todayISO) {
          activity.push({
            type: 'customer',
            title: c.name,
            description: 'New customer added',
            time: c.created_at,
            timeAgo: formatTimeAgo(c.created_at),
            amount: null,
            icon: Users,
            iconBg: 'bg-tertiary/10',
            iconColor: 'text-tertiary',
          });
        }
      });
      activity.sort((a, b) => new Date(b.time) - new Date(a.time));

      setSalesToday(todaySalesTotal);
      setExpensesToday(todayExpensesTotal);
      setTotalOutstanding(outstandingTotal);
      setPaymentsToday(todayPaymentsTotal);
      setCustomerCount(customers.length);
      setNewCustomersToday(todayNewCustomers);
      setTopOutstanding(formattedTopOutstanding);
      setTrolleysToday(todayTrolleys);
      setInvoicesToday(todaySales.length);
      setRecentActivity(activity.slice(0, 10));
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const netPosition = salesToday - expensesToday;

  // KPI data — 5 cards
  const kpiData = [
    {
      label: "Today's Revenue",
      value: formatRs(salesToday),
      change: invoicesToday > 0 ? `${invoicesToday} invoice${invoicesToday > 1 ? 's' : ''}` : null,
      icon: CircleDollarSign,
      iconBg: 'bg-primary/10',
      iconColor: 'text-primary',
      onClick: () => navigate('/sales'),
    },
    {
      label: 'Total Sales',
      value: String(invoicesToday),
      change: trolleysToday > 0 ? `${trolleysToday} trolleys` : null,
      icon: ShoppingCart,
      iconBg: 'bg-primary/10',
      iconColor: 'text-primary',
      onClick: () => navigate('/sales'),
    },
    {
      label: 'Payments In',
      value: formatRs(paymentsToday),
      change: paymentsToday > 0 ? 'Received today' : null,
      icon: CreditCard,
      iconBg: 'bg-success/10',
      iconColor: 'text-success',
      onClick: () => navigate('/payments'),
    },
    {
      label: 'Outstanding',
      value: formatRs(totalOutstanding),
      change: topOutstanding.length > 0 ? `${topOutstanding.length} credit${topOutstanding.length > 1 ? 's' : ''}` : null,
      icon: Wallet,
      iconBg: 'bg-secondary/10',
      iconColor: 'text-secondary',
      onClick: () => navigate('/customers'),
    },
    {
      label: 'Expenses',
      value: formatRs(expensesToday),
      change: expensesToday > 0 ? 'Today' : null,
      icon: Receipt,
      iconBg: 'bg-error/10',
      iconColor: 'text-error',
      onClick: () => navigate('/expenses'),
    },
  ];

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-8 space-y-8">
        <div className="flex items-center justify-between">
          <div className="space-y-3">
            <SkeletonPulse className="w-56 h-9" />
            <SkeletonPulse className="w-40 h-4" />
          </div>
          <SkeletonPulse className="w-28 h-9 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {[1, 2, 3, 4, 5].map((i) => <KpiSkeleton key={i} />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-5">
          <div className="lg:col-span-7"><ChartSkeleton /></div>
          <div className="lg:col-span-3"><CardSkeleton height="h-80" /></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-5">
          <div className="lg:col-span-7"><CardSkeleton height="h-96" /></div>
          <div className="lg:col-span-3 space-y-5">
            <CardSkeleton height="h-48" />
            <CardSkeleton height="h-40" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      {/* ═══════════════════════════════════════════════════════
          HEADER
          ═══════════════════════════════════════════════════════ */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold text-on-surface tracking-tight leading-tight">
            {greeting},
            <span className="text-primary"> Plant Manager</span>
          </h1>
          <p className="text-sm text-on-surface-variant/65 mt-2">
            Welcome back. Here's today's business overview.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3.5 py-2 bg-surface-container-low rounded-xl border border-outline-variant/40">
            <Calendar className="w-4 h-4 text-on-surface-variant/50" strokeWidth={2} />
            <span className="text-sm font-medium text-on-surface-variant">
              {new Date().toLocaleDateString('en-PK', { day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
          </div>
          <div className="flex items-center gap-2 px-3.5 py-2 bg-surface-container-low rounded-xl border border-outline-variant/40">
            <Clock className="w-4 h-4 text-on-surface-variant/50" strokeWidth={2} />
            <span className="text-sm font-medium text-on-surface-variant font-inter tabular-nums">
              {currentTime}
            </span>
          </div>
          <div className="flex items-center gap-2 px-3.5 py-2 bg-success/8 rounded-xl border border-success/15">
            <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span className="text-[11px] font-bold text-success uppercase tracking-wider">System Ready</span>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          ROW 1: KPI CARDS (5 cards)
          ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        {kpiData.map((kpi, i) => (
          <KpiCard key={i} {...kpi} />
        ))}
      </div>

      {/* ═══════════════════════════════════════════════════════
          ROW 2: Sales Trend Chart (70%) + Top Outstanding (30%)
          ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-5">
        {/* Sales Trend Chart — RECHARTS INTEGRATED */}
        <div className="lg:col-span-7">
          <Card className="overflow-hidden h-full">
  <CardHeader
    icon={BarChart3}
    title="Sales Overview"
    action={
      <button
        onClick={() => navigate('/reports')}
        className="text-xs font-semibold text-primary flex items-center gap-1 hover:opacity-70 transition-opacity"
      >
        Reports <ChevronRight className="w-3.5 h-3.5" />
      </button>
    }
  />
  <div className="p-6">
    {chartData.length === 0 || chartData.every(d => d.Revenue === 0) ? (
      <div className="h-[280px] bg-surface-container-low rounded-xl border border-outline-variant/20 flex flex-col items-center justify-center">
        <BarChart3 className="w-12 h-12 text-on-surface-variant/20 mb-3" strokeWidth={1.5} />
        <p className="text-sm font-medium text-on-surface-variant/50">No sales data available</p>
        <p className="text-xs text-on-surface-variant/35 mt-1">Sales will appear here once recorded</p>
      </div>
    ) : (
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} barGap={8} barCategoryGap="20%">
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--color-outline-variant)"
              strokeOpacity={0.3}
              vertical={false}
            />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 11,
                fill: 'var(--color-on-surface-variant)',
                fontFamily: 'Inter, sans-serif',
              }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 11,
                fill: 'var(--color-on-surface-variant)',
                fontFamily: 'Inter, sans-serif',
              }}
              tickFormatter={(val) => `PKR ${(val / 1000).toFixed(0)}k`}
              dx={-4}
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: 'var(--color-surface-container)', opacity: 0.5 }}
            />
            <Bar
              dataKey="Revenue"
              name="Revenue"
              radius={[6, 6, 0, 0]}
              maxBarSize={48}
            >
              {chartData.map((entry, i) => (
                <Cell
                  key={i}
                  fill={
                    entry.fullDate === new Date().toISOString().split('T')[0]
                      ? 'var(--color-primary)' // today’s bar
                      : '#006b2c99'           // lighter variant for others
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    )}
  </div>
          </Card>

        </div>

        {/* Top Outstanding Customers */}
        <div className="lg:col-span-3">
          <Card className="overflow-hidden h-full">
            <CardHeader
              icon={Wallet}
              title="Top Outstanding"
              action={
                <button
                  onClick={() => navigate('/customers')}
                  className="text-xs font-semibold text-secondary flex items-center gap-1 hover:opacity-70 transition-opacity"
                >
                  All <ChevronRight className="w-3.5 h-3.5" />
                </button>
              }
            />
            <div className="p-5">
              {topOutstanding.length === 0 ? (
                <EmptyState
                  icon={Wallet}
                  title="No outstanding balances"
                  description="All customers are up to date."
                />
              ) : (
                <div className="space-y-5">
                  {topOutstanding.map((c, i) => (
                    <div key={i}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-semibold text-on-surface truncate">{c.name}</span>
                        <span className="text-sm font-bold font-inter tabular-nums text-error">{formatRs(c.balance)}</span>
                      </div>
                      <div className="h-2 bg-surface-container-high rounded-full overflow-hidden">
                        <div
                          className="h-full bg-error rounded-full transition-all duration-700"
                          style={{ width: `${c.bar}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          ROW 3: Recent Activity (70%) + Quick Actions + Daily Snapshot (30%)
          ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-5">
        {/* Recent Activity */}
        <div className="lg:col-span-7">
          <Card className="overflow-hidden h-full">
            <CardHeader
              icon={Activity}
              title="Recent Activity"
              action={
                <button
                  onClick={() => navigate('/sales')}
                  className="text-xs font-semibold text-primary flex items-center gap-1 hover:opacity-70 transition-opacity"
                >
                  View All <ChevronRight className="w-3.5 h-3.5" />
                </button>
              }
            />
            <div className="p-4">
              {recentActivity.length === 0 ? (
                <EmptyState
                  icon={Activity}
                  title="No recent activity"
                  description="Transactions will appear here once you start recording sales and payments."
                  actionLabel="Create Sale"
                  onAction={() => navigate('/sales/add')}
                />
              ) : (
                <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
                  {recentActivity.map((item, i) => (
                    <ActivityItem
                      key={i}
                      item={item}
                      onClick={() => {
                        if (item.type === 'sale') navigate('/sales');
                        else if (item.type === 'payment') navigate('/payments');
                        else if (item.type === 'expense') navigate('/expenses');
                        else if (item.type === 'customer') navigate('/customers');
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right Column: Quick Actions + Daily Snapshot */}
        <div className="lg:col-span-3 space-y-5">
          {/* Quick Actions */}
          <Card className="p-5">
            <h3 className="text-[15px] font-bold text-on-surface tracking-tight mb-4 flex items-center gap-2.5">
              <Zap className="w-5 h-5 text-primary" strokeWidth={2} />
              Quick Actions
            </h3>
            <div className="space-y-2.5">
              {[
               { icon: ShoppingCart, label: 'New Sale',   desc: 'Create invoice',    color: 'primary',   path: '/sales/new' },
                { icon: CreditCard,   label: 'Payment',   desc: 'Receive payment',  color: 'success',   path: '/payments' },
                { icon: UserPlus,     label: 'Customer',  desc: 'Add customer',     color: 'secondary', path: '/customers/new' },
                { icon: Receipt,      label: 'Expense',   desc: 'Record expense',   color: 'error',     path: '/expenses/new' },
              ].map((action, i) => (
                <button
                  key={i}
                  onClick={() => navigate(action.path)}
                  className="flex items-center gap-3.5 w-full p-3 rounded-xl bg-surface-container-low border border-outline-variant/25 hover:bg-surface-container hover:shadow-sm hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 text-left group"
                >
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    action.color === 'primary' ? 'bg-primary/10 text-primary' :
                    action.color === 'success' ? 'bg-success/10 text-success' :
                    action.color === 'secondary' ? 'bg-secondary/10 text-secondary' :
                    'bg-error/10 text-error'
                  }`}>
                    <action.icon className="w-4 h-4" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-on-surface group-hover:text-primary transition-colors">{action.label}</p>
                    <p className="text-[11px] text-on-surface-variant/55">{action.desc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-on-surface-variant/25 shrink-0 ml-auto group-hover:text-primary/50 transition-colors" />
                </button>
              ))}
            </div>
          </Card>

          {/* Daily Snapshot */}
          <div className="bg-gradient-to-br from-primary-container/10 to-primary-fixed/4 rounded-2xl border border-primary/8 p-5">
            <h4 className="text-sm font-bold text-primary mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" strokeWidth={2} />
              Daily Snapshot
            </h4>
            <div className="space-y-3.5">
              {[
                { icon: CircleDollarSign, label: 'Sales', value: formatRs(salesToday), color: 'text-primary' },
                { icon: CreditCard, label: 'Payments', value: formatRs(paymentsToday), color: 'text-success' },
                { icon: Receipt, label: 'Expenses', value: formatRs(expensesToday), color: 'text-error' },
                { icon: TrendingUpDown, label: 'Profit', value: formatRs(netPosition), color: netPosition >= 0 ? 'text-primary' : 'text-error' },
                { icon: Users, label: 'New Customers', value: String(newCustomersToday), color: 'text-tertiary' },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <item.icon className="w-4 h-4 text-on-surface-variant/40" strokeWidth={2} />
                    <span className="text-xs text-on-surface-variant/65">{item.label}</span>
                  </div>
                  <span className={`text-sm font-bold font-inter tabular-nums ${item.color}`}>
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;