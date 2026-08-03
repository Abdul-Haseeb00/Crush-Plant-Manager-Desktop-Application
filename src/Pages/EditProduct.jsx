// src/pages/EditProduct.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Package,
  Banknote,
  FileText,
  AlertCircle,
  Save,
  Loader2,
  History,
} from 'lucide-react';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { SuccessDialog } from '../components/SuccessDialog';

const EditProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const productId = parseInt(id);

  const [product, setProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'aggregate',
    price_per_trolley: '',
    price_per_dumper: '',     // replaced price_per_ton
    notes: '',
    reason: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Fetch product details on mount via existing IPC
  useEffect(() => {
    const loadProduct = async () => {
      try {
        setIsLoading(true);
        const productData = await window.api.product.getById(productId);
        if (!productData) {
          navigate('/products');
          return;
        }
        setProduct(productData);
        setFormData({
          name: productData.name || '',
          category: productData.category || 'aggregate',
          price_per_trolley: productData.price_per_trolley?.toString() || '',
          price_per_dumper: productData.price_per_dumper?.toString() || '',
          notes: productData.notes || '',
          reason: '',
        });
      } catch (error) {
        console.error('Failed to load product:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadProduct();
  }, [productId, navigate]);

  const handleChange = (field, value) => {
    setFormData((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) {
      setErrors((previous) => ({ ...previous, [field]: '' }));
    }
  };

  const validate = () => {
    const validationErrors = {};

    if (!formData.name.trim()) {
      validationErrors.name = 'Product name is required';
    }

    const trolleyPrice = parseFloat(formData.price_per_trolley);
    if (!formData.price_per_trolley || isNaN(trolleyPrice) || trolleyPrice <= 0) {
      validationErrors.price_per_trolley = 'Enter a valid positive price';
    }

    const dumperPrice = parseFloat(formData.price_per_dumper);
    if (!formData.price_per_dumper || isNaN(dumperPrice) || dumperPrice <= 0) {
      validationErrors.price_per_dumper = 'Enter a valid positive price';
    }

    if (!formData.category) {
      validationErrors.category = 'Category is required';
    }

    if (!formData.reason.trim()) {
      validationErrors.reason = 'Reason is required for audit trail';
    }

    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    setShowConfirm(true);
  };

  const handleConfirmUpdate = async () => {
    try {
      setIsSaving(true);
      setShowConfirm(false);

      const updateData = {
        name: formData.name.trim(),
        category: formData.category,
        price_per_trolley: parseFloat(formData.price_per_trolley),
        price_per_dumper: parseFloat(formData.price_per_dumper),
        notes: formData.notes.trim(),
        reason: formData.reason.trim(),
      };

      await window.api.product.update(productId, updateData);
      setShowSuccess(true);
    } catch (error) {
      console.error('Failed to update product:', error);
      setErrors((previous) => ({
        ...previous,
        general: error.message || 'Failed to update product. Please try again.',
      }));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccess(false);
    navigate('/products');
  };

  const inputClasses = (field, extraClasses = '') =>
    [
      'w-full bg-surface-container-low border rounded-lg px-4 py-3 text-sm text-on-surface outline-none transition-all',
      'focus:ring-2 focus:ring-primary focus:border-transparent placeholder:text-on-surface-variant/50',
      errors[field] ? 'border-error ring-1 ring-error' : 'border-outline-variant',
      extraClasses,
    ].join(' ');

  const formatPkr = (amount) => {
    if (amount === null || amount === undefined || isNaN(amount)) return '—';
    return `PKR ${Number(amount).toLocaleString('en-PK')}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('en-PK', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="h-full flex flex-col gap-5 animate-in">
      {/* ── Header ── */}
      <div className="flex items-center gap-4 shrink-0">
        <button
          onClick={() => navigate('/products')}
          className="p-2 rounded-lg hover:bg-surface-container-low transition-colors text-on-surface-variant"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Edit Product</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">
            Update product details and pricing
          </p>
        </div>
      </div>

      {/* General Error */}
      {errors.general && (
        <div className="px-4 py-3 bg-error/10 border border-error/20 rounded-lg text-sm text-error flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {errors.general}
        </div>
      )}

      <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
        {/* Left: Form */}
        <div className="col-span-7 bg-surface-container-lowest rounded-xl border border-outline-variant p-6 overflow-auto">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Product Name */}
            <div>
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                Product Name <span className="text-error">*</span>
              </label>
              <div className="relative">
                <Package className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                <input
                  type="text"
                  value={formData.name}
                  onChange={(event) => handleChange('name', event.target.value)}
                  className={`${inputClasses('name')} pl-10`}
                  disabled={isSaving}
                />
              </div>
              {errors.name && (
                <p className="text-xs text-error mt-1.5 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.name}
                </p>
              )}
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                Category <span className="text-error">*</span>
              </label>
              <div className="relative">
                <Package className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                <select
                  value={formData.category}
                  onChange={(event) => handleChange('category', event.target.value)}
                  className={`${inputClasses('category')} pl-10 appearance-none cursor-pointer`}
                  disabled={isSaving}
                >
                  <option value="aggregate">Aggregate</option>
                  <option value="base">Base</option>
                  <option value="powder">Powder</option>
                </select>
              </div>
              {errors.category && (
                <p className="text-xs text-error mt-1.5 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.category}
                </p>
              )}
            </div>

            {/* Prices */}
            <div className="grid grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Price per Trolley <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <Banknote className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={formData.price_per_trolley}
                    onChange={(event) => handleChange('price_per_trolley', event.target.value)}
                    className={`${inputClasses('price_per_trolley')} pl-10 font-mono-amount`}
                    disabled={isSaving}
                  />
                </div>
                {errors.price_per_trolley && (
                  <p className="text-xs text-error mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.price_per_trolley}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Price per Dumper <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <Banknote className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={formData.price_per_dumper}
                    onChange={(event) => handleChange('price_per_dumper', event.target.value)}
                    className={`${inputClasses('price_per_dumper')} pl-10 font-mono-amount`}
                    disabled={isSaving}
                  />
                </div>
                {errors.price_per_dumper && (
                  <p className="text-xs text-error mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.price_per_dumper}
                  </p>
                )}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                Notes <span className="text-on-surface-variant/50 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <FileText className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                <textarea
                  rows={3}
                  placeholder="Additional details..."
                  value={formData.notes}
                  onChange={(event) => handleChange('notes', event.target.value)}
                  className={`${inputClasses('notes')} pl-10 resize-none`}
                  disabled={isSaving}
                />
              </div>
            </div>

            {/* Reason for Change */}
            <div>
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                Reason for Change <span className="text-error">*</span>
              </label>
              <div className="relative">
                <FileText className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                <textarea
                  rows={2}
                  placeholder="e.g. Market fluctuation, fuel surcharge increase..."
                  value={formData.reason}
                  onChange={(event) => handleChange('reason', event.target.value)}
                  className={`${inputClasses('reason')} pl-10 resize-none`}
                  disabled={isSaving}
                />
              </div>
              {errors.reason && (
                <p className="text-xs text-error mt-1.5 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.reason}
                </p>
              )}
              <p className="text-[11px] text-on-surface-variant/70 mt-1.5">
                Required for audit trail. This reason will be logged in price history.
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/products')}
                disabled={isSaving}
                className="px-6 py-2.5 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface-variant hover:bg-surface-container-low transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm disabled:opacity-70"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Update Product
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right: Price History */}
        <div className="col-span-5 bg-surface-container-lowest rounded-xl border border-outline-variant flex flex-col min-h-0">
          <div className="px-5 py-4 border-b border-outline-variant shrink-0">
            <h3 className="text-sm font-bold text-on-surface flex items-center gap-2">
              <History className="w-4 h-4 text-primary" />
              Price History
            </h3>
          </div>
          <div className="flex-1 p-4 overflow-auto">
            <div className="space-y-3">
              {product.priceHistory && product.priceHistory.length > 0 ? (
                product.priceHistory.map((historyEntry, index) => (
                  <div key={index} className="p-3.5 bg-surface-container-low rounded-lg border border-outline-variant/30">
                    <div className="flex justify-between items-start mb-2.5">
                      <span className="text-xs font-medium text-on-surface-variant">
                        {formatDate(historyEntry.changed_at)}
                      </span>
                      <span className="text-[10px] font-bold text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded-full border border-outline-variant/40">
                        {historyEntry.old_price_per_trolley ? 'Price Change' : 'Initial Price'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mb-2.5">
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-0.5">Trolley</p>
                        <p className="text-sm font-bold font-mono-amount text-on-surface tabular-nums">
                          {formatPkr(historyEntry.new_price_per_trolley)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-0.5">Dumper</p>
                        <p className="text-sm font-bold font-mono-amount text-on-surface tabular-nums">
                          {formatPkr(historyEntry.new_price_per_dumper)}
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] text-on-surface-variant leading-relaxed">
                      {historyEntry.reason}
                    </p>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-on-surface-variant">
                  <History className="w-8 h-8 mx-auto mb-2 opacity-20" />
                  <p className="text-sm">No price history available</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Update Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmUpdate}
        title="Confirm Update"
        description="Are you sure you want to update this product? The price change will be logged in the audit history."
        variant="warning"
        confirmLabel="Update"
        cancelLabel="Cancel"
        isLoading={isSaving}
        details={[
          { label: 'Product', value: formData.name },
          { label: 'Old / Trolley', value: formatPkr(product.price_per_trolley) },
          { label: 'New / Trolley', value: formatPkr(parseFloat(formData.price_per_trolley)) },
          { label: 'Old / Dumper', value: formatPkr(product.price_per_dumper) },
          { label: 'New / Dumper', value: formatPkr(parseFloat(formData.price_per_dumper)) },
          { label: 'Reason', value: formData.reason },
        ]}
      />

      {/* Update Success Dialog */}
      <SuccessDialog
        isOpen={showSuccess}
        onClose={handleSuccessClose}
        title="Product Updated"
        message="The product has been updated successfully."
        autoClose={true}
        autoCloseDuration={3000}
        details={[
          { label: 'Product', value: formData.name },
          { label: 'Price / Trolley', value: formatPkr(parseFloat(formData.price_per_trolley)) },
          { label: 'Price / Dumper', value: formatPkr(parseFloat(formData.price_per_dumper)) },
        ]}
      />
    </div>
  );
};

export default EditProduct;