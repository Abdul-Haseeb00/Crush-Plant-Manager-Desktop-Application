// Format a date string to a human-readable display format (DD MMM YYYY)
export const formatDateToDisplay = (dateString) => {
  if (!dateString) return '';
  const dateObject = new Date(dateString);
  return dateObject.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

// Format a date object to ISO database format (YYYY-MM-DD)
export const formatDateToDatabase = (dateObject) => {
  if (!dateObject) return null;
  return dateObject.toISOString().split('T')[0];
};

// Get the current date as a string in ISO format
export const getCurrentDateString = () => {
  return new Date().toISOString().split('T')[0];
};

// Get the first day of the current month as a string
export const getMonthStartDateString = () => {
  const currentDate = new Date();
  const monthStartDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  return monthStartDate.toISOString().split('T')[0];
};

// Get the first day of the current year as a string
export const getYearStartDateString = () => {
  return `${new Date().getFullYear()}-01-01`;
};