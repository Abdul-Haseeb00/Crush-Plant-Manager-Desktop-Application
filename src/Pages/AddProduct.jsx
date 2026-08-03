// src/pages/AddProduct.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Package,
  Tag,
  Banknote,
  FileText,
  AlertCircle,
  Save,
  Loader2,
  Plus,
} from 'lucide-react';
import { SuccessDialog } from '../components/SuccessDialog';
import { ConfirmationDialog } from '../components/ConfirmationDialog';

const AddProduct = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    category: 'aggregate',
    price_per_trolley: '',
    price_per_dumper: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [createdProduct, setCreatedProduct] = useState(null);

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

    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  };

  // First step: validate and show confirmation dialog
  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    setShowConfirm(true);
  };

  // Second step: actual creation after confirmation
  const handleConfirmCreate = async () => {
    setShowConfirm(false);
    try {
      setIsSaving(true);

      const productData = {
        name: formData.name.trim(),
        category: formData.category,
        price_per_trolley: parseFloat(formData.price_per_trolley),
        price_per_dumper: parseFloat(formData.price_per_dumper),
        notes: formData.notes.trim(),
      };

      const createdProductResult = await window.api.product.create(productData);
      setCreatedProduct(createdProductResult);
      setShowSuccess(true);
    } catch (error) {
      console.error('Failed to create product:', error);
      setErrors((previous) => ({
        ...previous,
        general: error.message || 'Failed to save product. Please try again.',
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
    if (!amount) return '—';
    return `PKR ${Number(amount).toLocaleString('en-PK')}`;
  };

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
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Add Product</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">Create a new product with pricing</p>
        </div>
      </div>

      {/* General Error */}
      {errors.general && (
        <div className="px-4 py-3 bg-error/10 border border-error/20 rounded-lg text-sm text-error flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {errors.general}
        </div>
      )}

      {/* ── Form ── */}
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
        <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
          {/* Left: Fields */}
          <div className="col-span-7 bg-surface-container-lowest rounded-xl border border-outline-variant p-6 overflow-auto">
            <div className="grid grid-cols-2 gap-5">
              {/* Product Name */}
              <div className="col-span-2">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Product Name <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <Package className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                  <input
                    type="text"
                    placeholder="e.g. Crush 20mm"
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
              <div className="col-span-2">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Category <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <Tag className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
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

              {/* Price per Trolley */}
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

              {/* Price per Dumper */}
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

              {/* Notes */}
              <div className="col-span-2">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Notes <span className="text-on-surface-variant/50 font-normal">(Optional)</span>
                </label>
                <div className="relative">
                  <FileText className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                  <textarea
                    rows={3}
                    placeholder="Additional details about this product..."
                    value={formData.notes}
                    onChange={(event) => handleChange('notes', event.target.value)}
                    className={`${inputClasses('notes')} pl-10 resize-none`}
                    disabled={isSaving}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Preview Card */}
          <div className="col-span-5 flex flex-col gap-4">
            <div className="bg-primary rounded-xl p-6 relative overflow-hidden">
              <Package className="absolute -right-3 -bottom-3 w-24 h-24 text-white/10" />
              <p className="text-[10px] font-bold text-primary-fixed uppercase tracking-wider mb-2">
                New Product Preview
              </p>
              <p className="text-xl font-bold text-white">
                {formData.name || 'Product Name'}
              </p>
              <p className="text-xs text-primary-fixed/80 mt-1 capitalize">
                {formData.category}
              </p>
            </div>

            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6">
              <h4 className="text-sm font-bold text-on-surface mb-4">Pricing Summary</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-on-surface-variant">Per Trolley</span>
                  <span className="text-sm font-bold font-mono-amount text-primary tabular-nums">
                    {formatPkr(formData.price_per_trolley)}
                  </span>
                </div>
                <div className="h-px bg-outline-variant/50" />
                <div className="flex justify-between items-center">
                  <span className="text-sm text-on-surface-variant">Per Dumper</span>
                  <span className="text-sm font-bold font-mono-amount text-primary tabular-nums">
                    {formatPkr(formData.price_per_dumper)}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-surface-container-low rounded-lg border border-outline-variant/50">
              <p className="text-xs text-on-surface-variant leading-relaxed">
                <span className="font-semibold">Auto-generated:</span> Product ID and created timestamp will be assigned automatically by the database.
              </p>
            </div>
          </div>
        </div>

        {/* ── Actions ── */}
        <div className="flex items-center gap-3 mt-5 shrink-0">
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
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Product
              </>
            )}
          </button>
        </div>
      </form>

      {/* Confirmation Dialog – shown before creating product */}
      <ConfirmationDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmCreate}
        title="Confirm New Product"
        description="Please review the product details before saving."
        confirmLabel="Save"
        cancelLabel="Cancel"
        variant="info"
        isLoading={isSaving}
        details={[
          { label: 'Product Name', value: formData.name },
          { label: 'Category', value: formData.category },
          { label: 'Price / Trolley', value: formatPkr(formData.price_per_trolley) },
          { label: 'Price / Dumper', value: formatPkr(formData.price_per_dumper) },
        ]}
      />

      {/* Success Dialog */}
      <SuccessDialog
        isOpen={showSuccess}
        onClose={handleSuccessClose}
        title="Product Added"
        message="The product has been saved successfully to the catalog."
        autoClose={true}
        autoCloseDuration={3000}
        details={
          createdProduct
            ? [
                { label: 'Product', value: createdProduct.name },
                { label: 'Category', value: createdProduct.category },
                { label: 'Price / Trolley', value: formatPkr(createdProduct.price_per_trolley) },
                { label: 'Price / Dumper', value: formatPkr(createdProduct.price_per_dumper) },
              ]
            : []
        }
      />
    </div>
  );
};

export default AddProduct;