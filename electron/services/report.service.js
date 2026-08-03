// electron/services/report.service.js
import * as reportRepository from '../repositories/report.repository.js';

export const getDashboardSummary = (options) => {
  const current = reportRepository.getDashboardSummary(options);
  const previous = reportRepository.getPreviousPeriodSummary(options);

  const calcChange = (curr, prev) => {
    if (!prev || prev === 0) return null;
    return ((curr - prev) / prev) * 100;
  };

  return {
    ...current,
    trends: {
      salesChange: calcChange(current.totalSales, previous.totalSales),
      paymentsChange: calcChange(current.totalPayments, previous.totalPayments),
      expensesChange: calcChange(current.totalExpenses, previous.totalExpenses),
    },
  };
};

export const getSalesReport = (options) => reportRepository.getSalesReport(options);
export const getPaymentsReport = (options) => reportRepository.getPaymentsReport(options);
export const getExpensesReport = (options) => reportRepository.getExpensesReport(options);
export const getOutstandingReport = () => reportRepository.getOutstandingReport();