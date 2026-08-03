// src/pages/Payments.jsx
import { ArrowLeft } from 'lucide-react';
import { SuccessDialog } from '../../Components/SuccessDialog';
import { usePaymentData } from '../../hooks/usePaymentData';
import { SearchBar } from './components/SearchBar';
import { CustomerList } from './components/CustomerList';
import { CustomerSummaryCard } from './components/CustomerSummaryCard';
import { PaymentHistoryPreview } from './components/PaymentHistoryPreview';
import { UnpaidInvoicesCard } from './components/UnpaidInvoicesCard';
import { PaymentForm } from './components/PaymentForm';
import { EmptyState } from './components/EmptyState';
import { LoadingScreen } from './components/LoadingScreen';
import { ErrorBanner } from './components/ErrorBanner';

const Payments = () => {
  const {
    selectedCustomer,
    isLoading,
    searchQuery,
    unifiedHistory,
    customerBalance,
    isSubmitting,
    showSuccess,
    showError,
    errorMessage,
    successDetails,
    customerSales,        // already filtered to unpaid sales in the hook
    paymentForm,
    errors,
    filteredCustomers,
    currentBalance,
    newBalance,
    minimumAllowedDate,
    setSearchQuery,
    handleCustomerSelect,
    handleBack,
    handleChange,
    handleSubmit,
    setShowSuccess,
    setShowError,
  } = usePaymentData();

  // ── Customer Selection View ──
  if (!selectedCustomer) {
    return (
      <div className="h-full flex flex-col gap-5 animate-in">
        <div className="flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Record Payment</h1>
            <p className="text-sm text-on-surface-variant mt-0.5">
              Select a customer to update their payment
            </p>
          </div>
        </div>

        {errors.general && <ErrorBanner message={errors.general} />}

        <SearchBar value={searchQuery} onChange={setSearchQuery} />

        {isLoading && <LoadingScreen />}

        {!isLoading && (
          <CustomerList customers={filteredCustomers} onSelect={handleCustomerSelect} />
        )}

        {!isLoading && filteredCustomers.length === 0 && (
          <EmptyState message="No customers found" />
        )}

        <SuccessDialog
          isOpen={showSuccess}
          onClose={() => setShowSuccess(false)}
          title="Payment Recorded"
          message="The payment has been successfully recorded."
          details={successDetails}
          autoClose={true}
          autoCloseDuration={3000}
        />

        {/* Error Dialog */}
        <SuccessDialog
          isOpen={showError}
          onClose={() => setShowError(false)}
          title="Payment Error"
          message={errorMessage}
          autoClose={false}
          showOkButton={true}
        />
      </div>
    );
  }

  // ── Payment Form View ──
  return (
    <div className="h-full flex flex-col gap-5 animate-in">
      <div className="flex items-center gap-4 shrink-0">
        <button
          onClick={handleBack}
          className="p-2 rounded-lg hover:bg-surface-container-low transition-colors text-on-surface-variant"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Record Payment</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">{selectedCustomer.name}</p>
        </div>
      </div>

      {errors.general && <ErrorBanner message={errors.general} />}

      <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
        {/* Left Column */}
        <div className="col-span-5 flex flex-col gap-5">
          <CustomerSummaryCard customer={selectedCustomer} customerBalance={customerBalance} />
          <PaymentHistoryPreview
            history={unifiedHistory}
            customerId={selectedCustomer.id}
            customer={selectedCustomer}
          />
        </div>

        {/* Right Column */}
        <div className="col-span-7 flex flex-col gap-5">
          <UnpaidInvoicesCard sales={customerSales} />   {/* shows only unpaid invoices */}
          <PaymentForm
            form={paymentForm}
            errors={errors}
            onChange={handleChange}
            onSubmit={handleSubmit}
            unpaidSales={customerSales}               
            currentBalance={currentBalance}
            newBalance={newBalance}
            isSubmitting={isSubmitting}
            onCancel={handleBack}
            minimumAllowedDate={minimumAllowedDate}
          />
        </div>
      </div>

      <SuccessDialog
        isOpen={showSuccess}
        onClose={() => setShowSuccess(false)}
        title="Payment Recorded"
        message="The payment has been successfully recorded."
        details={successDetails}
        autoClose={true}
        autoCloseDuration={3000}
      />

      {/* Error Dialog */}
      <SuccessDialog
        isOpen={showError}
        onClose={() => setShowError(false)}
        title="Payment Error"
        message={errorMessage}
        autoClose={false}
        showOkButton={true}
      />
    </div>
  );
};

export default Payments;