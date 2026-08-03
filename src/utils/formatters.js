export const formatPkr = (n) => {
  if (n === undefined || n === null || isNaN(n)) return 'PKR 0';
  return `PKR ${Number(n).toLocaleString('en-IN')}`;
};