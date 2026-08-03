// Format a number as Pakistani Rupees with currency symbol
export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined) return '₨0.00';
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 2,
  }).format(amount);
};

// Format a number with Pakistani-style comma separators
export const formatNumberWithCommas = (number) => {
  if (number === null || number === undefined) return '0';
  return new Intl.NumberFormat('en-PK').format(number);
};
