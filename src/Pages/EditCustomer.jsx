// src/pages/EditCustomer.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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

const EditCustomer = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  // Safely parse the customer ID
  const customerId = id ? parseInt(id, 10) : NaN;

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    site_name: '',
    address: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [updatedCustomer, setUpdatedCustomer] = useState(null);
  const [invalidId, setInvalidId] = useState(false);

  // Validate ID early
  useEffect(() => {
    if (isNaN(customerId) || customerId <= 0) {
      setInvalidId(true);
      setIsLoading(false);
      return;
    }

    const loadCustomer = async () => {
      try {
        setIsLoading(true);
        const customer = await window.api.customer.getById(customerId);
        if (!customer) {
          navigate('/customers');
          return;
        }
        setFormData({
          name: customer.name || '',
          phone: customer.phone || '',
          site_name: customer.site_name || '',
          address: customer.address || '',
        });
      } catch (error) {
        console.error('Failed to load customer:', error);
        setErrors({ general: 'Failed to load customer details.' });
      } finally {
        setIsLoading(false);
      }
    };
    loadCustomer();
  }, [customerId, navigate]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const validationErrors = {};
    if (!formData.name.trim()) validationErrors.name = 'Name is required';
    if (!formData.phone.trim()) validationErrors.phone = 'Phone is required';
    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    setShowConfirm(true);
  };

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

      const updated = await window.api.customer.update(customerId, customerData);
      setUpdatedCustomer(updated);
      setShowSuccess(true);
    } catch (error) {
      console.error('Failed to update customer:', error);
      setErrors((prev) => ({
        ...prev,
        general: error.message || 'Failed to update customer. Please try again.',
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

  if (invalidId) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3">
        <AlertCircle className="w-10 h-10 text-error" />
        <p className="text-sm text-error font-medium">Invalid customer ID provided.</p>
        <button
          onClick={() => navigate('/customers')}
          className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-medium"
        >
          Back to Customers
        </button>
      </div>
    );
  }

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
      <div className="flex items-center gap-4 shrink-0">
        <button
          onClick={() => navigate('/customers')}
          className="p-2 rounded-lg hover:bg-surface-container-low transition-colors text-on-surface-variant"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Edit Customer</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">Update customer details</p>
        </div>
      </div>

      {/* General Error */}
      {errors.general && (
        <div className="px-4 py-3 bg-error/10 border border-error/20 rounded-lg text-sm text-error flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {errors.general}
        </div>
      )}

      {/* Form */}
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

          <div className="mt-6 p-3 bg-surface-container-low rounded-lg border border-outline-variant/50">
            <p className="text-xs text-on-surface-variant">
              <span className="font-semibold">Auto-generated:</span> Customer ID and timestamps are managed automatically.
            </p>
          </div>
        </div>

        {/* Actions */}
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
                Update Customer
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
        title="Confirm Update"
        description="Are you sure you want to update this customer's details?"
        confirmLabel="Update"
        cancelLabel="Cancel"
        variant="warning"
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
        title="Customer Updated"
        message="The customer has been updated successfully."
        autoClose={true}
        autoCloseDuration={3000}
        details={
          updatedCustomer
            ? [
                { label: 'Customer', value: updatedCustomer.name },
                { label: 'Phone', value: updatedCustomer.phone },
                { label: 'Site', value: updatedCustomer.site_name || '—' },
              ]
            : []
        }
      />
    </div>
  );
};

export default EditCustomer;