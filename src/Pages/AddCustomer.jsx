// src/pages/AddCustomer.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Phone,
  Building2,
  MapPin,
  Save,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { SuccessDialog } from '../components/SuccessDialog';
import { ConfirmationDialog } from '../components/ConfirmationDialog';

const AddCustomer = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    site_name: '',
    address: '',
  });
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);       // new
  const [showSuccess, setShowSuccess] = useState(false);
  const [createdCustomer, setCreatedCustomer] = useState(null);

  const handleChange = (field, value) => {
    setFormData((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) {
      setErrors((previous) => ({ ...previous, [field]: '' }));
    }
  };

  const validate = () => {
    const validationErrors = {};
    if (!formData.name.trim()) validationErrors.name = 'Name is required';
    if (!formData.phone.trim()) validationErrors.phone = 'Phone is required';
    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  };

  // First step – validate and show confirmation
  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    setShowConfirm(true);
  };

  // Second step – actual save after confirmation
  const handleConfirmSave = async () => {
    setShowConfirm(false);
    try {
      setIsSaving(true);
      const customerData = {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        site_name: formData.site_name.trim() || null,
        address: formData.address.trim() || null,
      };

      const createdCustomerResult = await window.api.customer.create(customerData);
      setCreatedCustomer(createdCustomerResult);
      setShowSuccess(true);
    } catch (error) {
      console.error('Failed to create customer:', error);
      setErrors((previous) => ({
        ...previous,
        general: error.message || 'Failed to save customer. Please try again.',
      }));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccess(false);
    navigate('/customers');
  };

  const inputClasses = (field) =>
    [
      'w-full bg-surface-container-low border rounded-lg px-4 py-3 text-sm text-on-surface outline-none transition-all',
      'focus:ring-2 focus:ring-primary focus:border-transparent placeholder:text-on-surface-variant/50',
      errors[field] ? 'border-error ring-1 ring-error' : 'border-outline-variant',
    ].join(' ');

  return (
    <div className="h-full flex flex-col gap-5 animate-in">
      {/* ── Header ── */}
      <div className="flex items-center gap-4 shrink-0">
        <button
          onClick={() => navigate('/customers')}
          className="p-2 rounded-lg hover:bg-surface-container-low transition-colors text-on-surface-variant"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Add Customer</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">Create a new customer record</p>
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
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-8 max-w-2xl">
          <div className="grid grid-cols-2 gap-6">
            {/* Name */}
            <div className="col-span-2">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                Full Name <span className="text-error">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                <input
                  type="text"
                  placeholder="Enter customer full name"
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

            {/* Phone */}
            <div className="col-span-2">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                Phone Number <span className="text-error">*</span>
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                <input
                  type="tel"
                  placeholder="+92 300 1234567"
                  value={formData.phone}
                  onChange={(event) => handleChange('phone', event.target.value)}
                  className={`${inputClasses('phone')} pl-10`}
                  disabled={isSaving}
                />
              </div>
              {errors.phone && (
                <p className="text-xs text-error mt-1.5 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.phone}
                </p>
              )}
            </div>

            {/* Site Name */}
            <div className="col-span-2">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                Site Name
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                <input
                  type="text"
                  placeholder="Construction site or project name"
                  value={formData.site_name}
                  onChange={(event) => handleChange('site_name', event.target.value)}
                  className={`${inputClasses('site_name')} pl-10`}
                  disabled={isSaving}
                />
              </div>
            </div>

            {/* Address */}
            <div className="col-span-2">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                Address
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                <textarea
                  rows={3}
                  placeholder="Full address"
                  value={formData.address}
                  onChange={(event) => handleChange('address', event.target.value)}
                  className={`${inputClasses('address')} pl-10 resize-none`}
                  disabled={isSaving}
                />
              </div>
            </div>
          </div>

          {/* Auto-generated fields info */}
          <div className="mt-6 p-3 bg-surface-container-low rounded-lg border border-outline-variant/50">
            <p className="text-xs text-on-surface-variant">
              <span className="font-semibold">Auto-generated:</span> Customer ID and Created Date will be assigned automatically by the database.
            </p>
          </div>
        </div>

        {/* ── Actions ── */}
        <div className="flex items-center gap-3 mt-6">
          <button
            type="button"
            onClick={() => navigate('/customers')}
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
                Save Customer
              </>
            )}
          </button>
        </div>
      </form>

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmSave}
        title="Confirm New Customer"
        description="Please review the customer details before saving."
        confirmLabel="Save"
        cancelLabel="Cancel"
        variant="info"
        isLoading={isSaving}
        details={[
          { label: 'Name', value: formData.name },
          { label: 'Phone', value: formData.phone },
          { label: 'Site', value: formData.site_name || '—' },
          { label: 'Address', value: formData.address || '—' },
        ]}
      />

      {/* Success Dialog */}
      <SuccessDialog
        isOpen={showSuccess}
        onClose={handleSuccessClose}
        title="Customer Added"
        message="The customer has been saved successfully."
        autoClose={true}
        autoCloseDuration={3000}
        details={
          createdCustomer
            ? [
                { label: 'Customer', value: createdCustomer.name },
                { label: 'Phone', value: createdCustomer.phone },
                { label: 'ID', value: `CP-${String(createdCustomer.customerId).padStart(5, '0')}` },
              ]
            : []
        }
      />
    </div>
  );
};

export default AddCustomer;