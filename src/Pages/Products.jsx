// src/pages/Products.jsx
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  Loader2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { SuccessDialog } from '../components/SuccessDialog';

const Products = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });

  const [productToDelete, setProductToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

  // Load all products from SQLite via existing IPC
  useEffect(() => {
    const loadProducts = async () => {
      try {
        setIsLoading(true);
        const productList = await window.api.product.getAll();
        setProducts(productList);
      } catch (error) {
        console.error('Failed to load products:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadProducts();
  }, []);

  // Format currency in Pakistani Rupees
  const formatPkr = (amount) => {
    if (amount === null || amount === undefined || isNaN(amount)) return '—';
    return `PKR ${Number(amount).toLocaleString('en-PK')}`;
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('en-PK', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  // Sorting handler
  const handleSort = (key) => {
    setSortConfig((previous) => ({
      key,
      direction: previous.key === key && previous.direction === 'asc' ? 'desc' : 'asc',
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

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let filtered = products.filter((product) => {
      const query = searchQuery.toLowerCase();
      return (
        product.name?.toLowerCase().includes(query) ||
        product.category?.toLowerCase().includes(query)
      );
    });

    filtered.sort((productA, productB) => {
      const valueA = productA[sortConfig.key];
      const valueB = productB[sortConfig.key];

      if (typeof valueA === 'string') {
        return sortConfig.direction === 'asc'
          ? valueA.localeCompare(valueB)
          : valueB.localeCompare(valueA);
      }

      return sortConfig.direction === 'asc' ? valueA - valueB : valueB - valueA;
    });

    return filtered;
  }, [products, searchQuery, sortConfig]);

  const handleDeleteClick = (product) => {
    setProductToDelete(product);
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;

    try {
      setIsDeleting(true);
      await window.api.product.delete(productToDelete.id);
      setProducts((previous) => previous.filter((p) => p.id !== productToDelete.id));
      setShowDeleteSuccess(true);
    } catch (error) {
      console.error('Failed to delete product:', error);
    } finally {
      setIsDeleting(false);
      setProductToDelete(null);
    }
  };

  return (
    <div className="h-full flex flex-col gap-5 animate-in">
      {/* ── Header ── */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Products & Prices</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">
            Manage product catalog and pricing
          </p>
        </div>
        <button
          onClick={() => navigate('/products/new')}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary rounded-lg text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* ── Search ── */}
      <div className="flex items-center bg-surface-container-low rounded-lg px-3 py-2.5 border border-outline-variant max-w-md">
        <Search className="w-4 h-4 text-on-surface-variant mr-2" />
        <input
          type="text"
          placeholder="Search by name or category..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          className="bg-transparent border-none outline-none text-sm w-full text-on-surface placeholder:text-on-surface-variant/50"
        />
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
                      onClick={() => handleSort('name')}
                    >
                      <div className="flex items-center gap-1.5">
                        Product Name
                        {getSortIcon('name')}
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
                    <th
                      className="text-right px-4 py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider cursor-pointer hover:text-on-surface transition-colors select-none"
                      onClick={() => handleSort('price_per_trolley')}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        Price / Trolley
                        {getSortIcon('price_per_trolley')}
                      </div>
                    </th>
                    <th
                      className="text-right px-4 py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider cursor-pointer hover:text-on-surface transition-colors select-none"
                      onClick={() => handleSort('price_per_dumper')}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        Price / Dumper
                        {getSortIcon('price_per_dumper')}
                      </div>
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                      Created
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                      Updated
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map((product) => (
                      <tr
                        key={product.id}
                        className="border-b border-outline-variant/40 hover:bg-surface-container-low/40 transition-colors group"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                              <Package className="w-4 h-4" />
                            </div>
                            <span className="font-semibold text-on-surface">{product.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-tight bg-surface-container-high text-on-surface-variant border border-outline-variant/50">
                            {product.category}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <span className="font-mono-amount font-semibold text-on-surface tabular-nums">
                            {formatPkr(product.price_per_trolley)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <span className="font-mono-amount font-semibold text-on-surface tabular-nums">
                            {formatPkr(product.price_per_dumper)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-on-surface-variant text-xs">
                          {formatDate(product.created_at)}
                        </td>
                        <td className="px-4 py-3.5 text-on-surface-variant text-xs">
                          {formatDate(product.updated_at)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => navigate(`/products/${product.id}/edit`)}
                              className="p-2 rounded-lg hover:bg-primary/10 text-on-surface-variant hover:text-primary transition-colors"
                              title="Edit Product"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(product)}
                              className="p-2 rounded-lg hover:bg-error/10 text-on-surface-variant hover:text-error transition-colors"
                              title="Delete Product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="px-4 py-16 text-center">
                        <div className="flex flex-col items-center text-on-surface-variant">
                          <Package className="w-10 h-10 mb-3 opacity-20" />
                          <p className="text-sm font-medium">
                            {searchQuery ? 'No products match your search' : 'No products found'}
                          </p>
                          <p className="text-xs mt-1 opacity-70">
                            {searchQuery
                              ? 'Try adjusting your search terms'
                              : 'Add your first product to get started'}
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
              <span className="font-medium">{filteredProducts.length}</span> product
              {filteredProducts.length !== 1 ? 's' : ''}
              {searchQuery && ` matching "${searchQuery}"`}
            </div>
          </>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={!!productToDelete}
        onClose={() => setProductToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Product"
        description="Are you sure you want to delete this product? This action cannot be undone."
        variant="danger"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isLoading={isDeleting}
        details={
          productToDelete
            ? [
                { label: 'Product Name', value: productToDelete.name },
                { label: 'Category', value: productToDelete.category },
                { label: 'Price / Trolley', value: formatPkr(productToDelete.price_per_trolley) },
                { label: 'Price / Dumper', value: formatPkr(productToDelete.price_per_dumper) },
              ]
            : []
        }
      />

      {/* Delete Success Dialog */}
      <SuccessDialog
        isOpen={showDeleteSuccess}
        onClose={() => setShowDeleteSuccess(false)}
        title="Product Deleted"
        message="The product has been permanently removed from the catalog."
        autoClose={true}
        autoCloseDuration={2500}
      />
    </div>
  );
};

export default Products;