// src/pages/Customers.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Search,
  LayoutGrid,
  List,
  Phone,
  MapPin,
  Calendar,
  ChevronRight,
  Plus,
  Loader2,
  Trash2,
  Pencil,
} from 'lucide-react';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { SuccessDialog } from '../components/SuccessDialog';

const Customers = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState('cards');
  const [searchQuery, setSearchQuery] = useState('');

  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      setIsLoading(true);
      const customerList = await window.api.customer.getAll();

      const enriched = await Promise.all(
        customerList.map(async (customer) => {
          try {
            const balance = await window.api.payment.getCustomerBalance(customer.id);
            return {
              ...customer,
              totalPurchases: balance.totalSalesAmount,
              totalPaid: balance.totalPaid,
              balance: balance.outstandingBalance,
              status: balance.outstandingBalance > 40000 ? 'warning' : 'active',
            };
          } catch (err) {
            console.error(`Balance error for ${customer.id}:`, err);
            return {
              ...customer,
              totalPurchases: 0,
              totalPaid: 0,
              balance: 0,
              status: 'active',
            };
          }
        })
      );

      setCustomers(enriched);
    } catch (error) {
      console.error('Failed to load customers:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filtered = customers.filter(
    (customer) =>
      customer.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.phone?.includes(searchQuery)
  );

  const formatPkr = (amount) => {
    if (amount === null || amount === undefined || isNaN(amount)) return 'Rs. 0';
    return `Rs. ${Number(amount).toLocaleString('en-IN')}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getBalanceColor = (balance) => {
    if (balance === 0) return 'text-primary';
    if (balance > 50000) return 'text-error';
    if (balance > 15000) return 'text-secondary';
    return 'text-on-surface';
  };

  const getStatusBadge = (status) => {
    const statusStyles = {
      active: 'bg-primary/10 text-primary',
      warning: 'bg-error/10 text-error',
      settled: 'bg-primary/10 text-primary',
      inactive: 'bg-secondary/10 text-secondary',
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-tight ${statusStyles[status] || statusStyles.active}`}>
        {status}
      </span>
    );
  };

  const handleDeleteClick = (event, customer) => {
    event.stopPropagation();
    setCustomerToDelete(customer);
  };

  const handleConfirmDelete = async () => {
    if (!customerToDelete) return;
    try {
      setIsDeleting(true);
      await window.api.customer.delete(customerToDelete.id);
      setCustomers((previous) => previous.filter((c) => c.id !== customerToDelete.id));
      setShowDeleteSuccess(true);
    } catch (error) {
      console.error('Failed to delete customer:', error);
    } finally {
      setIsDeleting(false);
      setCustomerToDelete(null);
    }
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-5 animate-in">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Customers</h1>
          <p className="text-sm text-on-surface-variant mt-0.5 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            {customers.length} total customers
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-surface-container-low rounded-lg px-3 py-2 border border-outline-variant w-64">
            <Search className="w-4 h-4 text-on-surface-variant mr-2" />
            <input
              type="text"
              placeholder="Search by name or phone..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="bg-transparent border-none outline-none text-sm w-full text-on-surface placeholder:text-on-surface-variant/50"
            />
          </div>
          <div className="flex bg-surface-container-low rounded-lg p-0.5 border border-outline-variant">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-2 rounded-md transition-all ${viewMode === 'cards' ? 'bg-white shadow-sm text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-md transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={() => navigate('/customers/new')}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Customer
          </button>
        </div>
      </div>

      {/* Card View */}
      {viewMode === 'cards' && (
        <div className="grid grid-cols-3 gap-4">
          {filtered.map((customer) => (
            <div
              key={customer.id}
              onClick={() => navigate(`/customers/${customer.id}`)}
              className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5 hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group relative"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                  {customer.name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                </div>
                <div className="flex items-center gap-1">
                  {getStatusBadge(customer.status || 'active')}
                  <button
                    onClick={(event) => handleDeleteClick(event, customer)}
                    className="p-1.5 rounded-lg hover:bg-error/10 text-on-surface-variant hover:text-error transition-colors opacity-0 group-hover:opacity-100"
                    title="Delete Customer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <h3 className="font-bold text-on-surface text-base mb-1 group-hover:text-primary transition-colors">
                {customer.name}
              </h3>

              <div className="space-y-1.5 mb-4">
                <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
                  <Phone className="w-3 h-3" /> {customer.phone}
                </p>
                <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
                  <MapPin className="w-3 h-3" /> {customer.site_name || customer.address || 'No location'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-surface-container-low rounded-lg p-2.5">
                  <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-0.5">Purchases</p>
                  <p className="text-sm font-bold font-mono-amount text-on-surface">{formatPkr(customer.totalPurchases)}</p>
                </div>
                <div className="bg-surface-container-low rounded-lg p-2.5">
                  <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-0.5">Balance</p>
                  <p className={`text-sm font-bold font-mono-amount ${getBalanceColor(customer.balance)}`}>
                    {formatPkr(customer.balance)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-outline-variant/50">
                <p className="text-[10px] text-on-surface-variant flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> {formatDate(customer.created_at)}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={(event) => { event.stopPropagation(); navigate(`/customers/${customer.id}/edit`); }}
                    className="p-1.5 rounded hover:bg-primary/10 text-on-surface-variant hover:text-primary transition-colors"
                    title="Edit Customer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <ChevronRight className="w-4 h-4 text-on-surface-variant group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden flex-1 flex flex-col min-h-0">
          <div className="overflow-auto flex-1">
            <table className="w-full text-left">
              <thead className="bg-surface-container-low sticky top-0 z-10">
                <tr>
                  <th className="px-5 py-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Customer</th>
                  <th className="px-5 py-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Contact</th>
                  <th className="px-5 py-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider text-right">Purchases</th>
                  <th className="px-5 py-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider text-right">Paid</th>
                  <th className="px-5 py-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider text-right">Balance</th>
                  <th className="px-5 py-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider text-center">Status</th>
                  <th className="px-5 py-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40">
                {filtered.map((customer) => (
                  <tr
                    key={customer.id}
                    onClick={() => navigate(`/customers/${customer.id}`)}
                    className="hover:bg-primary/[0.02] transition-colors cursor-pointer group"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                          {customer.name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-on-surface group-hover:text-primary transition-colors">{customer.name}</p>
                          <p className="text-[10px] text-on-surface-variant">{customer.site_name || customer.address}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs text-on-surface-variant">{customer.phone}</td>
                    <td className="px-5 py-3 text-right text-sm font-mono-amount font-semibold text-on-surface">{formatPkr(customer.totalPurchases)}</td>
                    <td className="px-5 py-3 text-right text-sm font-mono-amount text-primary">{formatPkr(customer.totalPaid)}</td>
                    <td className={`px-5 py-3 text-right text-sm font-mono-amount font-bold ${getBalanceColor(customer.balance)}`}>
                      {formatPkr(customer.balance)}
                    </td>
                    <td className="px-5 py-3 text-center">{getStatusBadge(customer.status || 'active')}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(event) => { event.stopPropagation(); navigate(`/customers/${customer.id}/edit`); }}
                          className="p-1.5 rounded hover:bg-primary/10 text-on-surface-variant hover:text-primary transition-colors"
                          title="Edit Customer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(event) => handleDeleteClick(event, customer)}
                          className="p-1.5 rounded hover:bg-error/10 text-on-surface-variant hover:text-error transition-colors"
                          title="Delete Customer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant">
              <Users className="w-10 h-10 mb-3 opacity-20" />
              <p className="text-sm font-medium">No customers found</p>
            </div>
          )}
        </div>
      )}

      {viewMode === 'cards' && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant">
          <Users className="w-10 h-10 mb-3 opacity-20" />
          <p className="text-sm font-medium">No customers found</p>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmationDialog
        isOpen={!!customerToDelete}
        onClose={() => setCustomerToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Customer"
        description="Are you sure you want to delete this customer? This action cannot be undone."
        variant="danger"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isLoading={isDeleting}
        details={customerToDelete ? [
          { label: 'Customer Name', value: customerToDelete.name },
          { label: 'Phone', value: customerToDelete.phone },
          { label: 'Balance', value: formatPkr(customerToDelete.balance) },
        ] : []}
      />

      {/* Delete Success */}
      <SuccessDialog
        isOpen={showDeleteSuccess}
        onClose={() => setShowDeleteSuccess(false)}
        title="Customer Deleted"
        message="The customer has been permanently removed."
        autoClose={true}
        autoCloseDuration={2500}
      />
    </div>
  );
};

export default Customers;