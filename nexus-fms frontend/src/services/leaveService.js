import { apiClient } from './api';

export const leaveService = {
  // Logged-in staff member's balance & request history
  getMySummary: (year) =>
    apiClient.get(year ? `/leave/my-summary?year=${encodeURIComponent(year)}` : '/leave/my-summary'),

  // Submit a new annual leave request
  createRequest: (data) => apiClient.post('/leave/requests', data),

  // Cancel own PENDING leave request
  cancelRequest: (id) => apiClient.delete(`/leave/requests/${id}`),

  // Admin: list all leave requests & all staff balances for a year
  getAdminOverview: (year, status = 'ALL') => {
    const qs = new URLSearchParams();
    if (year) qs.set('year', String(year));
    if (status) qs.set('status', String(status));
    return apiClient.get(`/leave/requests?${qs.toString()}`);
  },

  // Admin: update annual leave allowance for a staff member
  updateAllowance: (staffId, allowanceDays, year) =>
    apiClient.put(`/leave/allowance/${staffId}`, { allowanceDays, year }),

  // Admin: approve or reject a PENDING leave request
  reviewRequest: (id, status, reviewNotes = '') =>
    apiClient.put(`/leave/requests/${id}/review`, { status, reviewNotes }),
};
