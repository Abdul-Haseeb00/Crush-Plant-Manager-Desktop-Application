// src/pages/Sales.jsx
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatPkr } from '../utils/formatters';
import {
  Search, Plus, ArrowUpDown, Eye, CheckCircle2, Clock, AlertCircle,
  Receipt, X, TrendingUp, Package, Truck, Hash, Tag
} from 'lucide-react';

const STATUS_CONFIG = {
  PAID: { label: 'Paid', className: 'bg-green-50 text-green-700 border-green-200', icon: CheckCircle2 },
  PARTIALLY_PAID: { label: 'Partial', className: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock },
  UNPAID: { label: 'Unpaid', className: 'bg-red-50 text-red-700 border-red-200', icon: AlertCircle },
};

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

/**
 * Build a product summary for a sale row using sale items.
 * Assumes `sale.items` is an array of sale_item objects.
 */
function buildProductSummary(sale) {
  if (sale.items && Array.isArray(sale.items) && sale.items.length > 0) {
    if (sale.items.length === 1) {
      const item = sale.items[0];
      return {
        product: item.product_name || 'Product',
        quantity: item.quantity ?? 0,
        price: item.price_per_product ?? 0,
        isMulti: false,
      };
    }
    const firstItem = sale.items[0];
    const firstName = firstItem.product_name || 'Product';
    const totalQty = sale.items.reduce((sum, i) => sum + (i.quantity ?? 0), 0);
    const avgPrice = sale.items.reduce((sum, i) => sum + (i.price_per_product ?? 0), 0) / sale.items.length;
    return {
      product: `${firstName} +${sale.items.length - 1} more`,
      quantity: totalQty,
      price: avgPrice,
      isMulti: true,
    };
  }
  return { product: '—', quantity: 0, price: 0, isMulti: false };
}

export default function Sales() {
  const navigate = useNavigate();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortConfig, setSortConfig] = useState({ key: 'sale_date', direction: 'desc' });

  useEffect(() => { loadSales(); }, []);

  const loadSales = async () => {
    try {
      setLoading(true);
      const data = await window.api.sale.getAll();

      // Enrich every sale with its items
      const enrichedSales = await Promise.all(
        (data || []).map(async (sale) => {
          try {
            const items = await window.api.sale.getItems(sale.id);
            return { ...sale, items: items || [] };
          } catch {
            return { ...sale, items: [] };
          }
        })
      );

      setSales(enrichedSales);
    } catch (err) {
      console.error('Failed to load sales:', err);
      setSales([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key) => {
    setSortConfig((current) => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const clearFilters = () => { setSearchQuery(''); setStatusFilter('ALL'); };
  const hasActiveFilters = searchQuery || statusFilter !== 'ALL';

  const filteredSales = useMemo(() => {
    let result = [...sales];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((s) => {
        const summary = buildProductSummary(s);
        return (
          s.customer_name?.toLowerCase().includes(q) ||
          s.invoice_number?.toLowerCase().includes(q) ||
          summary.product.toLowerCase().includes(q)
        );
      });
    }
    if (statusFilter !== 'ALL') {
      result = result.filter((s) => {
        const liveStatus = s.calculated_status || 'UNPAID';
        const normalized = liveStatus.replace(' ', '_');
        return normalized === statusFilter;
      });
    }
    result.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];
      if (sortConfig.key === 'sale_date') {
        aVal = new Date(aVal).getTime(); bVal = new Date(bVal).getTime();
      } else if (sortConfig.key === 'total_amount' || sortConfig.key === 'trolley_quantity') {
        aVal = Number(aVal) || 0; bVal = Number(bVal) || 0;
      } else if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase(); bVal = bVal.toLowerCase();
      }
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return result;
  }, [sales, searchQuery, statusFilter, sortConfig]);

  const statusCounts = useMemo(() => {
    const counts = { ALL: sales.length, PAID: 0, PARTIALLY_PAID: 0, UNPAID: 0 };
    sales.forEach((s) => {
      const status = s.calculated_status?.replace(' ', '_') || 'UNPAID';
      if (counts[status] !== undefined) counts[status]++;
    });
    return counts;
  }, [sales]);

  const totalFilteredAmount = useMemo(() =>
    filteredSales.reduce((sum, s) => sum + Number(s.total_amount || 0), 0),
  [filteredSales]);

  return (
    <div className="h-full flex flex-col bg-[#f8faf9] overflow-hidden">
      {/* Header Section */}
      <div className="px-6 pt-5 pb-4 shrink-0">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#006b2c]/10 rounded-xl">
              <Receipt className="w-5 h-5 text-[#006b2c]" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-gray-900 tracking-tight">Sales</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                {sales.length} invoice{sales.length !== 1 ? 's' : ''} recorded
              </p>
            </div>
          </div>
          <button onClick={() => navigate('/sales/new')}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#006b2c] text-white text-sm font-medium rounded-xl hover:bg-[#005a25] active:scale-95 transition-all shadow-sm shadow-[#006b2c]/20">
            <Plus className="w-4 h-4" /> New Sale
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Search by customer, invoice #, or product..."
              value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-9 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#006b2c]/20 focus:border-[#006b2c] transition-all shadow-sm" />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded-md transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
            {[
              { key: 'ALL', label: 'All' },
              { key: 'PAID', label: 'Paid' },
              { key: 'PARTIALLY_PAID', label: 'Partial' },
              { key: 'UNPAID', label: 'Unpaid' },
            ].map(({ key, label }) => (
              <button key={key} onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${statusFilter === key ? 'bg-[#006b2c] text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50'}`}>
                {label}
                <span className={`ml-1.5 text-xs ${statusFilter === key ? 'text-white/70' : 'text-gray-400'}`}>
                  {statusCounts[key]}
                </span>
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button onClick={clearFilters} className="text-sm text-gray-500 hover:text-[#006b2c] transition-colors shrink-0">Clear</button>
          )}
        </div>
      </div>

      {/* Table Card */}
      <div className="flex-1 px-6 pb-6 min-h-0">
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm h-full flex flex-col overflow-hidden">
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-[3px] border-[#006b2c]/20 border-t-[#006b2c] rounded-full animate-spin" />
                <p className="text-sm text-gray-500">Loading sales...</p>
              </div>
            </div>
          ) : filteredSales.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="p-4 bg-gray-50 rounded-full"><Receipt className="w-8 h-8 text-gray-400" /></div>
                <div>
                  <p className="text-sm font-medium text-gray-900">No sales found</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {hasActiveFilters ? 'Try adjusting your search or filters' : 'Record your first sale to get started'}
                  </p>
                </div>
                {!hasActiveFilters && (
                  <button onClick={() => navigate('/sales/new')}
                    className="mt-2 flex items-center gap-2 px-4 py-2 bg-[#006b2c] text-white text-sm font-medium rounded-xl hover:bg-[#005a25] active:scale-95 transition-all">
                    <Plus className="w-4 h-4" /> New Sale
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Table Container with horizontal scroll */}
              <div className="flex-1 overflow-auto">
                <table className="w-full text-left table-fixed">
                  <thead className="bg-gray-50 sticky top-0 z-20">
                    <tr className="border-b border-gray-200">
                      <th onClick={() => handleSort('invoice_number')}
                        className="px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700 select-none transition-colors text-left w-[120px]">
                        <div className="flex items-center gap-1.5">
                          Invoice
                          <ArrowUpDown className={`w-3 h-3 transition-colors ${sortConfig.key === 'invoice_number' ? 'text-[#006b2c]' : 'text-gray-300'}`} />
                        </div>
                      </th>
                      <th onClick={() => handleSort('sale_date')}
                        className="px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700 select-none transition-colors text-left w-[100px]">
                        <div className="flex items-center gap-1.5">
                          Date
                          <ArrowUpDown className={`w-3 h-3 transition-colors ${sortConfig.key === 'sale_date' ? 'text-[#006b2c]' : 'text-gray-300'}`} />
                        </div>
                      </th>
                      <th onClick={() => handleSort('customer_name')}
                        className="px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700 select-none transition-colors text-left w-[160px]">
                        <div className="flex items-center gap-1.5">
                          Customer
                          <ArrowUpDown className={`w-3 h-3 transition-colors ${sortConfig.key === 'customer_name' ? 'text-[#006b2c]' : 'text-gray-300'}`} />
                        </div>
                      </th>
                      {/* Product column – not sortable */}
                      <th className="px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider text-left w-[180px]">
                        Product
                      </th>
                      <th onClick={() => handleSort('trolley_quantity')}
                        className="px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700 select-none transition-colors text-right w-[90px]">
                        <div className="flex items-center justify-end gap-1.5">
                          Qty
                          <ArrowUpDown className={`w-3 h-3 transition-colors ${sortConfig.key === 'trolley_quantity' ? 'text-[#006b2c]' : 'text-gray-300'}`} />
                        </div>
                      </th>
                      {/* Rate column – not sortable */}
                      <th className="px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right w-[110px]">
                        Rate
                      </th>
                      <th onClick={() => handleSort('total_amount')}
                        className="px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700 select-none transition-colors text-right w-[120px]">
                        <div className="flex items-center justify-end gap-1.5">
                          Amount
                          <ArrowUpDown className={`w-3 h-3 transition-colors ${sortConfig.key === 'total_amount' ? 'text-[#006b2c]' : 'text-gray-300'}`} />
                        </div>
                      </th>
                      <th className="px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider text-left w-[110px]">
                        Status
                      </th>
                      <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider w-[60px] sticky right-0 bg-gray-50 border-l border-gray-200 z-30">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredSales.map((sale) => {
                      const statusKey = (sale.calculated_status || 'UNPAID').replace(' ', '_');
                      const status = STATUS_CONFIG[statusKey];
                      const StatusIcon = status.icon;
                      const summary = buildProductSummary(sale);

                      return (
                        <tr key={sale.id} onClick={() => navigate(`/sales/${sale.id}`)}
                          className="group hover:bg-[#006b2c]/[0.03] cursor-pointer transition-colors duration-150">

                          {/* Invoice # */}
                          <td className="px-4 py-3.5 w-[120px]">
                            <div className="flex items-center gap-2">
                              <Hash className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span className="text-sm font-medium text-gray-900 font-inter break-words">{sale.invoice_number}</span>
                            </div>
                          </td>

                          {/* Date – business date (sale_date) */}
                          <td className="px-4 py-3.5 text-sm text-gray-600 whitespace-nowrap w-[100px]">
                            {formatDate(sale.sale_date)}
                          </td>

                          {/* Customer – no truncation */}
                          <td className="px-4 py-3.5 w-[160px]">
                            <span className="text-sm font-medium text-gray-900 block break-words" title={sale.customer_name}>
                              {sale.customer_name}
                            </span>
                          </td>

                          {/* Product – no truncation */}
                          <td className="px-4 py-3.5 w-[180px]">
                            <div className="flex items-center gap-2">
                              <Package className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <div className="flex flex-col min-w-0">
                                <span className="text-sm text-gray-900 capitalize break-words" title={summary.product}>
                                  {summary.product}
                                </span>
                                {summary.isMulti && (
                                  <span className="text-[10px] text-gray-400">Multi-product sale</span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Quantity */}
                          <td className="px-4 py-3.5 text-right w-[90px]">
                            <div className="flex items-center justify-end gap-1.5">
                              <Truck className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span className="text-sm text-gray-900 font-inter tabular-nums font-medium">
                                {summary.quantity}
                              </span>
                              <span className="text-[10px] text-gray-400 shrink-0">units</span>
                            </div>
                          </td>

                          {/* Rate (average price per unit) */}
                          <td className="px-4 py-3.5 text-right w-[110px]">
                            <div className="flex items-center justify-end gap-1.5">
                              <Tag className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span className="text-sm text-gray-900 font-inter tabular-nums font-medium break-words">
                                {formatPkr(summary.price)}
                              </span>
                              <span className="text-[10px] text-gray-400 shrink-0">/unit</span>
                            </div>
                          </td>

                          {/* Amount */}
                          <td className="px-4 py-3.5 text-right w-[120px]">
                            <span className="text-sm font-bold text-gray-900 font-inter tabular-nums">{formatPkr(sale.total_amount)}</span>
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3.5 w-[110px]">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${status.className}`}>
                              <StatusIcon className="w-3.5 h-3.5 shrink-0" /> {status.label}
                            </span>
                          </td>

                          {/* Actions — Sticky Right */}
                          <td className="px-4 py-3.5 text-right w-[60px] sticky right-0 bg-white group-hover:bg-[#006b2c]/[0.03] border-l border-gray-100 z-10 transition-colors duration-150">
                            <button onClick={e => { e.stopPropagation(); navigate(`/sales/${sale.id}`); }}
                              className="p-1.5 text-gray-400 hover:text-[#006b2c] hover:bg-[#006b2c]/10 rounded-lg transition-all opacity-0 group-hover:opacity-100 focus:opacity-100" title="View details">
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Footer */}
              <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-200 flex items-center justify-between shrink-0">
                <span className="text-xs text-gray-500">
                  Showing <span className="font-medium text-gray-900">{filteredSales.length}</span> of {sales.length} sales{hasActiveFilters && ' (filtered)'}
                </span>
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Total: <span className="font-inter font-semibold text-gray-900 ml-1">{formatPkr(totalFilteredAmount)}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}