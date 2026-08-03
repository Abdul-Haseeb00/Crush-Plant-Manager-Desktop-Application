import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  Search,
  Plus,
  Calendar,
  Filter,
  TrendingDown,
  Fuel,
  Wrench,
  Users,
  Zap,
  Home,
  Package,
  Loader2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  UtensilsCrossed,
  CircleEllipsis,
} from 'lucide-react';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { SuccessDialog } from '../components/SuccessDialog';

const Expenses = () => {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'expense_date', direction: 'desc' });

  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

  // Month filter – default to current month in "YYYY-MM" format
  const today = new Date();
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  // Category configuration – now includes Kitchen and Extra Expense
  const categoryConfig = {
    fuel: { label: 'Fuel', icon: Fuel, color: 'bg-primary/10 text-primary' },
    maintenance: { label: 'Maintenance', icon: Wrench, color: 'bg-secondary/10 text-secondary' },
    labor: { label: 'Labor', icon: Users, color: 'bg-tertiary/10 text-tertiary' },
    utility: { label: 'Utility', icon: Zap, color: 'bg-primary/10 text-primary' },
    rent: { label: 'Rent', icon: Home, color: 'bg-secondary/10 text-secondary' },
    kitchen: { label: 'Kitchen', icon: UtensilsCrossed, color: 'bg-primary/10 text-primary' },
    extra: { label: 'Extra Expense', icon: CircleEllipsis, color: 'bg-secondary/10 text-secondary' },
    other: { label: 'Other', icon: Package, color: 'bg-tertiary/10 text-tertiary' },
  };

  // Load expenses from SQLite via existing IPC
  useEffect(() => {
    const loadExpenses = async () => {
      try {
        setIsLoading(true);
        const expenseList = await window.api.expense.getAll();
        setExpenses(expenseList);
      } catch (error) {
        console.error('Failed to load expenses:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadExpenses();
  }, []);

  // ── Derived data ──

  // First, filter by selected month (using business_date or expense_date)
  const monthFilteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const dateStr = expense.business_date || expense.expense_date;
      return dateStr?.slice(0, 7) === selectedMonth;
    });
  }, [expenses, selectedMonth]);

  // Then apply search and category filters
  const filteredExpenses = useMemo(() => {
    let result = [...monthFilteredExpenses];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (exp) =>
          exp.description?.toLowerCase().includes(q) ||
          exp.category?.toLowerCase().includes(q)
      );
    }

    if (categoryFilter !== 'all') {
      result = result.filter((exp) => exp.category === categoryFilter);
    }

    // Sort
    result.sort((a, b) => {
      const valA = a[sortConfig.key];
      const valB = b[sortConfig.key];
      if (typeof valA === 'string') {
        return sortConfig.direction === 'asc'
          ? valA.localeCompare(valB)
          : valB.localeCompare(valA);
      }
      return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
    });

    return result;
  }, [monthFilteredExpenses, searchQuery, categoryFilter, sortConfig]);

  // Metrics based on the month-filtered data
  const totalExpenses = useMemo(
    () => monthFilteredExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0),
    [monthFilteredExpenses]
  );

  const totalByCategory = useMemo(() => {
    const acc = {};
    monthFilteredExpenses.forEach((exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + (exp.amount || 0);
    });
    return acc;
  }, [monthFilteredExpenses]);

  const topCategories = useMemo(
    () =>
      Object.entries(totalByCategory)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3),
    [totalByCategory]
  );

  // Formatting helpers
  const formatPkr = (amount) => {
    if (amount === null || amount === undefined || isNaN(amount)) return '—';
    return `Rs. ${Number(amount).toLocaleString('en-PK')}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('en-PK', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  // Sorting
  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) return <ArrowUpDown className="w-3 h-3 opacity-30" />;
    return sortConfig.direction === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-primary" />
    ) : (
      <ArrowDown className="w-3 h-3 text-primary" />
    );
  };

  // Delete handlers
  const handleDeleteClick = (expense) => setExpenseToDelete(expense);

  const handleConfirmDelete = async () => {
    if (!expenseToDelete) return;
    try {
      setIsDeleting(true);
      await window.api.expense.delete(expenseToDelete.id);
      setExpenses((prev) => prev.filter((e) => e.id !== expenseToDelete.id));
      setShowDeleteSuccess(true);
    } catch (error) {
      console.error('Failed to delete expense:', error);
    } finally {
      setIsDeleting(false);
      setExpenseToDelete(null);
    }
  };

  // Month label for display
  const selectedMonthLabel = new Date(selectedMonth + '-01').toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="h-full flex flex-col gap-5 animate-in">
      {/* ── Header ── */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Expenses</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">
            Track operational expenses – {selectedMonthLabel}
          </p>
        </div>
        <button
          onClick={() => navigate('/expenses/new')}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary rounded-lg text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" />
          New Expense
        </button>
      </div>

      {/* ── Metrics ── */}
      <div className="grid grid-cols-4 gap-4 shrink-0">
        <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant border-l-[3px] border-l-error">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="w-4 h-4 text-error" />
            <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
              Total Expenses
            </span>
          </div>
          <p className="text-xl font-bold font-mono-amount text-on-surface">
            {formatPkr(totalExpenses)}
          </p>
        </div>
        {topCategories.map(([category, amount]) => {
          const config = categoryConfig[category] || categoryConfig.other;
          const CategoryIcon = config.icon;
          return (
            <div
              key={category}
              className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant"
            >
              <div className="flex items-center gap-2 mb-2">
                <CategoryIcon className="w-4 h-4 text-on-surface-variant" />
                <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  {config.label}
                </span>
              </div>
              <p className="text-lg font-bold font-mono-amount text-on-surface">
                {formatPkr(amount)}
              </p>
            </div>
          );
        })}
        {/* If fewer than 3 categories, fill empty slots with neutral cards */}
        {Array.from({ length: Math.max(0, 3 - topCategories.length) }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant opacity-50"
          >
            <div className="flex items-center gap-2 mb-2">
              <Wallet className="w-4 h-4 text-on-surface-variant" />
              <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                —
              </span>
            </div>
            <p className="text-lg font-bold font-mono-amount text-on-surface">—</p>
          </div>
        ))}
      </div>

      {/* ── Filters & Search ── */}
      <div className="flex items-center gap-3 shrink-0 flex-wrap">
        {/* Month Picker */}
        <div className="relative">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="appearance-none bg-surface border border-outline-variant text-sm rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary cursor-pointer"
          />
        </div>

        {/* Search */}
        <div className="flex items-center bg-surface-container-low rounded-lg px-3 py-2.5 border border-outline-variant max-w-md flex-1">
          <Search className="w-4 h-4 text-on-surface-variant mr-2" />
          <input
            type="text"
            placeholder="Search expenses..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-none outline-none text-sm w-full text-on-surface placeholder:text-on-surface-variant/50"
          />
        </div>

        {/* Category Filter */}
        <div className="relative">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="appearance-none bg-surface border border-outline-variant text-sm rounded-lg px-4 py-2.5 pr-10 outline-none focus:ring-2 focus:ring-primary cursor-pointer"
          >
            <option value="all">All Categories</option>
            {Object.entries(categoryConfig).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <Filter className="absolute right-3 top-2.5 w-4 h-4 text-on-surface-variant pointer-events-none" />
        </div>
      </div>

      {/* ── Table ── */}
      <div className="flex-1 bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden flex flex-col min-h-0">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : (
          <>
            <div className="overflow-auto flex-1">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-surface-container-low border-b border-outline-variant">
                    <th
                      className="text-left px-4 py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider cursor-pointer hover:text-on-surface transition-colors select-none"
                      onClick={() => handleSort('expense_date')}
                    >
                      <div className="flex items-center gap-1.5">
                        Date
                        {getSortIcon('expense_date')}
                      </div>
                    </th>
                    <th
                      className="text-left px-4 py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider cursor-pointer hover:text-on-surface transition-colors select-none"
                      onClick={() => handleSort('description')}
                    >
                      <div className="flex items-center gap-1.5">
                        Description
                        {getSortIcon('description')}
                      </div>
                    </th>
                    <th
                      className="text-left px-4 py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider cursor-pointer hover:text-on-surface transition-colors select-none"
                      onClick={() => handleSort('category')}
                    >
                      <div className="flex items-center gap-1.5">
                        Category
                        {getSortIcon('category')}
                      </div>
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                      Method
                    </th>
                    <th
                      className="text-right px-4 py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider cursor-pointer hover:text-on-surface transition-colors select-none"
                      onClick={() => handleSort('amount')}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        Amount
                        {getSortIcon('amount')}
                      </div>
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.length > 0 ? (
                    filteredExpenses.map((expense) => {
                      const config = categoryConfig[expense.category] || categoryConfig.other;
                      const CategoryIcon = config.icon;

                      return (
                        <tr
                          key={expense.id}
                          className="border-b border-outline-variant/40 hover:bg-surface-container-low/40 transition-colors group"
                        >
                          <td className="px-4 py-3.5 text-xs text-on-surface-variant font-mono-amount">
                            {formatDate(expense.business_date || expense.expense_date)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="font-semibold text-on-surface text-sm">
                              {expense.description}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-tight ${config.color}`}
                            >
                              <CategoryIcon className="w-3 h-3" />
                              {config.label}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-on-surface-variant capitalize">
                            {expense.payment_method?.replace('_', ' ')}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <span className="font-mono-amount font-semibold text-error tabular-nums text-sm">
                              {formatPkr(expense.amount)}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => navigate(`/expenses/${expense.id}/edit`)}
                                className="p-2 rounded-lg hover:bg-primary/10 text-on-surface-variant hover:text-primary transition-colors"
                                title="Edit Expense"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteClick(expense)}
                                className="p-2 rounded-lg hover:bg-error/10 text-on-surface-variant hover:text-error transition-colors"
                                title="Delete Expense"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-4 py-16 text-center">
                        <div className="flex flex-col items-center text-on-surface-variant">
                          <Wallet className="w-10 h-10 mb-3 opacity-20" />
                          <p className="text-sm font-medium">
                            {searchQuery || categoryFilter !== 'all'
                              ? 'No expenses match your filters'
                              : `No expenses in ${selectedMonthLabel}`}
                          </p>
                          <p className="text-xs mt-1 opacity-70">
                            {searchQuery || categoryFilter !== 'all'
                              ? 'Try adjusting your search or filters'
                              : 'Add an expense to get started'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="px-4 py-3 border-t border-outline-variant bg-surface-container-low/50 text-xs text-on-surface-variant">
              <span className="font-medium">{filteredExpenses.length}</span> expense
              {filteredExpenses.length !== 1 ? 's' : ''}
              {searchQuery && ` matching "${searchQuery}"`}
              {categoryFilter !== 'all' &&
                ` in ${categoryConfig[categoryFilter]?.label || categoryFilter}`}
            </div>
          </>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={!!expenseToDelete}
        onClose={() => setExpenseToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Expense"
        description="Are you sure you want to delete this expense? This action cannot be undone."
        variant="danger"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isLoading={isDeleting}
        details={
          expenseToDelete
            ? [
                { label: 'Description', value: expenseToDelete.description },
                {
                  label: 'Category',
                  value:
                    categoryConfig[expenseToDelete.category]?.label || expenseToDelete.category,
                },
                { label: 'Amount', value: formatPkr(expenseToDelete.amount) },
                { label: 'Date', value: formatDate(expenseToDelete.business_date || expenseToDelete.expense_date) },
              ]
            : []
        }
      />

      {/* Delete Success Dialog */}
      <SuccessDialog
        isOpen={showDeleteSuccess}
        onClose={() => setShowDeleteSuccess(false)}
        title="Expense Deleted"
        message="The expense has been permanently removed."
        autoClose={true}
        autoCloseDuration={2500}
      />
    </div>
  );
};

export default Expenses;